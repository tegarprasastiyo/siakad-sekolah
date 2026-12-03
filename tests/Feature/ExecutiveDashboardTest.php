<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\Major;
use App\Models\Role;
use App\Models\Schedule;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\TeachingJournal;
use App\Models\User;
use Carbon\CarbonImmutable;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ExecutiveDashboardTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);
        // Rabu: minggu berjalan punya hari Senin–Rabu.
        $this->travelTo(CarbonImmutable::parse('2026-12-02 09:00:00'));
    }

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    public function test_only_management_roles_open_it_and_finance_follows_permission(): void
    {
        $this->actingAs($this->userWithRole('guru'))->get('/reports/eksekutif')->assertForbidden();

        $this->actingAs($this->userWithRole('operator'))
            ->get('/reports/eksekutif')
            ->assertInertia(fn (Assert $page) => $page->component('management/executive')->where('finance', null));

        $this->actingAs($this->userWithRole('kepala_sekolah'))
            ->get('/reports/eksekutif')
            ->assertInertia(fn (Assert $page) => $page->has('finance.months', 6));
    }

    public function test_aggregates_attendance_risk_and_teacher_journals(): void
    {
        $year = AcademicYear::create(['name' => '2026/2027', 'semester' => 'ganjil', 'is_active' => true]);
        $major = Major::create(['code' => 'TKJ', 'name' => 'TKJ']);
        $class = SchoolClass::create(['name' => 'X TKJ 1', 'major_id' => $major->id, 'academic_year_id' => $year->id]);
        $truant = Student::create(['name' => 'Siswa A', 'nis' => '8001', 'gender' => 'L', 'status' => 'aktif', 'class_id' => $class->id]);
        $regular = Student::create(['name' => 'Siswa B', 'nis' => '8002', 'gender' => 'P', 'status' => 'aktif', 'class_id' => $class->id]);

        foreach (['2026-11-30', '2026-12-01', '2026-12-02'] as $day) {
            Attendance::create(['student_id' => $truant->id, 'class_id' => $class->id, 'date' => $day, 'status' => 'alpha']);
            Attendance::create(['student_id' => $regular->id, 'class_id' => $class->id, 'date' => $day, 'status' => 'hadir']);
        }

        $teacher = Teacher::create(['name' => 'Guru Jurnal', 'gender' => 'L', 'status' => 'aktif']);
        $subject = Subject::create(['code' => 'MTK', 'name' => 'Matematika']);
        Schedule::create(['academic_year_id' => $year->id, 'class_id' => $class->id, 'subject_id' => $subject->id, 'teacher_id' => $teacher->id, 'day' => 'senin', 'start_time' => '07:30', 'end_time' => '09:00']);
        TeachingJournal::create(['teacher_id' => $teacher->id, 'class_id' => $class->id, 'subject_id' => $subject->id, 'date' => '2026-11-30', 'topic' => 'Logika']);

        $this->actingAs($this->userWithRole('kepala_sekolah'))
            ->get('/reports/eksekutif')
            ->assertInertia(fn (Assert $page) => $page
                ->has('trend.weeks', 8)
                ->where('trend.weeks.7', '2026-11-30')
                ->where('trend.majors.0.major', 'TKJ')
                ->where('trend.school.7', 50)
                ->where('early_warning.at_risk', 1)
                ->where('early_warning.absence', 1)
                ->where('early_warning.top.0.name', 'Siswa A')
                ->where('early_warning.classes.0.at_risk', 1)
                // 30 hari (3 Nov s.d. 2 Des) memuat 4 hari Senin; 1 jurnal tertulis.
                ->where('teachers.rows.0.name', 'Guru Jurnal')
                ->where('teachers.rows.0.sessions', 4)
                ->where('teachers.rows.0.journals', 1)
                ->where('teachers.rows.0.journal_rate', 25)
                ->missing('early_warning.top.0.discipline_points'));
    }
}
