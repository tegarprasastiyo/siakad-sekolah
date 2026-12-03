<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\Guardian;
use App\Models\Student;
use App\Models\User;
use App\Services\LoginAccountProvisioner;
use App\Support\InitialPassword;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class PasswordPolicyTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);
    }

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create();
        $user->assignRole($role);

        return $user;
    }

    public function test_provisioned_accounts_get_distinct_random_passwords_and_must_change_them(): void
    {
        Student::create(['nis' => '1001', 'name' => 'Ani', 'gender' => 'P']);
        Student::create(['nis' => '1002', 'name' => 'Budi', 'gender' => 'L']);

        app(LoginAccountProvisioner::class)->provision('murid');

        $users = User::whereIn('email', ['1001@sekolah.id', '1002@sekolah.id'])->get();
        $this->assertCount(2, $users);
        $this->assertTrue($users->every(fn (User $user) => $user->must_change_password));
        $this->assertNotSame($users[0]->initial_password, $users[1]->initial_password);
        $this->assertFalse(Hash::check('password', $users[0]->password));
        $this->assertTrue(Hash::check((string) $users[0]->initial_password, $users[0]->password));
    }

    public function test_user_with_initial_password_is_redirected_until_it_is_changed(): void
    {
        $user = User::factory()->create();
        $plain = InitialPassword::assign($user);

        $this->actingAs($user)->get('/dashboard')->assertRedirect(route('password.force'));
        $this->actingAs($user)->get(route('password.force'))->assertOk();

        $this->actingAs($user)->put(route('password.force.update'), [
            'current_password' => $plain,
            'password' => 'SandiBaru#2026',
            'password_confirmation' => 'SandiBaru#2026',
        ])->assertRedirect(route('dashboard'));

        $user->refresh();
        $this->assertFalse($user->must_change_password);
        $this->assertNull($user->initial_password);
        $this->actingAs($user)->get('/dashboard')->assertOk();
    }

    public function test_new_password_must_differ_from_the_initial_one(): void
    {
        $user = User::factory()->create();
        $plain = InitialPassword::assign($user);

        $this->actingAs($user)->put(route('password.force.update'), [
            'current_password' => $plain,
            'password' => $plain,
            'password_confirmation' => $plain,
        ])->assertSessionHasErrors('password');

        $this->assertTrue($user->refresh()->must_change_password);
    }

    public function test_initial_password_is_stored_encrypted(): void
    {
        $user = User::factory()->create();
        $plain = InitialPassword::assign($user);

        $raw = (string) \DB::table('users')->where('id', $user->id)->value('initial_password');
        $this->assertNotSame($plain, $raw);
        $this->assertStringNotContainsString($plain, $raw);
    }

    public function test_login_card_shows_only_unchanged_initial_passwords(): void
    {
        $operator = $this->userWithRole('operator');
        $fresh = $this->userWithRole('murid');
        $plain = InitialPassword::assign($fresh);
        $changed = $this->userWithRole('murid');

        $response = $this->actingAs($operator)->get(route('login-cards.index'))->assertOk();
        $cards = collect($response->inertiaProps('cards.data'))->keyBy('id');

        $this->assertSame($plain, $cards[$fresh->id]['password']);
        $this->assertNull($cards[$changed->id]['password']);
    }

    public function test_operator_can_reset_a_student_password_but_not_an_admin(): void
    {
        $operator = $this->userWithRole('operator');
        $student = $this->userWithRole('murid');
        $admin = $this->userWithRole('admin_sistem');

        $this->actingAs($operator)->post(route('login-cards.reset', $student))->assertRedirect();
        $this->assertTrue($student->refresh()->must_change_password);
        $this->assertDatabaseHas('activity_logs', ['module' => 'users', 'subject_id' => $student->id]);

        $this->actingAs($operator)->post(route('login-cards.reset', $admin))->assertForbidden();
        $this->assertFalse($admin->refresh()->must_change_password);
    }

    public function test_users_without_permission_cannot_reset_passwords(): void
    {
        $teacher = $this->userWithRole('guru');
        $student = $this->userWithRole('murid');

        $this->actingAs($teacher)->post(route('login-cards.reset', $student))->assertForbidden();
    }

    public function test_students_can_log_in_with_their_nis(): void
    {
        $user = User::factory()->create(['password' => 'rahasia-123']);
        Student::create(['nis' => '24.0813', 'name' => 'Citra', 'gender' => 'P', 'user_id' => $user->id]);

        $this->post(route('login.store'), ['email' => '24.0813', 'password' => 'rahasia-123']);

        $this->assertAuthenticatedAs($user);
        $this->assertNotNull($user->refresh()->last_login_at);
    }

    public function test_guardians_can_log_in_with_their_phone_number(): void
    {
        $user = User::factory()->create(['password' => 'rahasia-123']);
        Guardian::create(['name' => 'Wali', 'phone' => '0812-3456-7890', 'user_id' => $user->id]);

        $this->post(route('login.store'), ['email' => '+6281234567890', 'password' => 'rahasia-123']);

        $this->assertAuthenticatedAs($user);
    }

    public function test_failed_logins_are_recorded(): void
    {
        User::factory()->create(['email' => 'ani@sekolah.id']);

        $this->post(route('login.store'), ['email' => 'ani@sekolah.id', 'password' => 'salah']);

        $this->assertGuest();
        $this->assertTrue(ActivityLog::where('action', 'login_failed')->exists());
    }
}
