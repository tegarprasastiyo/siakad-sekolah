<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\Grade;
use App\Models\Major;
use App\Models\Quiz;
use App\Models\QuizAnswer;
use App\Models\QuizAttempt;
use App\Models\Role;
use App\Models\Schedule;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\User;
use Carbon\CarbonImmutable;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class QuizTest extends TestCase
{
    use RefreshDatabase;

    private SchoolClass $class;

    private SchoolClass $otherClass;

    private Subject $subject;

    private User $teacherUser;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);
        $this->travelTo(CarbonImmutable::parse('2026-12-03 08:00:00'));

        $year = AcademicYear::create(['name' => '2026/2027', 'semester' => 'ganjil', 'is_active' => true]);
        $major = Major::create(['code' => 'TKJ', 'name' => 'TKJ']);
        $this->class = SchoolClass::create(['name' => 'X TKJ 1', 'major_id' => $major->id, 'academic_year_id' => $year->id]);
        $this->otherClass = SchoolClass::create(['name' => 'X TKJ 2', 'major_id' => $major->id, 'academic_year_id' => $year->id]);
        $this->subject = Subject::create(['code' => 'IPA', 'name' => 'IPA']);

        $this->teacherUser = $this->userWithRole('guru');
        $teacher = Teacher::create(['user_id' => $this->teacherUser->id, 'name' => 'Guru IPA', 'gender' => 'P', 'status' => 'aktif']);
        Schedule::create(['academic_year_id' => $year->id, 'class_id' => $this->class->id, 'subject_id' => $this->subject->id, 'teacher_id' => $teacher->id, 'day' => 'rabu', 'start_time' => '07:30', 'end_time' => '09:00']);
    }

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    private function studentUser(SchoolClass $class, string $nis): User
    {
        $user = $this->userWithRole('murid');
        Student::create(['user_id' => $user->id, 'name' => "Siswa {$nis}", 'nis' => $nis, 'gender' => 'L', 'status' => 'aktif', 'class_id' => $class->id]);

        return $user;
    }

    /** Kuis terbit dengan 1 soal PG (2 poin) dan 1 isian (1 poin). */
    private function publishedQuiz(): Quiz
    {
        $this->actingAs($this->teacherUser)->post('/kuis', [
            'title' => 'Fotosintesis',
            'class_id' => $this->class->id,
            'subject_id' => $this->subject->id,
            'opens_at' => '2026-12-03T07:00',
            'closes_at' => '2026-12-03T12:00',
            'duration_minutes' => 20,
            'show_score' => '1',
        ])->assertSessionHasNoErrors();

        $quiz = Quiz::sole();
        $this->actingAs($this->teacherUser)->post("/kuis/{$quiz->id}/soal", [
            'type' => 'pg', 'prompt' => 'Organel fotosintesis?', 'points' => 2,
            'options' => ['Mitokondria', 'Kloroplas', '', ''], 'correct_option' => 1,
        ])->assertSessionHasNoErrors();
        $this->actingAs($this->teacherUser)->post("/kuis/{$quiz->id}/soal", [
            'type' => 'isian', 'prompt' => 'Gas yang dilepas?', 'points' => 1,
            'accepted_answers' => ['oksigen', 'O2'],
        ])->assertSessionHasNoErrors();
        $this->actingAs($this->teacherUser)->post("/kuis/{$quiz->id}/terbit")->assertSessionHasNoErrors();

        return $quiz->refresh();
    }

    public function test_teacher_can_only_create_quiz_for_taught_class_and_publish_needs_questions(): void
    {
        $this->actingAs($this->teacherUser)->post('/kuis', [
            'title' => 'Salah kelas', 'class_id' => $this->otherClass->id, 'subject_id' => $this->subject->id,
            'opens_at' => '2026-12-03T07:00', 'closes_at' => '2026-12-03T12:00', 'duration_minutes' => 20,
        ])->assertForbidden();

        $this->actingAs($this->teacherUser)->post('/kuis', [
            'title' => 'Kosong', 'class_id' => $this->class->id, 'subject_id' => $this->subject->id,
            'opens_at' => '2026-12-03T07:00', 'closes_at' => '2026-12-03T12:00', 'duration_minutes' => 20,
        ]);
        $quiz = Quiz::sole();

        $this->actingAs($this->teacherUser)->post("/kuis/{$quiz->id}/terbit")->assertSessionHasErrors('quiz');
        $this->actingAs($this->teacherUser)->post("/kuis/{$quiz->id}/soal", [
            'type' => 'pg', 'prompt' => 'Satu pilihan saja', 'points' => 1, 'options' => ['A'], 'correct_option' => 0,
        ])->assertSessionHasErrors('options');

        // Guru lain tidak bisa mengubah kuis ini.
        $other = $this->userWithRole('guru');
        Teacher::create(['user_id' => $other->id, 'name' => 'Guru Lain', 'gender' => 'L', 'status' => 'aktif']);
        $this->actingAs($other)->post("/kuis/{$quiz->id}/terbit")->assertForbidden();
        $this->actingAs($other)->get("/kuis/{$quiz->id}")->assertForbidden();
    }

    public function test_student_flow_hides_keys_grades_and_pushes_to_grade_book(): void
    {
        $quiz = $this->publishedQuiz();
        [$pg, $isian] = $quiz->questions()->get()->all();
        $student = $this->studentUser($this->class, '9101');
        $outsider = $this->studentUser($this->otherClass, '9102');

        $this->actingAs($outsider)->post("/belajar/kuis/{$quiz->id}/mulai")->assertNotFound();

        $this->actingAs($student)->post("/belajar/kuis/{$quiz->id}/mulai")->assertRedirect("/belajar/kuis/{$quiz->id}");
        $this->actingAs($student)->post("/belajar/kuis/{$quiz->id}/mulai");
        $this->assertSame(1, QuizAttempt::count());

        $this->actingAs($student)
            ->get("/belajar/kuis/{$quiz->id}")
            ->assertInertia(fn (Assert $page) => $page
                ->component('learn/kuis-kerjakan')
                ->has('questions', 2)
                ->missing('questions.0.correct_option')
                ->missing('questions.1.accepted_answers'));

        // Soal terkunci setelah ada yang mulai.
        $this->actingAs($this->teacherUser)->delete("/kuis/soal/{$pg->id}")->assertSessionHasErrors('prompt');

        $this->actingAs($student)
            ->put("/belajar/kuis/{$quiz->id}/jawaban", ['answers' => [$pg->id => '1', $isian->id => '  Oksigen ']])
            ->assertSessionHasNoErrors();

        $this->actingAs($student)->post("/belajar/kuis/{$quiz->id}/kumpul")->assertSessionHasNoErrors();
        $attempt = QuizAttempt::sole();
        $this->assertSame('100.00', $attempt->score);
        $this->assertFalse($attempt->needs_review);

        // Sudah dikumpulkan: jawaban baru ditolak.
        $this->actingAs($student)
            ->put("/belajar/kuis/{$quiz->id}/jawaban", ['answers' => [$pg->id => '0']])
            ->assertSessionHasErrors('answers');

        $this->actingAs($this->teacherUser)->post("/kuis/{$quiz->id}/kirim-nilai", ['type' => 'harian'])->assertSessionHasNoErrors();
        $grade = Grade::sole();
        $this->assertSame('Kuis: Fotosintesis', $grade->label);
        $this->assertSame('harian', $grade->type);
        $this->assertEquals(100, (float) $grade->score);
    }

    public function test_unmatched_short_answer_waits_for_review_and_expired_attempt_is_closed(): void
    {
        $quiz = $this->publishedQuiz();
        [$pg, $isian] = $quiz->questions()->get()->all();
        $late = $this->studentUser($this->class, '9201');
        $reviewee = $this->studentUser($this->class, '9202');

        $this->actingAs($reviewee)->post("/belajar/kuis/{$quiz->id}/mulai");
        $this->actingAs($reviewee)->post("/belajar/kuis/{$quiz->id}/kumpul", ['answers' => [$pg->id => '0', $isian->id => 'zat asam']]);
        $attempt = QuizAttempt::whereHas('student', fn ($q) => $q->where('nis', '9202'))->sole();
        $this->assertTrue($attempt->needs_review);

        $this->actingAs($reviewee)->get("/belajar/kuis/{$quiz->id}")
            ->assertInertia(fn (Assert $page) => $page->where('attempt.score', null)->where('attempt.needs_review', true));

        $answer = QuizAnswer::where('quiz_attempt_id', $attempt->id)->where('quiz_question_id', $isian->id)->sole();
        $this->actingAs($this->teacherUser)->put("/kuis/jawaban/{$answer->id}", ['points' => 5])->assertSessionHasErrors('points');
        $this->actingAs($this->teacherUser)->put("/kuis/jawaban/{$answer->id}", ['points' => 1])->assertSessionHasNoErrors();
        $attempt->refresh();
        $this->assertFalse($attempt->needs_review);
        $this->assertSame(1, $attempt->earned_points);

        // Siswa mulai lalu meninggalkan kuis; batas waktunya lewat.
        $this->actingAs($late)->post("/belajar/kuis/{$quiz->id}/mulai");
        $this->actingAs($late)->put("/belajar/kuis/{$quiz->id}/jawaban", ['answers' => [$pg->id => '1']]);
        $this->travel(25)->minutes();

        $this->actingAs($late)->put("/belajar/kuis/{$quiz->id}/jawaban", ['answers' => [$isian->id => 'oksigen']])
            ->assertSessionHasErrors('answers');

        $this->actingAs($this->teacherUser)->get("/kuis/{$quiz->id}")
            ->assertInertia(fn (Assert $page) => $page
                ->where('results', fn ($rows) => collect($rows)->firstWhere('nis', '9201')['status'] === 'selesai'
                    && (float) collect($rows)->firstWhere('nis', '9201')['score'] === round(2 / 3 * 100, 2)));
    }
}
