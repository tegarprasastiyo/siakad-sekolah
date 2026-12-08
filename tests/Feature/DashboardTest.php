<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\CalendarEvent;
use App\Models\Major;
use App\Models\Role;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page()
    {
        $response = $this->get(route('dashboard'));
        $response->assertRedirect(route('login'));
    }

    public function test_authenticated_users_can_visit_the_dashboard()
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $response = $this->get(route('dashboard'));
        $response->assertOk();
    }

    /**
     * @return array<int, string>
     */
    private function shortcutKeysFor(string $role): array
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        $keys = [];
        $this->actingAs($user)->get(route('dashboard'))->assertOk()
            ->assertInertia(function (Assert $page) use (&$keys) {
                $keys = collect($page->toArray()['props']['quickLinks'])->pluck('key')->all();
            });

        return $keys;
    }

    public function test_dashboard_sends_semester_and_only_visible_agenda(): void
    {
        $this->seed(RolePermissionSeeder::class);
        $year = AcademicYear::create(['name' => '2026/2027', 'semester' => 'ganjil', 'is_active' => true, 'start_date' => now()->subMonth()->toDateString(), 'end_date' => now()->addMonth()->toDateString()]);
        $major = Major::create(['code' => 'FAR', 'name' => 'Farmasi']);
        $own = SchoolClass::create(['name' => 'X FARMASI A', 'major_id' => $major->id, 'academic_year_id' => $year->id]);
        $other = SchoolClass::create(['name' => 'X FARMASI B', 'major_id' => $major->id, 'academic_year_id' => $year->id]);

        $murid = User::factory()->create();
        $murid->roles()->attach(Role::where('name', 'murid')->value('id'));
        Student::create(['nis' => '3001', 'name' => 'Siswa Uji', 'gender' => 'L', 'class_id' => $own->id, 'status' => 'aktif', 'user_id' => $murid->id]);

        $date = now()->addWeek()->toDateString();
        $event = fn (string $title, array $audience) => CalendarEvent::create(array_merge(['title' => $title, 'category' => 'ujian', 'start_date' => $date, 'end_date' => $date], $audience));
        $event('Ujian umum', ['audience_type' => 'all']);
        $event('Ujian kelas sendiri', ['audience_type' => 'class', 'class_id' => $own->id]);
        $event('Ujian kelas lain', ['audience_type' => 'class', 'class_id' => $other->id]);

        $this->actingAs($murid)->get(route('dashboard'))->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('semester.start', $year->start_date->toDateString())
                ->where('semester.end', $year->end_date->toDateString())
                ->has('calendarEvents', 2)
                ->where('calendarEvents.0.title', 'Ujian umum')
                ->where('calendarEvents.1.title', 'Ujian kelas sendiri'));
    }

    public function test_dashboard_shortcuts_follow_each_role(): void
    {
        $this->seed(RolePermissionSeeder::class);

        $murid = $this->shortcutKeysFor('murid');
        $this->assertContains('campus-3d', $murid);
        $this->assertContains('learn-tasks', $murid);
        $this->assertNotContains('cashier', $murid);

        $this->assertContains('cashier', $this->shortcutKeysFor('bendahara'));
        $this->assertContains('student-affairs', $this->shortcutKeysFor('waka_kesiswaan'));
        $this->assertContains('library-loans', $this->shortcutKeysFor('pustakawan'));

        $operator = $this->shortcutKeysFor('operator');
        $this->assertContains('campus-3d', $operator);
        $this->assertLessThanOrEqual(6, count($operator));
    }
}
