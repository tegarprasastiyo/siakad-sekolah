<?php

namespace Tests\Feature;

use App\Models\Role;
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
