<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\Major;
use App\Models\Role;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class Campus3dTest extends TestCase
{
    use RefreshDatabase;

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    public function test_dashboard_aggregates_per_class_without_student_names(): void
    {
        $this->seed(RolePermissionSeeder::class);
        $year = AcademicYear::create(['name' => '2026/2027', 'semester' => 'ganjil', 'is_active' => true, 'start_date' => '2026-07-01', 'end_date' => '2026-12-31']);
        $major = Major::create(['code' => 'FAR', 'name' => 'Farmasi']);
        $class = SchoolClass::create(['name' => 'XI FARMASI A', 'major_id' => $major->id, 'academic_year_id' => $year->id]);
        SchoolClass::create(['name' => 'XII FARMASI A', 'major_id' => $major->id, 'academic_year_id' => $year->id]);
        $student = Student::create(['nis' => '2001', 'name' => 'Nama Rahasia', 'gender' => 'P', 'class_id' => $class->id, 'status' => 'aktif']);
        Attendance::create(['student_id' => $student->id, 'class_id' => $class->id, 'date' => now()->toDateString(), 'status' => 'hadir']);
        Attendance::create(['student_id' => $student->id, 'class_id' => $class->id, 'date' => now()->subDay()->toDateString(), 'status' => 'alpha']);

        $response = $this->actingAs($this->userWithRole('kepala_sekolah'))->get('/reports/dashboard-3d')->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('management/campus-3d')
            ->has('classes', 1)
            ->where('classes.0.grade', 11)
            ->where('classes.0.major', 'FAR')
            ->where('classes.0.students', 1)
            ->where('classes.0.attendance_rate', 50)
            ->where('classes.0.alpha', 1));
        $this->assertStringNotContainsString('Nama Rahasia', $response->getContent());

        $this->actingAs($this->userWithRole('waka_kesiswaan'))->get('/reports/dashboard-3d')->assertOk();
        $this->actingAs($this->userWithRole('guru'))->get('/reports/dashboard-3d')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('restricted', false)->where('classes.0.alpha', 1));

        // Murid: semua role bisa membuka, tetapi tanpa angka alpa/pelanggaran; kelasnya disorot.
        $murid = $this->userWithRole('murid');
        $student->update(['user_id' => $murid->id]);
        $this->actingAs($murid)->get('/reports/dashboard-3d')->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('restricted', true)
                ->where('classes.0.alpha', null)
                ->where('classes.0.discipline', null)
                ->where('classes.0.attendance_rate', 50)
                ->where('ownClassIds', [$class->id]));
        $this->actingAs($this->userWithRole('orang_tua'))->get('/reports/dashboard-3d')->assertOk();
    }
}
