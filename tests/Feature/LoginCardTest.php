<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class LoginCardTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        $role = Role::firstOrCreate(['name' => 'admin_sistem'], ['label' => 'Administrator Sistem']);
        $user = User::factory()->create(['name' => 'Zzz Admin']);
        $user->roles()->attach($role->id);

        return $user;
    }

    private function sampleAccounts(): void
    {
        Role::firstOrCreate(['name' => 'guru'], ['label' => 'Guru']);
        Role::firstOrCreate(['name' => 'murid'], ['label' => 'Murid']);

        $teacherUser = User::factory()->create(['name' => 'Budi Santoso', 'email' => '198501012010011001@sekolah.id']);
        $teacherUser->roles()->attach(Role::where('name', 'guru')->value('id'));
        Teacher::create(['user_id' => $teacherUser->id, 'name' => 'Budi Santoso', 'gender' => 'L', 'nip' => '198501012010011001']);

        $studentUser = User::factory()->create(['name' => 'Ani Lestari', 'email' => '24.0813@sekolah.id']);
        $studentUser->roles()->attach(Role::where('name', 'murid')->value('id'));
        Student::create(['user_id' => $studentUser->id, 'name' => 'Ani Lestari', 'gender' => 'P', 'nis' => '24.0813']);
    }

    public function test_guests_are_redirected_to_login(): void
    {
        $this->get(route('login-cards.index'))->assertRedirect(route('login'));
    }

    public function test_users_without_permission_cannot_view_cards(): void
    {
        $this->actingAs(User::factory()->create())
            ->get(route('login-cards.index'))
            ->assertForbidden();
    }

    public function test_admin_can_view_the_login_cards_index(): void
    {
        $this->sampleAccounts();

        $this->actingAs($this->admin())
            ->get(route('login-cards.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('login-cards/index')
                ->where('password', 'password')
                ->has('cards.data', 3)
                ->where('cards.data.0.name', 'Ani Lestari')
                ->where('cards.data.0.email', '24.0813@sekolah.id'));
    }

    public function test_admin_can_open_the_print_page(): void
    {
        $this->sampleAccounts();

        $this->actingAs($this->admin())
            ->get(route('login-cards.print'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('login-cards/print')
                ->has('cards')
                ->has('school.name')
                ->where('password', 'password'));
    }

    public function test_admin_can_download_the_csv(): void
    {
        $this->sampleAccounts();

        $response = $this->actingAs($this->admin())->get(route('login-cards.csv'));

        $response->assertOk();
        $response->assertHeader('content-type', 'text/csv; charset=UTF-8');

        $content = $response->streamedContent();

        $this->assertStringContainsString('Kelompok,Nama,Identitas,Kelas,Email,Sandi,Peran', $content);
        $this->assertStringContainsString('24.0813@sekolah.id', $content);
        $this->assertStringContainsString('198501012010011001@sekolah.id', $content);
    }
}
