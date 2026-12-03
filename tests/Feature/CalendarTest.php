<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\Assignment;
use App\Models\CalendarEvent;
use App\Models\Major;
use App\Models\Role;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\Subject;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\CreatesSuperuser;
use Tests\TestCase;

class CalendarTest extends TestCase
{
    use CreatesSuperuser, RefreshDatabase;

    private SchoolClass $classA;

    private SchoolClass $classB;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $year = AcademicYear::create(['name' => '2026/2027', 'semester' => 'ganjil', 'is_active' => true]);
        $major = Major::create(['code' => 'TBSM', 'name' => 'TBSM']);
        $this->classA = SchoolClass::create(['name' => 'X TBSM 1', 'major_id' => $major->id, 'academic_year_id' => $year->id]);
        $this->classB = SchoolClass::create(['name' => 'X TBSM 2', 'major_id' => $major->id, 'academic_year_id' => $year->id]);
    }

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    public function test_student_sees_school_and_own_class_events_plus_deadlines(): void
    {
        $user = $this->userWithRole('murid');
        Student::create(['user_id' => $user->id, 'name' => 'Murid', 'nis' => 'K1', 'gender' => 'L', 'status' => 'aktif', 'class_id' => $this->classA->id]);

        $date = '2026-12-10';
        CalendarEvent::create(['title' => 'PAS', 'category' => 'ujian', 'start_date' => $date, 'end_date' => $date, 'audience_type' => 'all']);
        CalendarEvent::create(['title' => 'Kunjungan A', 'category' => 'kegiatan', 'start_date' => $date, 'end_date' => $date, 'audience_type' => 'class', 'class_id' => $this->classA->id]);
        CalendarEvent::create(['title' => 'Kunjungan B', 'category' => 'kegiatan', 'start_date' => $date, 'end_date' => $date, 'audience_type' => 'class', 'class_id' => $this->classB->id]);
        CalendarEvent::create(['title' => 'Rapat guru', 'category' => 'rapat', 'start_date' => $date, 'end_date' => $date, 'audience_type' => 'role', 'role_id' => Role::where('name', 'guru')->value('id')]);

        $subject = Subject::create(['code' => 'PJOK', 'name' => 'PJOK']);
        Assignment::create(['class_id' => $this->classA->id, 'subject_id' => $subject->id, 'title' => 'Laporan lari', 'due_date' => '2026-12-12']);
        Assignment::create(['class_id' => $this->classB->id, 'subject_id' => $subject->id, 'title' => 'Tugas kelas lain', 'due_date' => '2026-12-12']);

        $this->actingAs($user)->get(route('calendar.index', ['bulan' => '2026-12']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('calendar/index')
                ->has('events', 2)
                ->where('events.0.title', 'PAS')
                ->where('events.1.title', 'Kunjungan A')
                ->has('deadlines', 1)
                ->where('deadlines.0.title', 'Laporan lari'));

        $this->actingAs($user)->post(route('calendar.store'), [])->assertForbidden();
    }

    public function test_holiday_blocks_attendance_entry(): void
    {
        CalendarEvent::create(['title' => 'Libur semester', 'category' => 'libur', 'start_date' => '2026-12-22', 'end_date' => '2026-12-31', 'audience_type' => 'all']);
        $student = Student::create(['name' => 'S', 'nis' => 'K2', 'gender' => 'P', 'status' => 'aktif', 'class_id' => $this->classA->id]);

        $operator = User::factory()->create();
        $operator->roles()->attach($this->superuserRole()->id);

        $this->actingAs($operator)->post(route('attendances.store'), [
            'class_id' => $this->classA->id,
            'date' => '2026-12-24',
            'records' => [['student_id' => $student->id, 'status' => 'hadir']],
        ])->assertSessionHasErrors('date');

        $this->assertDatabaseCount('attendances', 0);
    }

    public function test_waka_manages_events_with_valid_range(): void
    {
        $waka = $this->userWithRole('waka');

        $this->actingAs($waka)->post(route('calendar.store'), [
            'title' => 'Ujian', 'category' => 'ujian', 'start_date' => '2026-12-10', 'end_date' => '2026-12-09', 'audience_type' => 'all',
        ])->assertSessionHasErrors('end_date');

        $this->actingAs($waka)->post(route('calendar.store'), [
            'title' => 'Ujian', 'category' => 'ujian', 'start_date' => '2026-12-10', 'end_date' => '2026-12-12', 'audience_type' => 'class', 'class_id' => $this->classA->id,
        ])->assertSessionHas('success');

        $this->assertDatabaseHas('calendar_events', ['title' => 'Ujian', 'class_id' => $this->classA->id]);
    }
}
