<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\Assignment;
use App\Models\Attendance;
use App\Models\Grade;
use App\Models\Major;
use App\Models\Material;
use App\Models\Permission;
use App\Models\Role;
use App\Models\Schedule;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Submission;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class LearningTest extends TestCase
{
    use RefreshDatabase;

    private const DAY_KEYS = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];

    private function roleWith(string $name, array $permissions): Role
    {
        $role = Role::firstOrCreate(['name' => $name], ['label' => ucfirst($name)]);

        foreach ($permissions as $permission) {
            $model = Permission::firstOrCreate(
                ['name' => $permission],
                ['module' => explode('.', $permission)[0], 'label' => $permission],
            );
            $role->permissions()->syncWithoutDetaching($model->id);
        }

        return $role;
    }

    private function studentUser(): User
    {
        $role = $this->roleWith('murid', [
            'materials.view', 'assignments.view', 'submissions.create', 'submissions.update',
        ]);
        $user = User::factory()->create();
        $user->roles()->attach($role->id);

        return $user;
    }

    private function teacherUser(): User
    {
        $role = $this->roleWith('guru', [
            'materials.view', 'assignments.view', 'submissions.view', 'submissions.update',
        ]);
        $user = User::factory()->create();
        $user->roles()->attach($role->id);

        return $user;
    }

    private function subject(): Subject
    {
        return Subject::create(['code' => 'MTK', 'name' => 'Matematika']);
    }

    private function schoolClass(): SchoolClass
    {
        $year = AcademicYear::firstOrCreate(
            ['name' => '2025/2026'],
            ['semester' => 'ganjil', 'is_active' => true],
        );
        $major = Major::firstOrCreate(
            ['code' => 'TKJ'],
            ['name' => 'Teknik Komputer dan Jaringan'],
        );

        return SchoolClass::create([
            'name' => 'X TKJ 1',
            'major_id' => $major->id,
            'academic_year_id' => $year->id,
        ]);
    }

    private function student(SchoolClass $class): Student
    {
        return Student::create([
            'class_id' => $class->id,
            'nis' => '1001',
            'name' => 'Ani Siswa',
            'gender' => 'P',
            'status' => 'aktif',
        ]);
    }

    public function test_guests_are_redirected_from_the_learning_area(): void
    {
        $this->get(route('learn.index'))->assertRedirect(route('login'));
    }

    public function test_user_without_permission_cannot_access_the_learning_area(): void
    {
        $this->actingAs(User::factory()->create())
            ->get(route('learn.index'))
            ->assertForbidden();
    }

    public function test_student_sees_a_personal_learning_dashboard(): void
    {
        $class = $this->schoolClass();
        $subject = $this->subject();
        $student = $this->student($class);
        $user = $this->studentUser();
        $student->update(['user_id' => $user->id]);

        $dayKey = self::DAY_KEYS[now()->dayOfWeek];
        $expectedSchedules = 0;

        if ($dayKey !== 'minggu') {
            Schedule::create([
                'academic_year_id' => $class->academic_year_id,
                'class_id' => $class->id,
                'subject_id' => $subject->id,
                'day' => $dayKey,
                'start_time' => '07:00',
                'end_time' => '08:30',
            ]);
            $expectedSchedules = 1;
        }

        Assignment::create([
            'class_id' => $class->id,
            'subject_id' => $subject->id,
            'title' => 'Tugas 1',
            'max_score' => 100,
        ]);
        $graded = Assignment::create([
            'class_id' => $class->id,
            'subject_id' => $subject->id,
            'title' => 'Tugas 2',
            'max_score' => 100,
        ]);

        Submission::create([
            'assignment_id' => $graded->id,
            'student_id' => $student->id,
            'content' => 'Jawaban',
            'submitted_at' => now(),
        ]);

        Grade::create([
            'student_id' => $student->id,
            'class_id' => $class->id,
            'subject_id' => $subject->id,
            'academic_year_id' => $class->academic_year_id,
            'type' => 'tugas',
            'label' => 'Tugas 1',
            'score' => 80,
        ]);

        Attendance::create([
            'student_id' => $student->id,
            'class_id' => $class->id,
            'date' => now()->toDateString(),
            'status' => 'hadir',
        ]);

        Material::create([
            'class_id' => $class->id,
            'subject_id' => $subject->id,
            'title' => 'Bab 1',
        ]);

        $this->actingAs($user)
            ->get(route('learn.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('learn/index')
                ->where('role', 'student')
                ->where('student.summary.pending_assignments', 1)
                ->where('student.summary.average_grade', fn ($value) => (float) $value === 80.0)
                ->where('student.summary.attendance.hadir', 1)
                ->has('schedules', $expectedSchedules)
                ->has('assignments', 2)
                ->has('materials', 1));
    }

    public function test_teacher_sees_a_teaching_dashboard(): void
    {
        $class = $this->schoolClass();
        $subject = $this->subject();
        $user = $this->teacherUser();
        $teacher = Teacher::create(['user_id' => $user->id, 'name' => 'Budi Guru', 'gender' => 'L']);
        $student = $this->student($class);

        Schedule::create([
            'academic_year_id' => $class->academic_year_id,
            'class_id' => $class->id,
            'subject_id' => $subject->id,
            'teacher_id' => $teacher->id,
            'day' => 'senin',
            'start_time' => '07:00',
            'end_time' => '08:30',
        ]);

        $assignment = Assignment::create([
            'teacher_id' => $teacher->id,
            'class_id' => $class->id,
            'subject_id' => $subject->id,
            'title' => 'Tugas Guru',
            'max_score' => 100,
        ]);

        Submission::create([
            'assignment_id' => $assignment->id,
            'student_id' => $student->id,
            'content' => 'Jawaban siswa',
            'submitted_at' => now(),
        ]);

        $this->actingAs($user)
            ->get(route('learn.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('learn/index')
                ->where('role', 'teacher')
                ->where('teacher.classes', 1)
                ->where('teacher.assignments', 1)
                ->where('teacher.ungraded', 1)
                ->has('submissions', 1));
    }

    public function test_student_task_list_includes_their_own_submission(): void
    {
        $class = $this->schoolClass();
        $subject = $this->subject();
        $student = $this->student($class);
        $user = $this->studentUser();
        $student->update(['user_id' => $user->id]);

        $assignment = Assignment::create([
            'class_id' => $class->id,
            'subject_id' => $subject->id,
            'title' => 'Tugas Kelas',
            'max_score' => 100,
        ]);

        Submission::create([
            'assignment_id' => $assignment->id,
            'student_id' => $student->id,
            'content' => 'Jawaban saya',
            'submitted_at' => now(),
        ]);

        $this->actingAs($user)
            ->get(route('learn.tasks'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('learn/tugas')
                ->where('mode', 'student')
                ->has('assignments.data', 1)
                ->where('assignments.data.0.my_submission.content', 'Jawaban saya'));
    }

    public function test_teacher_task_list_shows_submission_counts(): void
    {
        $class = $this->schoolClass();
        $subject = $this->subject();
        $user = $this->teacherUser();
        $teacher = Teacher::create(['user_id' => $user->id, 'name' => 'Budi Guru', 'gender' => 'L']);
        $student = $this->student($class);
        // TeacherScope hanya menampilkan tugas pada pasangan kelas–mapel yang benar-benar diajar.
        Schedule::create([
            'academic_year_id' => $class->academic_year_id,
            'class_id' => $class->id,
            'subject_id' => $subject->id,
            'teacher_id' => $teacher->id,
            'day' => 'senin',
            'start_time' => '07:30',
            'end_time' => '09:00',
        ]);

        $assignment = Assignment::create([
            'teacher_id' => $teacher->id,
            'class_id' => $class->id,
            'subject_id' => $subject->id,
            'title' => 'Tugas Guru',
            'max_score' => 100,
        ]);

        Submission::create([
            'assignment_id' => $assignment->id,
            'student_id' => $student->id,
            'content' => 'Jawaban',
            'submitted_at' => now(),
        ]);

        $this->actingAs($user)
            ->get(route('learn.tasks'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('learn/tugas')
                ->where('mode', 'teacher')
                ->has('assignments.data', 1)
                ->where('assignments.data.0.submissions_count', 1));
    }

    public function test_student_materials_are_filtered_by_their_class(): void
    {
        $class = $this->schoolClass();
        $otherClass = $this->schoolClass();
        $subject = $this->subject();
        $student = $this->student($class);
        $user = $this->studentUser();
        $student->update(['user_id' => $user->id]);

        Material::create([
            'class_id' => $class->id,
            'subject_id' => $subject->id,
            'title' => 'Materi Kelas Saya',
        ]);
        Material::create([
            'class_id' => $otherClass->id,
            'subject_id' => $subject->id,
            'title' => 'Materi Kelas Lain',
        ]);

        $this->actingAs($user)
            ->get(route('learn.materials'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('learn/materi')
                ->where('mode', 'student')
                ->has('materials.data', 1)
                ->where('materials.data.0.title', 'Materi Kelas Saya'));
    }
}
