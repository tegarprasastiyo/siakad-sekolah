<?php

namespace Tests\Feature;

use App\Models\Guardian;
use App\Models\Role;
use App\Models\Student;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StudentGuardianTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        $role = Role::firstOrCreate(['name' => 'admin_sistem'], ['label' => 'Administrator Sistem']);
        $user = User::factory()->create();
        $user->roles()->attach($role->id);

        return $user;
    }

    public function test_creating_a_student_attaches_selected_guardians(): void
    {
        $father = Guardian::create(['name' => 'Ayah']);
        $mother = Guardian::create(['name' => 'Ibu']);

        $this->actingAs($this->admin())
            ->post(route('students.store'), [
                'name' => 'Murid Baru',
                'nis' => 'Z100',
                'gender' => 'L',
                'status' => 'aktif',
                'guardian_ids' => [$father->id, $mother->id],
            ])
            ->assertRedirect();

        $student = Student::where('nis', 'Z100')->firstOrFail();

        $this->assertDatabaseHas('student_guardian', [
            'student_id' => $student->id,
            'guardian_id' => $father->id,
        ]);
        $this->assertDatabaseHas('student_guardian', [
            'student_id' => $student->id,
            'guardian_id' => $mother->id,
        ]);
        $this->assertEqualsCanonicalizing(
            [$father->id, $mother->id],
            $student->guardians()->pluck('guardians.id')->all(),
        );
    }

    public function test_updating_a_student_syncs_guardians(): void
    {
        $father = Guardian::create(['name' => 'Ayah']);
        $mother = Guardian::create(['name' => 'Ibu']);

        $student = Student::create([
            'name' => 'Murid',
            'nis' => 'Z200',
            'gender' => 'L',
            'status' => 'aktif',
        ]);
        $student->guardians()->sync([$father->id, $mother->id]);

        $this->actingAs($this->admin())
            ->put(route('students.update', $student), [
                'name' => 'Murid',
                'nis' => 'Z200',
                'gender' => 'L',
                'status' => 'aktif',
                'guardian_ids' => [$mother->id],
            ])
            ->assertRedirect();

        $this->assertDatabaseMissing('student_guardian', [
            'student_id' => $student->id,
            'guardian_id' => $father->id,
        ]);
        $this->assertDatabaseHas('student_guardian', [
            'student_id' => $student->id,
            'guardian_id' => $mother->id,
        ]);
    }

    public function test_deleting_a_student_removes_its_guardian_links(): void
    {
        $guardian = Guardian::create(['name' => 'Wali']);
        $student = Student::create([
            'name' => 'Murid',
            'nis' => 'Z300',
            'gender' => 'P',
            'status' => 'aktif',
        ]);
        $student->guardians()->attach($guardian->id);

        $this->actingAs($this->admin())
            ->delete(route('students.destroy', $student))
            ->assertRedirect();

        $this->assertDatabaseMissing('students', ['id' => $student->id]);
        $this->assertDatabaseMissing('student_guardian', ['student_id' => $student->id]);
        $this->assertDatabaseHas('guardians', ['id' => $guardian->id]);
    }
}
