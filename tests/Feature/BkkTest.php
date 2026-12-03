<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\Alumnus;
use App\Models\IndustryPartner;
use App\Models\Internship;
use App\Models\Major;
use App\Models\Role;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class BkkTest extends TestCase
{
    use RefreshDatabase;

    private SchoolClass $class;

    private User $bkk;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);
        $year = AcademicYear::create(['name' => '2026/2027', 'semester' => 'ganjil', 'is_active' => true]);
        $major = Major::create(['code' => 'TKJ', 'name' => 'Teknik Komputer dan Jaringan']);
        $this->class = SchoolClass::create(['name' => 'XII TKJ 1', 'major_id' => $major->id, 'academic_year_id' => $year->id]);
        $this->bkk = $this->userWithRole('bkk');
    }

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    private function student(string $nis, string $status = 'aktif'): Student
    {
        return Student::create(['name' => "Siswa {$nis}", 'nis' => $nis, 'gender' => 'L', 'status' => $status, 'class_id' => $this->class->id, 'entrance_year' => 2021]);
    }

    public function test_internship_placement_rules(): void
    {
        $partner = IndustryPartner::create(['name' => 'PT Jaringan Nusantara', 'is_active' => true]);
        $student = $this->student('1001');
        $payload = [
            'student_id' => $student->id,
            'industry_partner_id' => $partner->id,
            'start_date' => '2027-01-04',
            'end_date' => '2027-03-31',
            'status' => 'direncanakan',
        ];

        $this->actingAs($this->bkk)->post('/bkk/pkl', $payload)->assertSessionHasNoErrors();
        $this->assertSame(1, Internship::count());

        // Rentang tanggal bertumpuk untuk siswa yang sama ditolak.
        $this->actingAs($this->bkk)->post('/bkk/pkl', [...$payload, 'start_date' => '2027-03-01', 'end_date' => '2027-04-30'])
            ->assertSessionHasErrors('start_date');

        // Nilai hanya boleh diisi saat selesai.
        $internship = Internship::firstOrFail();
        $this->actingAs($this->bkk)->put("/bkk/pkl/{$internship->id}", [...$payload, 'status' => 'berjalan', 'score' => 90])
            ->assertSessionHasErrors('score');
        $this->actingAs($this->bkk)->put("/bkk/pkl/{$internship->id}", [...$payload, 'status' => 'selesai', 'score' => 88.5])
            ->assertSessionHasNoErrors();
        $this->assertSame('88.50', $internship->fresh()->score);

        // Mitra dengan riwayat PKL tidak bisa dihapus; mitra nonaktif tidak bisa dipilih untuk PKL baru.
        $this->actingAs($this->bkk)->delete("/bkk/mitra/{$partner->id}")->assertSessionHas('error');
        $partner->update(['is_active' => false]);
        $this->actingAs($this->bkk)->post('/bkk/pkl', [...$payload, 'student_id' => $this->student('1002')->id])
            ->assertSessionHasErrors('industry_partner_id');
    }

    public function test_graduation_creates_alumni_and_absorption_summary(): void
    {
        $operator = $this->userWithRole('operator');
        $a = $this->student('2001');
        $b = $this->student('2002');

        $this->actingAs($operator)->post('/kenaikan-kelas', [
            'source_class_id' => $this->class->id,
            'target' => 'lulus',
            'student_ids' => [$a->id, $b->id],
        ])->assertRedirect();

        $this->assertSame(2, Alumnus::count());
        $alumnus = Alumnus::where('student_id', $a->id)->firstOrFail();
        $this->assertSame($this->class->major_id, $alumnus->major_id);
        $this->assertSame((int) now()->year, $alumnus->graduation_year);

        $this->actingAs($this->bkk)->put("/bkk/alumni/{$alumnus->id}", [
            'name' => $alumnus->name,
            'graduation_year' => $alumnus->graduation_year,
            'activity' => 'bekerja',
            'institution' => 'PT Telekomunikasi',
            'is_linear' => '1',
        ])->assertSessionHasNoErrors();

        $this->actingAs($this->bkk)->get('/bkk/alumni')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('bkk/alumni')
                ->where('summary.total', 2)
                ->where('summary.traced', 1)
                ->where('summary.absorbed_rate', 100)
                ->where('summary.linear_rate', 100)
                ->where('pending_graduates', 0));
    }

    public function test_sync_pulls_older_graduates_once(): void
    {
        $this->student('3001', 'lulus');

        $this->actingAs($this->bkk)->post('/bkk/alumni/tarik')->assertSessionHas('success');
        $this->actingAs($this->bkk)->post('/bkk/alumni/tarik');

        $this->assertSame(1, Alumnus::count());
        $this->assertSame(2024, Alumnus::firstOrFail()->graduation_year);
    }

    public function test_access_control(): void
    {
        $head = $this->userWithRole('kepala_sekolah');
        $this->actingAs($head)->get('/bkk/pkl')->assertOk();
        $this->actingAs($head)->post('/bkk/mitra', ['name' => 'X', 'is_active' => '1'])->assertForbidden();

        $teacher = $this->userWithRole('guru');
        $this->actingAs($teacher)->get('/bkk/alumni')->assertForbidden();
    }
}
