<?php

namespace Tests\Feature;

use App\Models\Guardian;
use App\Models\Role;
use App\Models\Student;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class GuardianTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        $role = Role::firstOrCreate(['name' => 'admin_sistem'], ['label' => 'Administrator Sistem']);
        $user = User::factory()->create();
        $user->roles()->attach($role->id);

        return $user;
    }

    public function test_guests_are_redirected_to_the_login_page(): void
    {
        $this->get(route('guardians.index'))->assertRedirect(route('login'));
    }

    public function test_users_without_permission_cannot_view_guardians(): void
    {
        $this->actingAs(User::factory()->create())
            ->get(route('guardians.index'))
            ->assertForbidden();
    }

    public function test_admin_can_view_the_guardian_index(): void
    {
        $guardian = Guardian::create(['name' => 'Budi Santoso', 'phone' => '08123456789']);

        $this->actingAs($this->admin())
            ->get(route('guardians.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('master/guardians')
                ->has('guardians.data', 1)
                ->where('guardians.data.0.name', 'Budi Santoso'));
    }

    public function test_admin_can_create_a_guardian(): void
    {
        $this->actingAs($this->admin())
            ->post(route('guardians.store'), [
                'name' => 'Siti Aminah',
                'gender' => 'P',
                'phone' => '081200000001',
                'email' => 'siti@example.com',
                'address' => 'Jl. Merdeka No. 1',
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('guardians', [
            'name' => 'Siti Aminah',
            'gender' => 'P',
            'phone' => '081200000001',
        ]);
    }

    public function test_admin_can_update_a_guardian(): void
    {
        $guardian = Guardian::create(['name' => 'Nama Lama', 'phone' => '0800']);

        $this->actingAs($this->admin())
            ->put(route('guardians.update', $guardian), [
                'name' => 'Nama Baru',
                'gender' => 'L',
                'phone' => '081299999999',
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('guardians', [
            'id' => $guardian->id,
            'name' => 'Nama Baru',
            'phone' => '081299999999',
        ]);
    }

    public function test_admin_can_delete_a_guardian(): void
    {
        $guardian = Guardian::create(['name' => 'Akan Dihapus']);

        $this->actingAs($this->admin())
            ->delete(route('guardians.destroy', $guardian))
            ->assertRedirect();

        $this->assertDatabaseMissing('guardians', ['id' => $guardian->id]);
    }

    public function test_guardian_linked_to_a_student_cannot_be_deleted(): void
    {
        $guardian = Guardian::create(['name' => 'Wali Terhubung']);
        $student = Student::create([
            'name' => 'Murid',
            'nis' => 'Z001',
            'gender' => 'L',
            'status' => 'aktif',
        ]);
        $student->guardians()->attach($guardian->id);

        $this->actingAs($this->admin())
            ->delete(route('guardians.destroy', $guardian))
            ->assertRedirect();

        $this->assertDatabaseHas('guardians', ['id' => $guardian->id]);
    }
}
