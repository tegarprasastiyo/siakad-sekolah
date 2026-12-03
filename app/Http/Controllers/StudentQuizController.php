<?php

namespace App\Http\Controllers;

use App\Models\Quiz;
use App\Models\QuizAttempt;
use App\Models\QuizQuestion;
use App\Models\Student;
use App\Services\QuizRunner;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * AK-04 sisi murid: daftar kuis kelasnya, mengerjakan dengan batas waktu dari server,
 * simpan otomatis, dan melihat skor bila guru mengizinkan. Kunci jawaban tidak pernah dikirim.
 */
class StudentQuizController extends Controller
{
    public function index(Request $request): Response
    {
        $student = $this->student($request);

        $quizzes = Quiz::query()
            ->where('class_id', $student->class_id)
            ->whereNotNull('published_at')
            ->with(['subject:id,name', 'teacher:id,name'])
            ->withCount('questions')
            ->orderByDesc('opens_at')
            ->limit(50)
            ->get();

        $attempts = QuizAttempt::where('student_id', $student->id)
            ->whereIn('quiz_id', $quizzes->pluck('id'))
            ->get()
            ->keyBy('quiz_id');

        $now = now();

        return Inertia::render('learn/kuis', [
            'server_now' => $now->toIso8601String(),
            'quizzes' => $quizzes->map(function (Quiz $quiz) use ($attempts, $now) {
                $attempt = $attempts->get($quiz->id);
                if ($attempt && ! $attempt->isSubmitted() && ! $attempt->acceptsAnswers()) {
                    $attempt = QuizRunner::finalize($attempt);
                }

                return [
                    'id' => $quiz->id,
                    'title' => $quiz->title,
                    'subject' => $quiz->subject?->name,
                    'teacher' => $quiz->teacher?->name,
                    'opens_at' => $quiz->opens_at->toIso8601String(),
                    'closes_at' => $quiz->closes_at->toIso8601String(),
                    'duration_minutes' => $quiz->duration_minutes,
                    'questions_count' => $quiz->questions_count,
                    'state' => match (true) {
                        $attempt?->isSubmitted() => 'selesai',
                        $attempt !== null => 'mengerjakan',
                        $now->lt($quiz->opens_at) => 'belum_dibuka',
                        $now->lt($quiz->closes_at) => 'tersedia',
                        default => 'terlewat',
                    },
                    'score' => $attempt?->isSubmitted() && $quiz->show_score && ! $attempt->needs_review ? (float) $attempt->score : null,
                    'needs_review' => (bool) $attempt?->needs_review,
                ];
            }),
        ]);
    }

    public function start(Request $request, Quiz $quiz): RedirectResponse
    {
        $student = $this->student($request);
        $this->assertVisible($student, $quiz);

        QuizRunner::start($quiz, $student);

        return redirect()->route('learn.quizzes.take', $quiz);
    }

    public function take(Request $request, Quiz $quiz): Response|RedirectResponse
    {
        $student = $this->student($request);
        $this->assertVisible($student, $quiz);

        $attempt = QuizAttempt::where('quiz_id', $quiz->id)->where('student_id', $student->id)->first();
        if ($attempt === null) {
            return redirect()->route('learn.quizzes.index');
        }
        if (! $attempt->isSubmitted() && ! $attempt->acceptsAnswers()) {
            $attempt = QuizRunner::finalize($attempt);
        }

        $quiz->load(['subject:id,name', 'questions']);
        $answers = $attempt->answers()->pluck('answer', 'quiz_question_id');

        return Inertia::render('learn/kuis-kerjakan', [
            'quiz' => [
                'id' => $quiz->id,
                'title' => $quiz->title,
                'subject' => $quiz->subject?->name,
                'instructions' => $quiz->instructions,
            ],
            'attempt' => [
                'deadline_at' => $attempt->deadline_at->toIso8601String(),
                'server_now' => now()->toIso8601String(),
                'submitted' => $attempt->isSubmitted(),
                'score' => $attempt->isSubmitted() && $quiz->show_score && ! $attempt->needs_review ? (float) $attempt->score : null,
                'needs_review' => $attempt->needs_review,
                'show_score' => $quiz->show_score,
            ],
            // Hanya bentuk soal; kunci jawaban disembunyikan oleh model.
            'questions' => $attempt->isSubmitted() ? [] : $quiz->questions->map(fn (QuizQuestion $question) => [
                'id' => $question->id,
                'type' => $question->type,
                'prompt' => $question->prompt,
                'options' => $question->type === 'pg' ? $question->options : null,
                'points' => $question->points,
            ]),
            'answers' => $attempt->isSubmitted() ? (object) [] : $answers,
        ]);
    }

    public function save(Request $request, Quiz $quiz)
    {
        $attempt = $this->attempt($request, $quiz);
        $data = $request->validate(['answers' => ['present', 'array', 'max:200']]);

        QuizRunner::saveAnswers($attempt, $data['answers']);

        return back(303);
    }

    public function submit(Request $request, Quiz $quiz): RedirectResponse
    {
        $attempt = $this->attempt($request, $quiz);
        $data = $request->validate(['answers' => ['nullable', 'array', 'max:200']]);

        QuizRunner::submit($attempt, $data['answers'] ?? []);

        return redirect()->route('learn.quizzes.take', $quiz)->with('success', 'Jawaban dikumpulkan.');
    }

    private function student(Request $request): Student
    {
        $student = $request->user()?->student;
        abort_if($student === null || $student->class_id === null, 403);

        return $student;
    }

    private function assertVisible(Student $student, Quiz $quiz): void
    {
        abort_unless($quiz->isPublished() && $quiz->class_id === $student->class_id, 404);
    }

    private function attempt(Request $request, Quiz $quiz): QuizAttempt
    {
        $student = $this->student($request);
        $this->assertVisible($student, $quiz);

        return QuizAttempt::where('quiz_id', $quiz->id)->where('student_id', $student->id)->firstOrFail();
    }
}
