<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\Staff;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use App\Services\LoginAccountProvisioner;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class LoginAccountProvisionerTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        foreach (['guru', 'tata_usaha', 'murid'] as $name) {
            Role::create(['name' => $name, 'label' => $name]);
        }
    }

    public function test_it_creates_accounts_and_links_profiles(): void
    {
        $teacher = Teacher::create(['name' => 'Budi Santoso', 'gender' => 'L', 'nip' => '198501012010011001']);
        $staff = Staff::create(['name' => 'Marbun Sihombing', 'gender' => 'P']);
        $student = Student::create(['name' => 'Ani Lestari', 'gender' => 'P', 'nis' => '24.0813', 'nisn' => '0093479343']);

        $result = (new LoginAccountProvisioner)->provision();

        $this->assertSame(3, $result['accounts_created']);
        $this->assertSame(3, $result['linked']);

        $this->assertDatabaseHas('users', ['email' => '198501012010011001@sekolah.id', 'name' => 'Budi Santoso']);
        $this->assertDatabaseHas('users', ['email' => 'marbun-sihombing@sekolah.id', 'name' => 'Marbun Sihombing']);
        $this->assertDatabaseHas('users', ['email' => '24.0813@sekolah.id', 'name' => 'Ani Lestari']);

        $this->assertSame(
            User::where('email', '198501012010011001@sekolah.id')->value('id'),
            Teacher::find($teacher->id)->user_id,
        );
        $this->assertNotNull(Student::find($student->id)->user_id);

        $studentUser = User::where('email', '24.0813@sekolah.id')->firstOrFail();
        $this->assertTrue($studentUser->roles()->where('name', 'murid')->exists());
        $this->assertNotNull($studentUser->email_verified_at);
        $this->assertTrue($studentUser->must_change_password);
        $this->assertTrue(Hash::check((string) $studentUser->initial_password, $studentUser->password));
    }

    public function test_it_uses_slug_fallbacks_when_identifier_is_missing(): void
    {
        Teacher::create(['name' => 'Ayu Maisyarah', 'gender' => 'P']);
        Staff::create(['name' => 'Rahmat Hidayat', 'gender' => 'L']);

        (new LoginAccountProvisioner)->provision();

        $this->assertDatabaseHas('users', ['email' => 'ayu-maisyarah@sekolah.id']);
        $this->assertDatabaseHas('users', ['email' => 'rahmat-hidayat@sekolah.id']);
    }

    public function test_it_is_idempotent_and_does_not_duplicate(): void
    {
        Teacher::create(['name' => 'Budi Santoso', 'gender' => 'L', 'nip' => '198501012010011001']);

        $provisioner = new LoginAccountProvisioner;
        $provisioner->provision();
        $second = $provisioner->provision();

        $this->assertSame(0, $second['accounts_created']);
        $this->assertSame(0, $second['linked']);
        $this->assertSame(1, User::count());
    }

    public function test_it_can_limit_to_a_single_role(): void
    {
        Teacher::create(['name' => 'Budi Santoso', 'gender' => 'L', 'nip' => '198501012010011001']);
        Student::create(['name' => 'Ani Lestari', 'gender' => 'P', 'nis' => '24001']);

        $result = (new LoginAccountProvisioner)->provision('murid');

        $this->assertSame(1, $result['accounts_created']);
        $this->assertSame(1, Student::whereNotNull('user_id')->count());
        $this->assertSame(0, Teacher::whereNotNull('user_id')->count());
    }
}
