<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\Guardian;
use App\Models\Major;
use App\Models\Role;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\User;
use App\Notifications\StudentMarkedAbsent;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\CreatesSuperuser;
use Tests\TestCase;

class ParentPortalTest extends TestCase
{
    use CreatesSuperuser, RefreshDatabase;

    private SchoolClass $class;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $year = AcademicYear::create(['name' => '2026/2027', 'semester' => 'ganjil', 'is_active' => true]);
        $major = Major::create(['code' => 'TKJ', 'name' => 'Teknik Komputer dan Jaringan']);
        $this->class = SchoolClass::create(['name' => 'X TKJ 1', 'major_id' => $major->id, 'academic_year_id' => $year->id]);
    }

    private function student(string $nis): Student
    {
        return Student::create(['name' => "Siswa {$nis}", 'nis' => $nis, 'gender' => 'L', 'status' => 'aktif', 'class_id' => $this->class->id]);
    }

    /** @return array{0: User, 1: Guardian} */
    private function parentOf(Student ...$children): array
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::where('name', 'orang_tua')->value('id'));
        $guardian = Guardian::create(['name' => $user->name, 'user_id' => $user->id]);
        $guardian->students()->attach(collect($children)->pluck('id')->all(), ['relation' => 'ayah']);

        return [$user, $guardian];
    }

    public function test_parent_sees_own_child_with_attendance_summary(): void
    {
        $child = $this->student('P001');
        [$parent] = $this->parentOf($child);

        Attendance::create(['student_id' => $child->id, 'class_id' => $this->class->id, 'date' => now()->startOfMonth()->toDateString(), 'status' => 'sakit']);

        $this->actingAs($parent)
            ->get(route('parent.children'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('parent/children')
                ->has('children', 1)
                ->where('child.id', $child->id)
                ->where('child.class_name', 'X TKJ 1')
                ->where('attendance.counts.sakit', 1));
    }

    public function test_parent_cannot_open_another_family_child(): void
    {
        $mine = $this->student('P001');
        $other = $this->student('P002');
        [$parent] = $this->parentOf($mine);

        $this->actingAs($parent)
            ->get(route('parent.children', ['anak' => $other->id]))
            ->assertForbidden();
    }

    public function test_parent_without_linked_children_sees_empty_state(): void
    {
        [$parent] = $this->parentOf();

        $this->actingAs($parent)
            ->get(route('parent.children'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('children', 0)
                ->where('child', null));
    }

    public function test_other_roles_cannot_open_parent_portal(): void
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::where('name', 'murid')->value('id'));

        $this->actingAs($user)->get(route('parent.children'))->assertForbidden();
    }

    public function test_guardian_is_notified_once_when_child_becomes_absent(): void
    {
        Notification::fake();

        $child = $this->student('P001');
        [$parent] = $this->parentOf($child);

        $operator = User::factory()->create();
        $operator->roles()->attach($this->superuserRole()->id);

        $payload = fn (string $status) => [
            'class_id' => $this->class->id,
            'date' => '2026-12-01',
            'records' => [['student_id' => $child->id, 'status' => $status]],
        ];

        $this->actingAs($operator)->post(route('attendances.store'), $payload('hadir'))->assertRedirect();
        Notification::assertNothingSent();

        $this->actingAs($operator)->post(route('attendances.store'), $payload('alpha'))->assertRedirect();
        $this->actingAs($operator)->post(route('attendances.store'), $payload('alpha'))->assertRedirect();

        Notification::assertSentToTimes($parent, StudentMarkedAbsent::class, 1);
    }
}
