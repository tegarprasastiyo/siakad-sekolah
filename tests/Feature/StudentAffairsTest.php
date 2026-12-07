<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\Extracurricular;
use App\Models\ExtracurricularMember;
use App\Models\Major;
use App\Models\ReportCard;
use App\Models\Role;
use App\Models\Scholarship;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\StudentAchievement;
use App\Models\Teacher;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class StudentAffairsTest extends TestCase
{
    use RefreshDatabase;

    private AcademicYear $year;

    private SchoolClass $classA;

    private SchoolClass $classB;

    private Student $student;

    private Student $other;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $this->year = AcademicYear::create(['name' => '2026/2027', 'semester' => 'ganjil', 'is_active' => true, 'start_date' => '2026-07-01', 'end_date' => '2026-12-31']);
        $major = Major::create(['code' => 'UPW', 'name' => 'Usaha Layanan Pariwisata']);
        $this->classA = SchoolClass::create(['name' => 'X UPW 1', 'major_id' => $major->id, 'academic_year_id' => $this->year->id]);
        $this->classB = SchoolClass::create(['name' => 'X UPW 2', 'major_id' => $major->id, 'academic_year_id' => $this->year->id]);
        $this->student = Student::create(['nis' => '1001', 'name' => 'Siswa Satu', 'gender' => 'L', 'class_id' => $this->classA->id, 'status' => 'aktif']);
        $this->other = Student::create(['nis' => '1002', 'name' => 'Siswa Dua', 'gender' => 'P', 'class_id' => $this->classB->id, 'status' => 'aktif']);
    }

    private function userWithRole(string ...$roles): User
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::whereIn('name', $roles)->pluck('id'));

        return $user;
    }

    public function test_waka_kesiswaan_role_has_student_affairs_access_but_not_counseling(): void
    {
        $waka = $this->userWithRole('waka_kesiswaan');

        $this->actingAs($waka)->get('/kesiswaan')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('student-affairs/index')->where('stats.active_students', 2));
        $this->actingAs($waka)->get('/kesiswaan/ekskul')->assertOk();
        $this->actingAs($waka)->get('/kesiswaan/prestasi')->assertOk();
        $this->actingAs($waka)->get('/kesiswaan/beasiswa')->assertOk();
        $this->actingAs($waka)->get('/bk/kedisiplinan')->assertOk();
        $this->actingAs($waka)->get('/bk/jenis-pelanggaran')->assertOk();
        $this->actingAs($waka)->get('/bk/konseling')->assertForbidden();

        $this->actingAs($this->userWithRole('waka'))->get('/kesiswaan')->assertForbidden();
        $this->actingAs($this->userWithRole('bendahara'))->get('/kesiswaan/ekskul')->assertForbidden();
    }

    public function test_waka_kesiswaan_who_also_teaches_sees_all_classes(): void
    {
        $waka = $this->userWithRole('guru', 'waka_kesiswaan');
        Teacher::create(['name' => 'Guru Waka', 'gender' => 'L', 'user_id' => $waka->id]);

        $this->actingAs($waka)->get('/students')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('students.data', 2));
    }

    public function test_extracurricular_management_and_coach_scope(): void
    {
        $waka = $this->userWithRole('waka_kesiswaan');
        $coachUser = $this->userWithRole('guru');
        $coach = Teacher::create(['name' => 'Pembina Pramuka', 'gender' => 'L', 'user_id' => $coachUser->id]);
        $otherCoach = $this->userWithRole('guru');
        Teacher::create(['name' => 'Guru Lain', 'gender' => 'P', 'user_id' => $otherCoach->id]);

        $this->actingAs($waka)->post('/kesiswaan/ekskul', [
            'name' => 'Pramuka', 'category' => 'wajib', 'coach_teacher_id' => $coach->id, 'is_active' => '1',
        ])->assertSessionHasNoErrors();
        $this->actingAs($waka)->post('/kesiswaan/ekskul', ['name' => 'OSIS', 'category' => 'organisasi', 'is_active' => '1']);

        $pramuka = Extracurricular::where('name', 'Pramuka')->firstOrFail();

        // Guru biasa tidak bisa membuat ekskul.
        $this->actingAs($coachUser)->post('/kesiswaan/ekskul', ['name' => 'Futsal', 'category' => 'pilihan', 'is_active' => '1'])->assertForbidden();

        // Pembina hanya melihat ekskul binaannya.
        $this->actingAs($coachUser)->get('/kesiswaan/ekskul')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('rows.data', 1)->where('rows.data.0.name', 'Pramuka'));

        $payload = ['extracurricular_id' => $pramuka->id, 'academic_year_id' => $this->year->id, 'student_id' => $this->student->id, 'position' => 'Pratama', 'predicate' => 'SB'];
        $this->actingAs($coachUser)->post('/kesiswaan/anggota-ekskul', $payload)->assertSessionHasNoErrors();
        $this->actingAs($coachUser)->post('/kesiswaan/anggota-ekskul', $payload)->assertSessionHasErrors('student_id');

        // Guru lain bukan pembina: tidak bisa membuka maupun mengisi.
        $this->actingAs($otherCoach)->get("/kesiswaan/ekskul/{$pramuka->id}")->assertForbidden();
        $this->actingAs($otherCoach)->post('/kesiswaan/anggota-ekskul', [...$payload, 'student_id' => $this->other->id])->assertForbidden();

        $member = ExtracurricularMember::firstOrFail();
        $this->actingAs($coachUser)->put("/kesiswaan/anggota-ekskul/{$member->id}", ['predicate' => 'B', 'description' => 'Aktif berlatih'])->assertSessionHasNoErrors();
        $this->assertSame('B', $member->fresh()->predicate);

        // Ekskul yang sudah punya anggota tidak boleh dihapus.
        $this->actingAs($waka)->delete("/kesiswaan/ekskul/{$pramuka->id}");
        $this->assertModelExists($pramuka);
    }

    public function test_achievements_and_scholarships_are_recorded_and_exported(): void
    {
        $waka = $this->userWithRole('waka_kesiswaan');

        $this->actingAs($waka)->post('/kesiswaan/prestasi', [
            'student_id' => $this->student->id, 'title' => 'LKS Hotel', 'field' => 'non_akademik', 'level' => 'provinsi',
            'rank' => 'Juara 1', 'achieved_on' => now()->toDateString(),
        ])->assertSessionHasNoErrors();
        $this->actingAs($waka)->post('/kesiswaan/beasiswa', [
            'student_id' => $this->student->id, 'program' => 'pip', 'amount' => 1800000, 'status' => 'dicairkan',
        ])->assertSessionHasNoErrors();
        $this->actingAs($waka)->post('/kesiswaan/beasiswa', ['student_id' => $this->other->id, 'program' => 'bogus', 'status' => 'diusulkan'])
            ->assertSessionHasErrors('program');

        $this->assertSame($this->year->id, StudentAchievement::firstOrFail()->academic_year_id);

        $this->actingAs($waka)->get('/kesiswaan/beasiswa')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('summary.disbursed', 1800000));

        $csv = $this->actingAs($waka)->get('/kesiswaan/prestasi/ekspor')->assertOk()->streamedContent();
        $this->assertStringContainsString('LKS Hotel', $csv);
        $this->assertStringContainsString('Provinsi', $csv);

        // Kepala sekolah hanya memantau.
        $head = $this->userWithRole('kepala_sekolah');
        $this->actingAs($head)->get('/kesiswaan/beasiswa')->assertOk();
        $this->actingAs($head)->delete('/kesiswaan/beasiswa/'.Scholarship::firstOrFail()->id)->assertForbidden();
    }

    public function test_csv_export_neutralises_formula_injection(): void
    {
        StudentAchievement::create([
            'student_id' => $this->student->id, 'academic_year_id' => $this->year->id, 'title' => '=HYPERLINK("x")',
            'field' => 'akademik', 'level' => 'sekolah', 'rank' => 'Juara 2', 'achieved_on' => now()->toDateString(),
        ]);

        $csv = $this->actingAs($this->userWithRole('waka_kesiswaan'))->get('/kesiswaan/prestasi/ekspor')->streamedContent();

        $this->assertStringContainsString("'=HYPERLINK", $csv);
    }

    public function test_recap_flags_repeated_absence(): void
    {
        foreach ([1, 2, 3] as $daysAgo) {
            Attendance::create(['student_id' => $this->student->id, 'class_id' => $this->classA->id, 'date' => now()->subDays($daysAgo)->toDateString(), 'status' => 'alpha']);
        }
        Attendance::create(['student_id' => $this->other->id, 'class_id' => $this->classB->id, 'date' => now()->subDay()->toDateString(), 'status' => 'alpha']);

        $this->actingAs($this->userWithRole('waka_kesiswaan'))->get('/kesiswaan')->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('warnings', 1)
                ->where('warnings.0.id', $this->student->id)
                ->where('warnings.0.alpha', 3)
                ->where('stats.attendance.alpha', 4));
    }

    public function test_report_card_print_includes_extracurricular_and_achievement(): void
    {
        $pramuka = Extracurricular::create(['name' => 'Pramuka', 'category' => 'wajib', 'is_active' => true]);
        ExtracurricularMember::create(['extracurricular_id' => $pramuka->id, 'student_id' => $this->student->id, 'academic_year_id' => $this->year->id, 'predicate' => 'SB', 'description' => 'Sangat aktif']);
        StudentAchievement::create([
            'student_id' => $this->student->id, 'academic_year_id' => $this->year->id, 'title' => 'LKS Hotel',
            'field' => 'non_akademik', 'level' => 'kabupaten', 'rank' => 'Juara 1', 'achieved_on' => now()->toDateString(),
        ]);
        $card = ReportCard::create(['student_id' => $this->student->id, 'academic_year_id' => $this->year->id, 'class_id' => $this->classA->id]);

        $this->actingAs($this->userWithRole('operator'))->get("/rapor/{$card->id}/cetak")->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('report-cards/print')
                ->where('cards.0.extracurriculars.0.predicate', 'Sangat Baik')
                ->where('cards.0.achievements.0.title', 'LKS Hotel'));
    }
}
