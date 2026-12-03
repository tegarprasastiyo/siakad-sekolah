<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\Major;
use App\Models\PmbApplication;
use App\Models\Role;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PmbConversionTest extends TestCase
{
    use RefreshDatabase;

    private SchoolClass $class;

    private User $operator;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $year = AcademicYear::create(['name' => '2026/2027', 'semester' => 'ganjil', 'is_active' => true]);
        $major = Major::create(['code' => 'TKJ', 'name' => 'TKJ']);
        $this->class = SchoolClass::create(['name' => 'X TKJ 1', 'major_id' => $major->id, 'academic_year_id' => $year->id]);
        $this->operator = User::factory()->create();
        $this->operator->roles()->attach(Role::where('name', 'operator')->value('id'));
    }

    private function application(string $status): PmbApplication
    {
        return PmbApplication::create([
            'registration_number' => 'PMB-2026-'.random_int(1000, 9999),
            'major_id' => $this->class->major_id,
            'academic_year_id' => $this->class->academic_year_id,
            'name' => 'Calon Siswa',
            'gender' => 'P',
            'nisn' => (string) random_int(1000000000, 9999999999),
            'birth_place' => 'Kisaran',
            'birth_date' => '2011-02-03',
            'phone' => '081200000001',
            'address' => 'Jl. Melati 2',
            'guardian_name' => 'Ibu Calon',
            'guardian_phone' => '081200000002',
            'guardian_relation' => 'ortu',
            'status' => $status,
            'submitted_at' => now(),
        ]);
    }

    public function test_accepted_applicant_becomes_student_with_accounts_once(): void
    {
        $application = $this->application('diterima');

        $this->actingAs($this->operator)
            ->post(route('pmb.admin.convert', $application), ['nis' => '26001', 'class_id' => $this->class->id])
            ->assertSessionHas('success');

        $student = Student::where('nis', '26001')->firstOrFail();
        $this->assertSame('aktif', $student->status);
        $this->assertSame($this->class->id, (int) $student->class_id);
        $this->assertSame($application->nisn, $student->nisn);
        $this->assertTrue($student->user->hasRole('murid'));
        $this->assertTrue((bool) $student->user->must_change_password);

        $guardian = $student->guardians()->firstOrFail();
        $this->assertSame('Ibu Calon', $guardian->name);
        $this->assertTrue($guardian->user->hasRole('orang_tua'));
        $this->assertSame('wali-26001@sekolah.id', $guardian->user->email);
        $this->assertSame($student->id, (int) $application->fresh()->student_id);

        $this->actingAs($this->operator)
            ->post(route('pmb.admin.convert', $application), ['nis' => '26002', 'class_id' => $this->class->id])
            ->assertSessionHasErrors('nis');
        $this->assertSame(1, Student::count());

        $this->actingAs($this->operator)->patch(route('pmb.admin.review', $application), ['status' => 'pending'])->assertSessionHas('error');
        $this->assertSame('diterima', $application->fresh()->status);
    }

    public function test_pending_applicant_and_unauthorized_roles_are_refused(): void
    {
        $pending = $this->application('pending');

        $this->actingAs($this->operator)
            ->post(route('pmb.admin.convert', $pending), ['nis' => '26003', 'class_id' => $this->class->id])
            ->assertSessionHasErrors('nis');

        $staff = User::factory()->create();
        $staff->roles()->attach(Role::where('name', 'tata_usaha')->value('id'));

        $this->actingAs($staff)
            ->post(route('pmb.admin.convert', $this->application('diterima')), ['nis' => '26004', 'class_id' => $this->class->id])
            ->assertForbidden();

        $this->assertSame(0, Student::count());
    }
}
