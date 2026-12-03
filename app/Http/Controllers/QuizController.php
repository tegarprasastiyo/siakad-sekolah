<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\Quiz;
use App\Models\QuizAnswer;
use App\Models\QuizQuestion;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Services\QuizRunner;
use App\Support\TeacherScope;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * AK-04 sisi guru: menyusun kuis untuk kelas & mapel yang diajar, memeriksa isian,
 * dan mengirim nilai ke daftar nilai. Pimpinan hanya melihat.
 */
class QuizController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $teacher = $this->scopedTeacher($user);

        $quizzes = Quiz::query()
            ->with(['schoolClass:id,name', 'subject:id,name,code', 'teacher:id,name'])
            ->withCount(['questions', 'attempts as submitted_count' => fn ($query) => $query->whereNotNull('submitted_at')])
            ->when($teacher, fn ($query) => $query->where('teacher_id', $teacher->id))
            ->when(trim((string) $request->query('search', '')) !== '', fn ($query) => $query->where('title', 'like', '%'.trim((string) $request->query('search')).'%'))
            ->latest('opens_at')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (Quiz $quiz) => $this->present($quiz));

        $pairs = $teacher ? collect(TeacherScope::teachingPairs($teacher)) : collect();

        return Inertia::render('quizzes/index', [
            'quizzes' => $quizzes,
            'search' => (string) $request->query('search', ''),
            'classes' => SchoolClass::whereIn('id', $pairs->pluck('class_id'))->orderBy('name')->get(['id', 'name'])
                ->map(fn (SchoolClass $class) => ['value' => (string) $class->id, 'label' => $class->name]),
            'subjects' => Subject::whereIn('id', $pairs->pluck('subject_id'))->orderBy('name')->get(['id', 'name', 'code'])
                ->map(fn (Subject $subject) => ['value' => (string) $subject->id, 'label' => "{$subject->code} — {$subject->name}"]),
            'can_manage' => $teacher !== null && $user->hasPermissionTo('quizzes.manage'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $teacher = $this->managingTeacher($request->user());
        $data = $this->validated($request);
        TeacherScope::assertTeaching($teacher, (int) $data['class_id'], (int) $data['subject_id']);

        $year = AcademicYear::active()->first();
        if ($year === null) {
            throw ValidationException::withMessages(['title' => 'Belum ada tahun ajaran aktif.']);
        }

        $quiz = new Quiz($data);
        $quiz->forceFill(['teacher_id' => $teacher->id, 'academic_year_id' => $year->id, 'created_by' => $request->user()->id])->save();
        ActivityLogger::log('create', "Membuat kuis {$quiz->title}", $quiz, 'quizzes');

        return redirect()->route('quizzes.show', $quiz)->with('success', 'Kuis dibuat. Tambahkan soal lalu terbitkan.');
    }

    public function update(Request $request, Quiz $quiz): RedirectResponse
    {
        $this->assertOwner($request->user(), $quiz);
        $data = $this->validated($request);

        if ($quiz->isLocked()) {
            // Setelah ada yang mengerjakan, kelas, mapel, jam buka, dan durasi tidak boleh berubah.
            $data = collect($data)->only(['title', 'instructions', 'closes_at', 'show_score'])->all();
        } else {
            TeacherScope::assertTeaching($this->managingTeacher($request->user()), (int) $data['class_id'], (int) $data['subject_id']);
        }

        $quiz->update($data);
        ActivityLogger::log('update', "Mengubah kuis {$quiz->title}", $quiz, 'quizzes');

        return back()->with('success', 'Kuis disimpan.');
    }

    public function destroy(Request $request, Quiz $quiz): RedirectResponse
    {
        $this->assertOwner($request->user(), $quiz);
        if ($quiz->isLocked()) {
            throw ValidationException::withMessages(['quiz' => 'Kuis yang sudah dikerjakan siswa tidak bisa dihapus.']);
        }

        $quiz->delete();
        ActivityLogger::log('delete', "Menghapus kuis {$quiz->title}", null, 'quizzes');

        return redirect()->route('quizzes.index')->with('success', 'Kuis dihapus.');
    }

    public function show(Request $request, Quiz $quiz): Response
    {
        $user = $request->user();
        $teacher = $this->scopedTeacher($user);
        abort_if($teacher !== null && $quiz->teacher_id !== $teacher->id, 403);

        QuizRunner::finalizeExpired($quiz);
        $quiz->load(['schoolClass:id,name', 'subject:id,name,code', 'teacher:id,name', 'questions']);

        $attempts = $quiz->attempts()->get()->keyBy('student_id');
        $students = Student::active()->where('class_id', $quiz->class_id)->orderBy('name')->get(['id', 'name', 'nis']);
        $canManage = $teacher !== null && $quiz->teacher_id === $teacher->id && $user->hasPermissionTo('quizzes.manage');

        $pending = QuizAnswer::query()
            ->whereIn('quiz_attempt_id', $attempts->pluck('id'))
            ->whereNull('is_correct')
            ->where('reviewed', false)
            ->whereNotNull('answer')
            ->with(['attempt.student:id,name', 'question:id,prompt,points,position'])
            ->get()
            ->map(fn (QuizAnswer $answer) => [
                'id' => $answer->id,
                'student' => $answer->attempt?->student?->name,
                'question' => $answer->question?->prompt,
                'max_points' => $answer->question?->points,
                'answer' => $answer->answer,
            ]);

        return Inertia::render('quizzes/show', [
            'quiz' => $this->present($quiz->loadCount(['questions', 'attempts as submitted_count' => fn ($query) => $query->whereNotNull('submitted_at')])),
            'questions' => $quiz->questions->map(fn (QuizQuestion $question) => [
                ...$question->only(['id', 'position', 'type', 'prompt', 'options', 'points']),
                'correct_option' => $question->correct_option,
                'accepted_answers' => $question->accepted_answers ?? [],
            ]),
            'results' => $students->map(function (Student $student) use ($attempts) {
                $attempt = $attempts->get($student->id);

                return [
                    'student_id' => $student->id,
                    'name' => $student->name,
                    'nis' => $student->nis,
                    'status' => match (true) {
                        $attempt === null => 'belum',
                        ! $attempt->isSubmitted() => 'mengerjakan',
                        $attempt->needs_review => 'perlu_koreksi',
                        default => 'selesai',
                    },
                    'score' => $attempt?->score !== null ? (float) $attempt->score : null,
                    'earned_points' => $attempt?->earned_points,
                    'max_points' => $attempt?->max_points,
                    'submitted_at' => $attempt?->submitted_at?->toDateTimeString(),
                ];
            }),
            'pending_reviews' => $canManage ? $pending : [],
            'locked' => $attempts->isNotEmpty(),
            'can_manage' => $canManage,
            'grade_types' => collect(['harian' => 'Harian', 'tugas' => 'Tugas', 'uts' => 'UTS', 'uas' => 'UAS', 'praktek' => 'Praktik'])
                ->map(fn (string $label, string $value) => ['value' => $value, 'label' => $label])->values(),
        ]);
    }

    public function storeQuestion(Request $request, Quiz $quiz): RedirectResponse
    {
        $this->assertEditable($request->user(), $quiz);
        $data = $this->validatedQuestion($request);
        $question = new QuizQuestion($data);
        $question->forceFill(['quiz_id' => $quiz->id, 'position' => ((int) $quiz->questions()->max('position')) + 1])->save();

        return back()->with('success', 'Soal ditambahkan.');
    }

    public function updateQuestion(Request $request, QuizQuestion $question): RedirectResponse
    {
        $this->assertEditable($request->user(), $question->quiz);
        $question->update($this->validatedQuestion($request));

        return back()->with('success', 'Soal disimpan.');
    }

    public function destroyQuestion(Request $request, QuizQuestion $question): RedirectResponse
    {
        $this->assertEditable($request->user(), $question->quiz);
        $question->delete();

        return back()->with('success', 'Soal dihapus.');
    }

    public function publish(Request $request, Quiz $quiz): RedirectResponse
    {
        $this->assertOwner($request->user(), $quiz);

        if ($quiz->isPublished()) {
            if ($quiz->isLocked()) {
                throw ValidationException::withMessages(['quiz' => 'Kuis yang sudah dikerjakan tidak bisa ditarik kembali.']);
            }
            $quiz->forceFill(['published_at' => null])->save();

            return back()->with('success', 'Kuis dikembalikan ke draf.');
        }

        if (! $quiz->questions()->exists()) {
            throw ValidationException::withMessages(['quiz' => 'Tambahkan minimal satu soal sebelum menerbitkan.']);
        }
        if ($quiz->closes_at->isPast()) {
            throw ValidationException::withMessages(['quiz' => 'Waktu tutup kuis sudah lewat. Ubah jadwalnya dulu.']);
        }

        $quiz->forceFill(['published_at' => now()])->save();
        ActivityLogger::log('update', "Menerbitkan kuis {$quiz->title}", $quiz, 'quizzes');

        return back()->with('success', 'Kuis diterbitkan. Siswa bisa mengerjakan sesuai jadwal.');
    }

    public function review(Request $request, QuizAnswer $answer): RedirectResponse
    {
        $quiz = $answer->attempt->quiz;
        $this->assertOwner($request->user(), $quiz);
        $data = $request->validate(['points' => ['required', 'integer', 'min:0', 'max:'.$answer->question->points]]);

        QuizRunner::review($answer, (int) $data['points']);

        return back()->with('success', 'Koreksi disimpan.');
    }

    public function pushGrades(Request $request, Quiz $quiz): RedirectResponse
    {
        $this->assertOwner($request->user(), $quiz);
        $data = $request->validate(['type' => ['required', Rule::in(['harian', 'tugas', 'uts', 'uas', 'praktek'])]]);

        $result = QuizRunner::pushGrades($quiz, $data['type'], $request->user());
        ActivityLogger::log('update', "Mengirim nilai kuis {$quiz->title} ({$result['sent']} siswa)", $quiz, 'quizzes');

        $message = "{$result['sent']} nilai dikirim ke daftar nilai.";
        if ($result['skipped'] > 0) {
            $message .= " {$result['skipped']} siswa dilewati karena isiannya belum dikoreksi.";
        }

        return back()->with('success', $message);
    }

    /** @return array<string, mixed> */
    private function validated(Request $request): array
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'class_id' => ['required', 'integer', 'exists:classes,id'],
            'subject_id' => ['required', 'integer', 'exists:subjects,id'],
            'instructions' => ['nullable', 'string', 'max:2000'],
            'opens_at' => ['required', 'date'],
            'closes_at' => ['required', 'date', 'after:opens_at'],
            'duration_minutes' => ['required', 'integer', 'min:1', 'max:600'],
            'show_score' => ['nullable', 'boolean'],
        ]);
        $data['show_score'] = $request->boolean('show_score', true);
        $data['opens_at'] = Carbon::parse($data['opens_at']);
        $data['closes_at'] = Carbon::parse($data['closes_at']);

        return $data;
    }

    /** @return array<string, mixed> */
    private function validatedQuestion(Request $request): array
    {
        $data = $request->validate([
            'type' => ['required', Rule::in(array_keys(QuizQuestion::TYPES))],
            'prompt' => ['required', 'string', 'max:2000'],
            'points' => ['required', 'integer', 'min:1', 'max:100'],
            'options' => ['nullable', 'array', 'max:'.QuizQuestion::MAX_OPTIONS],
            'options.*' => ['nullable', 'string', 'max:500'],
            'correct_option' => ['nullable', 'integer', 'min:0'],
            'accepted_answers' => ['nullable', 'array', 'max:10'],
            'accepted_answers.*' => ['nullable', 'string', 'max:200'],
        ]);

        if ($data['type'] === 'pg') {
            $options = array_values(array_filter(array_map(fn ($item) => trim((string) $item), $data['options'] ?? []), fn ($item) => $item !== ''));
            if (count($options) < 2) {
                throw ValidationException::withMessages(['options' => 'Isi minimal dua pilihan jawaban.']);
            }
            if (! isset($data['correct_option']) || (int) $data['correct_option'] >= count($options)) {
                throw ValidationException::withMessages(['correct_option' => 'Tandai satu pilihan sebagai jawaban benar.']);
            }

            return [...$data, 'options' => $options, 'correct_option' => (int) $data['correct_option'], 'accepted_answers' => null];
        }

        $accepted = array_values(array_filter(array_map(fn ($item) => trim((string) $item), $data['accepted_answers'] ?? []), fn ($item) => $item !== ''));

        return [...$data, 'options' => null, 'correct_option' => null, 'accepted_answers' => $accepted];
    }

    /** Guru hanya melihat kuisnya sendiri; pimpinan (tanpa peran guru) melihat semua. */
    private function scopedTeacher(User $user): ?Teacher
    {
        if (! $user->hasRole('guru')) {
            return null;
        }
        abort_if($user->teacher === null, 403);

        return $user->teacher;
    }

    private function managingTeacher(User $user): Teacher
    {
        abort_unless($user->hasPermissionTo('quizzes.manage') && $user->teacher !== null, 403);

        return $user->teacher;
    }

    private function assertOwner(User $user, Quiz $quiz): void
    {
        abort_unless($this->managingTeacher($user)->id === $quiz->teacher_id, 403);
    }

    private function assertEditable(User $user, Quiz $quiz): void
    {
        $this->assertOwner($user, $quiz);
        if ($quiz->isLocked()) {
            throw ValidationException::withMessages(['prompt' => 'Soal terkunci karena kuis sudah dikerjakan siswa.']);
        }
    }

    /** @return array<string, mixed> */
    private function present(Quiz $quiz): array
    {
        $now = now();

        return [
            'id' => $quiz->id,
            'title' => $quiz->title,
            'instructions' => $quiz->instructions,
            'class_id' => (string) $quiz->class_id,
            'subject_id' => (string) $quiz->subject_id,
            'class_name' => $quiz->schoolClass?->name,
            'subject_name' => $quiz->subject?->name,
            'teacher_name' => $quiz->teacher?->name,
            'opens_at' => $quiz->opens_at->format('Y-m-d\TH:i'),
            'closes_at' => $quiz->closes_at->format('Y-m-d\TH:i'),
            'duration_minutes' => $quiz->duration_minutes,
            'show_score' => $quiz->show_score ? '1' : '0',
            'published' => $quiz->isPublished(),
            'phase' => match (true) {
                ! $quiz->isPublished() => 'draf',
                $now->lt($quiz->opens_at) => 'terjadwal',
                $now->lt($quiz->closes_at) => 'berlangsung',
                default => 'selesai',
            },
            'questions_count' => (int) ($quiz->questions_count ?? 0),
            'submitted_count' => (int) ($quiz->submitted_count ?? 0),
            'grade_type' => $quiz->grade_type,
            'grades_pushed_at' => $quiz->grades_pushed_at?->toDateTimeString(),
        ];
    }
}
