<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\Staff;
use App\Models\Teacher;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class StaffMoveToTeacherTest extends TestCase
{
    use RefreshDatabase;

    private function userWithRoles(string ...$roles): User
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::whereIn('name', $roles)->pluck('id'));

        return $user;
    }

    public function test_operator_moves_staff_to_teacher_keeping_account_and_history(): void
    {
        $this->seed(RolePermissionSeeder::class);
        $account = $this->userWithRoles('tata_usaha', 'bkk');
        $staff = Staff::create([
            'user_id' => $account->id, 'nip' => '1987', 'name' => 'Rani Contoh', 'gender' => 'P',
            'position' => 'Tata Usaha', 'phone' => '0812', 'employment_status' => 'honorer', 'status' => 'aktif',
        ]);
        DB::table('library_visits')->insert([
            'member_type' => 'tendik', 'staff_id' => $staff->id, 'name' => 'Rani Contoh', 'purpose' => 'Membaca',
            'method' => 'manual', 'visited_at' => now(), 'created_at' => now(), 'updated_at' => now(),
        ]);

        $this->actingAs($this->userWithRoles('operator'))
            ->post("/staff/{$staff->id}/jadikan-guru", ['position' => 'Guru Mapel Kimia'])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseMissing('staff', ['id' => $staff->id]);
        $teacher = Teacher::where('name', 'Rani Contoh')->firstOrFail();
        $this->assertSame($account->id, $teacher->user_id);
        $this->assertSame('1987', $teacher->nip);
        $this->assertSame('Guru Mapel Kimia', $teacher->position);
        $this->assertEqualsCanonicalizing(['guru', 'bkk'], $account->fresh()->roles->pluck('name')->all());
        $this->assertDatabaseHas('library_visits', ['teacher_id' => $teacher->id, 'staff_id' => null, 'member_type' => 'guru']);
    }

    public function test_nip_already_used_by_a_teacher_is_refused(): void
    {
        $this->seed(RolePermissionSeeder::class);
        Teacher::create(['nip' => '555', 'name' => 'Guru Lama', 'gender' => 'L']);
        $staff = Staff::create(['nip' => '555', 'name' => 'Tendik Sama', 'gender' => 'L']);

        $this->actingAs($this->userWithRoles('operator'))
            ->post("/staff/{$staff->id}/jadikan-guru")
            ->assertSessionHasErrors('position');

        $this->assertDatabaseHas('staff', ['id' => $staff->id]);
    }

    public function test_roles_without_both_permissions_cannot_move(): void
    {
        $this->seed(RolePermissionSeeder::class);
        $staff = Staff::create(['name' => 'Tendik', 'gender' => 'L']);

        foreach (['guru', 'kepegawaian'] as $role) {
            $this->actingAs($this->userWithRoles($role))
                ->post("/staff/{$staff->id}/jadikan-guru")
                ->assertForbidden();
        }

        $this->assertDatabaseHas('staff', ['id' => $staff->id]);
    }
}
