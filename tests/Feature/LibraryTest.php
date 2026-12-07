<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\LibraryBook;
use App\Models\LibraryLoan;
use App\Models\LibraryVisit;
use App\Models\Major;
use App\Models\Role;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class LibraryTest extends TestCase
{
    use RefreshDatabase;

    private SchoolClass $class;

    private User $librarian;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $year = AcademicYear::create(['name' => '2026/2027', 'semester' => 'ganjil', 'is_active' => true]);
        $major = Major::create(['code' => 'TKJ', 'name' => 'TKJ']);
        $this->class = SchoolClass::create(['name' => 'X TKJ 1', 'major_id' => $major->id, 'academic_year_id' => $year->id]);
        $this->librarian = $this->userWithRole('pustakawan');
    }

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    private function student(string $nis, string $status = 'aktif'): Student
    {
        return Student::create(['name' => "Siswa {$nis}", 'nis' => $nis, 'gender' => 'P', 'status' => $status, 'class_id' => $this->class->id]);
    }

    private function book(int $copies = 1, string $code = 'BK-001'): LibraryBook
    {
        return LibraryBook::create(['code' => $code, 'title' => "Buku {$code}", 'copies' => $copies]);
    }

    private function lend(string $code, LibraryBook $book, array $extra = []): TestResponse
    {
        return $this->actingAs($this->librarian)->post('/perpustakaan/peminjaman', [
            'member_code' => $code,
            'library_book_id' => $book->id,
            'borrowed_on' => today()->toDateString(),
            'due_on' => today()->addDays(7)->toDateString(),
            ...$extra,
        ]);
    }

    public function test_only_library_roles_reach_the_library_and_only_the_librarian_changes_it(): void
    {
        $this->actingAs($this->userWithRole('guru'))->get('/perpustakaan/peminjaman')->assertForbidden();

        $headmaster = $this->userWithRole('kepala_sekolah');
        $this->actingAs($headmaster)->get('/perpustakaan/peminjaman')->assertOk();
        $this->actingAs($headmaster)->get('/perpustakaan/absen')->assertForbidden();
        $this->actingAs($headmaster)->post('/perpustakaan/buku', ['code' => 'X1', 'title' => 'X', 'copies' => 1])->assertForbidden();

        $this->actingAs($this->librarian)->get('/perpustakaan/absen')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('library/check-in'));
        $this->assertTrue($this->librarian->hasPermissionTo('staff_attendance.self'));
    }

    public function test_digital_check_in_recognises_students_and_teachers_and_ignores_double_scans(): void
    {
        $this->student('24.0001');
        Teacher::create(['name' => 'Pak Guru', 'gender' => 'L', 'nip' => '198001012005011001', 'status' => 'aktif']);

        $this->actingAs($this->librarian)->post('/perpustakaan/absen', ['code' => ' 24.0001 ', 'purpose' => 'Membaca'])
            ->assertSessionHasNoErrors()->assertSessionHas('success', 'Selamat datang, Siswa 24.0001!');
        $this->actingAs($this->librarian)->post('/perpustakaan/absen', ['code' => '198001012005011001', 'purpose' => 'Mencari referensi'])
            ->assertSessionHasNoErrors();

        $this->actingAs($this->librarian)->post('/perpustakaan/absen', ['code' => '24.0001', 'purpose' => 'Membaca'])
            ->assertSessionHasErrors('code');
        $this->actingAs($this->librarian)->post('/perpustakaan/absen', ['code' => '99999', 'purpose' => 'Membaca'])
            ->assertSessionHasErrors('code');

        $this->assertSame(2, LibraryVisit::query()->where('method', 'digital')->count());
        $visit = LibraryVisit::query()->where('member_type', 'siswa')->sole();
        $this->assertSame('X TKJ 1', $visit->detail);
        $this->assertSame(1, LibraryVisit::query()->where('member_type', 'guru')->count());

        Carbon::setTestNow(now()->addMinutes(61));
        $this->actingAs($this->librarian)->post('/perpustakaan/absen', ['code' => '24.0001', 'purpose' => 'Membaca'])
            ->assertSessionHasNoErrors();
        Carbon::setTestNow();
    }

    public function test_inactive_students_cannot_check_in(): void
    {
        $this->student('24.0002', 'lulus');

        $this->actingAs($this->librarian)->post('/perpustakaan/absen', ['code' => '24.0002', 'purpose' => 'Membaca'])
            ->assertSessionHasErrors('code');
    }

    public function test_guest_book_and_monthly_recap_with_safe_csv(): void
    {
        $this->actingAs($this->librarian)->post('/perpustakaan/pengunjung', [
            'name' => '=HYPERLINK("x")', 'detail' => 'SMP Negeri 1', 'purpose' => 'Lainnya',
        ])->assertSessionHasNoErrors();

        $visit = LibraryVisit::query()->sole();
        $this->assertSame('tamu', $visit->member_type);
        $this->assertSame('manual', $visit->method);

        $this->actingAs($this->librarian)->get('/perpustakaan/pengunjung')
            ->assertInertia(fn (Assert $page) => $page
                ->component('library/visits')
                ->where('month_counts.tamu', 1)
                ->where('today_total', 1)
                ->has('visits.data', 1));

        $csv = $this->actingAs($this->librarian)->get('/perpustakaan/pengunjung/ekspor')->streamedContent();
        $this->assertStringContainsString("'=HYPERLINK", $csv);
        $this->assertStringContainsString('SMP Negeri 1', $csv);
    }

    public function test_loans_respect_available_copies_and_per_member_rules(): void
    {
        $this->student('24.0010');
        $this->student('24.0011');
        $book = $this->book(1);

        $this->lend('24.0010', $book)->assertSessionHasNoErrors();
        $this->lend('24.0011', $book)->assertSessionHasErrors('library_book_id');

        $book->update(['copies' => 2]);
        $this->lend('24.0010', $book)->assertSessionHasErrors('library_book_id');

        foreach (['BK-002', 'BK-003', 'BK-004'] as $code) {
            $response = $this->lend('24.0010', $this->book(1, $code));
        }
        $response->assertSessionHasErrors('member_code');
        $this->assertSame(3, LibraryLoan::query()->open()->where('borrower_name', 'Siswa 24.0010')->count());

        $this->lend('24.0011', $this->book(1, 'BK-005'), ['due_on' => today()->addDays(61)->toDateString()])
            ->assertSessionHasErrors('due_on');
        $this->lend('nope', $book)->assertSessionHasErrors('member_code');
    }

    public function test_returning_and_extending_a_loan(): void
    {
        $this->student('24.0020');
        $book = $this->book(1);
        $this->lend('24.0020', $book, [
            'borrowed_on' => today()->subDays(10)->toDateString(),
            'due_on' => today()->subDays(3)->toDateString(),
        ])->assertSessionHasNoErrors();
        $loan = LibraryLoan::query()->sole();
        $this->assertSame('terlambat', $loan->status());

        $this->actingAs($this->librarian)->post("/perpustakaan/peminjaman/{$loan->id}/perpanjang")->assertSessionHas('success');
        $this->assertSame(today()->addDays(7)->toDateString(), $loan->fresh()->due_on->toDateString());

        $loan->refresh()->update(['due_on' => today()->subDays(3)]);
        $this->actingAs($this->librarian)->post("/perpustakaan/peminjaman/{$loan->id}/kembali")
            ->assertSessionHas('success', 'Buku diterima kembali, terlambat 3 hari.');
        $this->assertSame($this->librarian->id, $loan->fresh()->received_by);

        $this->actingAs($this->librarian)->post("/perpustakaan/peminjaman/{$loan->id}/kembali")->assertSessionHas('error');
        $this->student('24.0021');
        $this->lend('24.0021', $book)->assertSessionHasNoErrors();
    }

    public function test_book_catalog_guards_loans_and_normalises_codes(): void
    {
        $this->actingAs($this->librarian)->post('/perpustakaan/buku', [
            'code' => 'bk-100', 'title' => 'Laskar', 'copies' => 2,
        ])->assertSessionHasNoErrors();
        $book = LibraryBook::query()->sole();
        $this->assertSame('BK-100', $book->code);

        $this->student('24.0030');
        $this->student('24.0031');
        $this->lend('24.0030', $book);
        $this->lend('24.0031', $book);

        $this->actingAs($this->librarian)->put("/perpustakaan/buku/{$book->id}", ['code' => 'BK-100', 'title' => 'Laskar', 'copies' => 1])
            ->assertSessionHasErrors('copies');
        $this->actingAs($this->librarian)->delete("/perpustakaan/buku/{$book->id}")->assertSessionHas('error');
        $this->assertModelExists($book);

        $this->actingAs($this->librarian)->get('/perpustakaan/buku')
            ->assertInertia(fn (Assert $page) => $page->where('books.data.0.available', 0)->where('books.data.0.on_loan', 2));
    }
}
