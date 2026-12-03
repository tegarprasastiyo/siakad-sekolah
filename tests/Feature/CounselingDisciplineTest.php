<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\ActivityLog;
use App\Models\CounselingRecord;
use App\Models\DisciplinaryRecord;
use App\Models\Guardian;
use App\Models\Major;
use App\Models\Role;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\StudyGroup;
use App\Models\Teacher;
use App\Models\User;
use App\Models\ViolationType;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CounselingDisciplineTest extends TestCase
{
    use RefreshDatabase;

    private AcademicYear $year;

    private SchoolClass $classA;

    private SchoolClass $classB;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $this->year = AcademicYear::create(['name' => '2026/2027', 'semester' => 'ganjil', 'is_active' => true]);
        $major = Major::create(['code' => 'TKJ', 'name' => 'TKJ']);
        $this->classA = SchoolClass::create(['name' => 'X TKJ 1', 'major_id' => $major->id, 'academic_year_id' => $this->year->id]);
        $this->classB = SchoolClass::create(['name' => 'X TKJ 2', 'major_id' => $major->id, 'academic_year_id' => $this->year->id]);
    }

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    private function student(string $nis, SchoolClass $class): Student
    {
        return Student::create(['name' => "Siswa {$nis}", 'nis' => $nis, 'gender' => 'P', 'status' => 'aktif', 'class_id' => $class->id]);
    }

    /** Guru BK dengan rombel "Bimbingan Konseling" berisi siswa tertentu. */
    private function counselorFor(Student ...$students): User
    {
        $user = $this->userWithRole('bk');
        $teacher = Teacher::create(['name' => 'Guru BK', 'gender' => 'P', 'user_id' => $user->id]);

        $group = StudyGroup::create([
            'name' => 'BK X',
            'type' => 'wali',
            'academic_year_id' => $this->year->id,
            'teacher_id' => $teacher->id,
            'dapodik_jenis_rombel' => 'Bimbingan Konseling',
        ]);
        $group->students()->attach(collect($students)->pluck('id')->all());

        return $user;
    }

    private function violation(int $points = 10): ViolationType
    {
        return ViolationType::create(['name' => "Pelanggaran {$points}", 'category' => 'ringan', 'points' => $points, 'is_active' => true]);
    }

    public function test_counselor_records_discipline_with_points_snapshot(): void
    {
        $student = $this->student('B001', $this->classA);
        $bk = $this->counselorFor($student);
        $type = $this->violation(15);

        $this->actingAs($bk)->post(route('discipline.store'), [
            'student_id' => $student->id,
            'violation_type_id' => $type->id,
            'occurred_on' => now()->toDateString(),
            'action_taken' => 'Teguran lisan',
        ])->assertRedirect()->assertSessionHas('success');

        $type->update(['points' => 50]);

        $record = DisciplinaryRecord::firstOrFail();
        $this->assertSame(15, $record->points);
        $this->assertSame($this->year->id, $record->academic_year_id);
        $this->assertSame($bk->id, $record->created_by);
    }

    public function test_counselor_cannot_touch_students_outside_caseload(): void
    {
        $mine = $this->student('B001', $this->classA);
        $other = $this->student('B002', $this->classB);
        $bk = $this->counselorFor($mine);
        $type = $this->violation();

        $this->actingAs($bk)->post(route('discipline.store'), [
            'student_id' => $other->id,
            'violation_type_id' => $type->id,
            'occurred_on' => now()->toDateString(),
        ])->assertForbidden();

        $foreign = CounselingRecord::create([
            'student_id' => $other->id, 'academic_year_id' => $this->year->id,
            'session_date' => now()->toDateString(), 'category' => 'pribadi', 'status' => 'terbuka', 'summary' => 'Rahasia',
        ]);

        $this->actingAs($bk)->put(route('counseling.update', $foreign), [
            'student_id' => $other->id, 'session_date' => now()->toDateString(),
            'category' => 'pribadi', 'status' => 'selesai', 'summary' => 'Diubah',
        ])->assertForbidden();

        $this->actingAs($bk)->get(route('counseling.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('bk/counseling')->has('records.data', 0));
    }

    public function test_counseling_summary_is_encrypted_and_access_is_logged(): void
    {
        $student = $this->student('B001', $this->classA);
        $bk = $this->counselorFor($student);

        $this->actingAs($bk)->post(route('counseling.store'), [
            'student_id' => $student->id,
            'session_date' => now()->toDateString(),
            'category' => 'belajar',
            'status' => 'terbuka',
            'summary' => 'Kesulitan matematika',
        ])->assertRedirect()->assertSessionHas('success');

        $raw = DB::table('counseling_records')->value('summary');
        $this->assertNotSame('Kesulitan matematika', $raw);
        $this->assertSame('Kesulitan matematika', CounselingRecord::firstOrFail()->summary);

        $this->actingAs($bk)->get(route('counseling.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('records.data.0.summary', 'Kesulitan matematika'));

        $this->assertTrue(ActivityLog::where('module', 'counseling')->where('action', 'view')->exists());
    }

    public function test_homeroom_and_parent_cannot_open_counseling_and_attempt_is_logged(): void
    {
        foreach (['wali_kelas', 'orang_tua', 'guru'] as $role) {
            $this->actingAs($this->userWithRole($role))->get(route('counseling.index'))->assertForbidden();
        }

        $this->assertSame(3, ActivityLog::where('module', 'counseling')->where('action', 'access_denied')->count());
    }

    public function test_headmaster_sees_all_counseling_but_cannot_write(): void
    {
        $student = $this->student('B001', $this->classA);
        CounselingRecord::create([
            'student_id' => $student->id, 'academic_year_id' => $this->year->id,
            'session_date' => now()->toDateString(), 'category' => 'sosial', 'status' => 'dipantau', 'summary' => 'Catatan',
        ]);

        $head = $this->userWithRole('kepala_sekolah');

        $this->actingAs($head)->get(route('counseling.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('records.data', 1)->where('summary.dipantau', 1));

        $this->actingAs($head)->post(route('counseling.store'), [])->assertForbidden();
    }

    public function test_homeroom_teacher_records_discipline_only_for_own_class(): void
    {
        $user = $this->userWithRole('wali_kelas');
        $teacher = Teacher::create(['name' => 'Wali', 'gender' => 'L', 'user_id' => $user->id]);
        $this->classA->update(['homeroom_teacher_id' => $teacher->id]);

        $own = $this->student('B001', $this->classA);
        $other = $this->student('B002', $this->classB);
        $type = $this->violation();

        $payload = fn (Student $student) => [
            'student_id' => $student->id,
            'violation_type_id' => $type->id,
            'occurred_on' => now()->toDateString(),
        ];

        $this->actingAs($user)->post(route('discipline.store'), $payload($own))->assertSessionHas('success');
        $this->actingAs($user)->post(route('discipline.store'), $payload($other))->assertForbidden();

        $record = DisciplinaryRecord::firstOrFail();
        $this->actingAs($user)->delete(route('discipline.destroy', $record))->assertForbidden();
    }

    public function test_violation_type_in_use_cannot_be_deleted(): void
    {
        $student = $this->student('B001', $this->classA);
        $bk = $this->counselorFor($student);
        $type = $this->violation();
        DisciplinaryRecord::create([
            'student_id' => $student->id, 'academic_year_id' => $this->year->id, 'violation_type_id' => $type->id,
            'points' => 10, 'occurred_on' => now()->toDateString(),
        ]);

        $this->actingAs($bk)->delete(route('violation-types.destroy', $type))->assertSessionHas('error');
        $this->assertModelExists($type);
    }

    public function test_parent_portal_shows_points_but_never_counseling(): void
    {
        $student = $this->student('B001', $this->classA);
        $type = $this->violation(20);
        DisciplinaryRecord::create([
            'student_id' => $student->id, 'academic_year_id' => $this->year->id, 'violation_type_id' => $type->id,
            'points' => 20, 'occurred_on' => now()->toDateString(), 'action_taken' => 'Pembinaan',
        ]);
        CounselingRecord::create([
            'student_id' => $student->id, 'academic_year_id' => $this->year->id,
            'session_date' => now()->toDateString(), 'category' => 'pribadi', 'status' => 'terbuka', 'summary' => 'SANGAT RAHASIA',
        ]);

        $parent = $this->userWithRole('orang_tua');
        $guardian = Guardian::create(['name' => 'Ibu', 'user_id' => $parent->id]);
        $guardian->students()->attach($student->id, ['relation' => 'ibu']);

        $response = $this->actingAs($parent)->get(route('parent.children'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('extra.discipline.points', 20)
                ->where('extra.discipline.records.0.action_taken', 'Pembinaan'));

        $this->assertStringNotContainsString('SANGAT RAHASIA', $response->getContent());
    }
}
