<?php

namespace App\Services;

use App\Models\Grade;
use App\Models\Quiz;
use App\Models\QuizAnswer;
use App\Models\QuizAttempt;
use App\Models\QuizQuestion;
use App\Models\Student;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * AK-04: satu-satunya jalur yang mengubah percobaan kuis. Waktu selalu ditentukan
 * server; jawaban setelah batas waktu (plus toleransi) diabaikan.
 */
class QuizRunner
{
    public static function start(Quiz $quiz, Student $student): QuizAttempt
    {
        return DB::transaction(function () use ($quiz, $student) {
            $existing = QuizAttempt::where('quiz_id', $quiz->id)->where('student_id', $student->id)->lockForUpdate()->first();
            if ($existing !== null) {
                return $existing;
            }

            if (! $quiz->isOpen()) {
                throw ValidationException::withMessages(['quiz' => 'Kuis belum dibuka atau sudah ditutup.']);
            }

            $now = now();
            $deadline = $now->copy()->addMinutes($quiz->duration_minutes);

            $attempt = new QuizAttempt;
            $attempt->forceFill([
                'quiz_id' => $quiz->id,
                'student_id' => $student->id,
                'started_at' => $now,
                'deadline_at' => $deadline->lt($quiz->closes_at) ? $deadline : $quiz->closes_at,
            ])->save();

            return $attempt;
        });
    }

    /**
     * @param  array<int|string, mixed>  $answers  question_id => jawaban (indeks pilihan untuk PG)
     */
    public static function saveAnswers(QuizAttempt $attempt, array $answers): void
    {
        DB::transaction(function () use ($attempt, $answers) {
            $locked = QuizAttempt::whereKey($attempt->id)->lockForUpdate()->firstOrFail();
            if (! $locked->acceptsAnswers()) {
                throw ValidationException::withMessages(['answers' => 'Waktu mengerjakan sudah habis.']);
            }

            $questions = QuizQuestion::where('quiz_id', $locked->quiz_id)->get()->keyBy('id');

            foreach ($answers as $questionId => $value) {
                $question = $questions->get((int) $questionId);
                if ($question === null) {
                    continue;
                }

                $answer = self::cleanAnswer($question, $value);

                $row = QuizAnswer::where('quiz_attempt_id', $locked->id)->where('quiz_question_id', $question->id)->first() ?? new QuizAnswer;
                $row->forceFill(['quiz_attempt_id' => $locked->id, 'quiz_question_id' => $question->id, 'answer' => $answer])->save();
            }
        });
    }

    public static function submit(QuizAttempt $attempt, array $answers = []): QuizAttempt
    {
        if ($answers !== [] && $attempt->acceptsAnswers()) {
            self::saveAnswers($attempt, $answers);
        }

        return self::finalize($attempt);
    }

    public static function finalize(QuizAttempt $attempt): QuizAttempt
    {
        return DB::transaction(function () use ($attempt) {
            $locked = QuizAttempt::whereKey($attempt->id)->lockForUpdate()->firstOrFail();
            if ($locked->isSubmitted()) {
                return $locked;
            }

            $now = now();
            $locked->forceFill(['submitted_at' => $now->lt($locked->deadline_at) ? $now : $locked->deadline_at])->save();
            self::grade($locked);

            return $locked->refresh();
        });
    }

    /** Percobaan yang ditinggal tanpa dikumpulkan ditutup saat batas waktunya lewat. */
    public static function finalizeExpired(Quiz $quiz): void
    {
        QuizAttempt::where('quiz_id', $quiz->id)
            ->whereNull('submitted_at')
            ->where('deadline_at', '<', now()->subSeconds(QuizAttempt::GRACE_SECONDS))
            ->get()
            ->each(fn (QuizAttempt $attempt) => self::finalize($attempt));
    }

    public static function grade(QuizAttempt $attempt): void
    {
        $questions = QuizQuestion::where('quiz_id', $attempt->quiz_id)->get();
        $answers = QuizAnswer::where('quiz_attempt_id', $attempt->id)->get()->keyBy('quiz_question_id');

        foreach ($questions as $question) {
            $row = $answers->get($question->id);
            if ($row === null || $row->reviewed) {
                continue;
            }

            [$correct, $points] = self::autoScore($question, $row->answer);
            $row->forceFill(['is_correct' => $correct, 'points_awarded' => $points])->save();
        }

        self::refreshTotals($attempt);
    }

    /** Guru menilai ulang satu jawaban isian. */
    public static function review(QuizAnswer $answer, int $points): void
    {
        DB::transaction(function () use ($answer, $points) {
            $question = $answer->question;
            $points = max(0, min($points, $question->points));

            $answer->forceFill([
                'points_awarded' => $points,
                'is_correct' => $points === $question->points,
                'reviewed' => true,
            ])->save();

            self::refreshTotals(QuizAttempt::whereKey($answer->quiz_attempt_id)->lockForUpdate()->firstOrFail());
        });
    }

    /**
     * Mengirim nilai kuis ke daftar nilai mapel. Percobaan yang masih menunggu
     * koreksi isian dilewati.
     *
     * @return array{sent: int, skipped: int}
     */
    public static function pushGrades(Quiz $quiz, string $type, User $user): array
    {
        return DB::transaction(function () use ($quiz, $type, $user) {
            self::finalizeExpired($quiz);

            $label = mb_substr('Kuis: '.$quiz->title, 0, 150);
            $sent = 0;
            $skipped = 0;

            $quiz->attempts()->with('student:id,class_id')->whereNotNull('submitted_at')->get()
                ->each(function (QuizAttempt $attempt) use ($quiz, $type, $label, $user, &$sent, &$skipped) {
                    if ($attempt->needs_review || $attempt->score === null) {
                        $skipped++;

                        return;
                    }

                    Grade::updateOrCreate(
                        [
                            'student_id' => $attempt->student_id,
                            'subject_id' => $quiz->subject_id,
                            'academic_year_id' => $quiz->academic_year_id,
                            'type' => $type,
                            'label' => $label,
                        ],
                        [
                            'class_id' => $attempt->student?->class_id ?? $quiz->class_id,
                            'score' => $attempt->score,
                            'recorded_by' => $user->id,
                        ],
                    );
                    $sent++;
                });

            $quiz->forceFill(['grade_type' => $type, 'grades_pushed_at' => now()])->save();

            return ['sent' => $sent, 'skipped' => $skipped];
        });
    }

    /** @return array{0: bool|null, 1: int|null} */
    private static function autoScore(QuizQuestion $question, ?string $answer): array
    {
        if ($answer === null || $answer === '') {
            return [false, 0];
        }

        if ($question->type === 'pg') {
            $correct = $question->correct_option !== null && $answer === (string) $question->correct_option;

            return [$correct, $correct ? $question->points : 0];
        }

        $accepted = collect($question->accepted_answers ?? [])->map(fn ($item) => QuizQuestion::normalize((string) $item));
        if ($accepted->contains(QuizQuestion::normalize($answer))) {
            return [true, $question->points];
        }

        // Tidak cocok dengan kunci: menunggu koreksi guru.
        return [null, 0];
    }

    private static function refreshTotals(QuizAttempt $attempt): void
    {
        $max = (int) QuizQuestion::where('quiz_id', $attempt->quiz_id)->sum('points');
        $answers = QuizAnswer::where('quiz_attempt_id', $attempt->id)->get();
        $earned = (int) $answers->sum('points_awarded');
        $pending = $answers->contains(fn (QuizAnswer $answer) => $answer->is_correct === null && ! $answer->reviewed && $answer->answer !== null && $answer->answer !== '');

        $attempt->forceFill([
            'earned_points' => $earned,
            'max_points' => $max,
            'score' => $max > 0 ? round($earned / $max * 100, 2) : 0,
            'needs_review' => $pending,
        ])->save();
    }

    private static function cleanAnswer(QuizQuestion $question, mixed $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        if ($question->type === 'pg') {
            $index = filter_var($value, FILTER_VALIDATE_INT);
            $count = count($question->options ?? []);

            return $index !== false && $index >= 0 && $index < $count ? (string) $index : null;
        }

        return mb_substr(trim((string) $value), 0, 500) ?: null;
    }
}
