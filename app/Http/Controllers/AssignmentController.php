<?php

namespace App\Http\Controllers;

use App\Models\Assignment;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Teacher;
use App\Support\HomeroomScope;
use App\Support\TeacherScope;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AssignmentController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $isGuru = $user?->hasRole('guru') ?? false;
        $isWaliKelas = $user?->hasRole('wali_kelas') ?? false;
        $isClassScoped = $isGuru || $isWaliKelas;
        $teacher = $isClassScoped ? $user?->teacher : null;
        abort_if($isClassScoped && $teacher === null, 403);
        $classIds = $teacher === null
            ? []
            : ($isGuru ? TeacherScope::classIds($teacher) : HomeroomScope::classIds($teacher));

        $query = Assignment::query()
            ->with(['subject', 'schoolClass.major', 'teacher'])
            ->withCount('submissions')
            ->latest();

        if ($student = $user?->student) {
            $query->where('class_id', $student->class_id)
                ->with(['submissions' => fn ($q) => $q->where('student_id', $student->id)]);
        } else {
            if ($isGuru) {
                $query->where('teacher_id', $teacher->id);
                TeacherScope::constrainToTeachingPairs($query, $teacher);
            } elseif ($isWaliKelas) {
                $query->whereIn('class_id', $classIds);
            }

            if ($classId = $request->query('class_id')) {
                if ($isGuru) {
                    TeacherScope::assertClass($teacher, (int) $classId);
                } elseif ($isWaliKelas) {
                    HomeroomScope::assertClass($teacher, (int) $classId);
                }
                $query->where('class_id', $classId);
            }
        }

        if ($subjectId = $request->query('subject_id')) {
            if ($isGuru) {
                $classId = $request->query('class_id');
                abort_unless($classId
                    ? TeacherScope::teachesSubject($teacher, (int) $classId, (int) $subjectId)
                    : in_array((int) $subjectId, array_map('intval', TeacherScope::subjectIds($teacher)), true), 403);
            }
            $query->where('subject_id', $subjectId);
        }

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where('title', 'like', "%{$search}%");
        }

        $paginator = $query->paginate(15)->withQueryString();

        if ($student = $user?->student) {
            $paginator->getCollection()->transform(function (Assignment $assignment) {
                $data = $assignment->toArray();
                $data['my_submission'] = $assignment->submissions->first()
                    ? $assignment->submissions->first()->only(['id', 'score', 'submitted_at', 'content'])
                    : null;

                return $data;
            });
        }

        return Inertia::render('master/assignments', [
            'assignments' => $paginator,
            'filters' => ['search' => $search, 'subject_id' => (string) ($subjectId ?? '')],
            'subjects' => Subject::query()
                ->when($isGuru, fn ($query) => $query->whereIn('id', TeacherScope::subjectIds($teacher, $request->query('class_id') ? (int) $request->query('class_id') : null)))
                ->when($isWaliKelas && ! $isGuru, fn ($query) => $query->whereIn(
                    'id',
                    Assignment::query()->whereIn('class_id', $classIds)->select('subject_id'),
                ))
                ->orderBy('name')->get(['id', 'code', 'name'])
                ->map(fn (Subject $subject) => [
                    'id' => $subject->id,
                    'label' => "{$subject->code} — {$subject->name}",
                ]),
            'classes' => SchoolClass::query()
                ->when($isClassScoped, fn ($query) => $query->whereIn('id', $classIds))
                ->with('major')->get()
                ->map(fn (SchoolClass $class) => [
                    'id' => $class->id,
                    'label' => "{$class->name} — {$class->major?->name}",
                ]),
            'teachers' => Teacher::query()
                ->when($isGuru, fn ($query) => $query->whereKey($teacher->id))
                ->when($isWaliKelas && ! $isGuru, fn ($query) => $query->whereIn(
                    'id',
                    Assignment::query()->whereIn('class_id', $classIds)->select('teacher_id'),
                ))
                ->when(! $isClassScoped, fn ($query) => $query->where('status', 'aktif'))
                ->orderBy('name')->get(['id', 'name'])
                ->map(fn (Teacher $teacher) => [
                    'id' => $teacher->id,
                    'label' => $teacher->name,
                ]),
            'isStudent' => $user?->student !== null,
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $user = $request->user();
        if ($user?->hasRole('guru')) {
            $teacher = $user->teacher;
            abort_if($teacher === null, 403);
            TeacherScope::assertTeaching($teacher, (int) $data['class_id'], (int) $data['subject_id']);
            $data['teacher_id'] = $teacher->id;
        } elseif ($user?->hasRole('wali_kelas')) {
            abort_if($user->teacher === null, 403);
            HomeroomScope::assertClass($user->teacher, (int) $data['class_id']);
            $data['teacher_id'] = $user->teacher->id;
        } else {
            $data['teacher_id'] = $data['teacher_id'] ?? $user?->teacher?->id;
        }

        $assignment = Assignment::create($data);

        ActivityLogger::log('create', "Menambahkan tugas {$assignment->title}", $assignment, 'assignments');

        return redirect()->back()->with('success', 'Tugas berhasil ditambahkan.');
    }

    public function update(Request $request, Assignment $assignment)
    {
        $user = $request->user();
        $data = $this->validated($request);
        if ($user?->hasRole('guru')) {
            $teacher = $user->teacher;
            abort_if($teacher === null || $assignment->teacher_id !== $teacher->id, 403);
            TeacherScope::assertTeaching($teacher, (int) $data['class_id'], (int) $data['subject_id']);
            $data['teacher_id'] = $teacher->id;
        } elseif ($user?->hasRole('wali_kelas')) {
            abort_if($user->teacher === null, 403);
            HomeroomScope::assertClass($user->teacher, (int) $assignment->class_id);
            HomeroomScope::assertClass($user->teacher, (int) $data['class_id']);
        }
        $assignment->update($data);

        ActivityLogger::log('update', "Memperbarui tugas {$assignment->title}", $assignment, 'assignments');

        return redirect()->back()->with('success', 'Tugas berhasil diperbarui.');
    }

    public function destroy(Request $request, Assignment $assignment)
    {
        $user = $request->user();
        if ($user?->hasRole('guru')) {
            abort_if($user->teacher === null || $assignment->teacher_id !== $user->teacher->id, 403);
            TeacherScope::assertTeaching($user->teacher, (int) $assignment->class_id, (int) $assignment->subject_id);
        } elseif ($user?->hasRole('wali_kelas')) {
            abort_if($user->teacher === null, 403);
            HomeroomScope::assertClass($user->teacher, (int) $assignment->class_id);
        }

        $assignment->delete();

        ActivityLogger::log('delete', 'Menghapus tugas', null, 'assignments');

        return redirect()->back()->with('success', 'Tugas berhasil dihapus.');
    }

    public function submissions(Request $request, Assignment $assignment): Response
    {
        $user = $request->user();
        $hasSchoolWideAccess = $user?->hasRole('kepala_sekolah') ?? false;
        $teacher = $user?->teacher;

        abort_unless(
            $hasSchoolWideAccess
                || ($user?->hasRole('guru') && $teacher !== null && $assignment->teacher_id === $teacher->id),
            403,
        );

        if (! $hasSchoolWideAccess && $user?->hasRole('guru')) {
            TeacherScope::assertTeaching($teacher, (int) $assignment->class_id, (int) $assignment->subject_id);
        }

        $assignment->load(['subject', 'schoolClass.major', 'teacher']);

        $students = Student::active()
            ->where('class_id', $assignment->class_id)
            ->orderBy('name')
            ->get(['id', 'nis', 'name']);

        $submissions = $assignment->submissions()->get()->keyBy('student_id');

        $rows = $students->map(function (Student $student) use ($submissions) {
            $submission = $submissions->get($student->id);

            return [
                'student_id' => $student->id,
                'nis' => $student->nis,
                'name' => $student->name,
                'submission' => $submission === null ? null : [
                    'id' => $submission->id,
                    'content' => $submission->content,
                    'file_path' => $submission->file_path,
                    'submitted_at' => $submission->submitted_at?->toIso8601String(),
                    'score' => $submission->score,
                    'feedback' => $submission->feedback,
                ],
            ];
        });

        return Inertia::render('assignments/submissions', [
            'assignment' => [
                'id' => $assignment->id,
                'title' => $assignment->title,
                'due_date' => $assignment->due_date?->toDateString(),
                'max_score' => $assignment->max_score,
                'subject' => $assignment->subject,
                'school_class' => $assignment->schoolClass,
            ],
            'rows' => $rows,
            'can' => [
                'grade' => $request->user()?->hasPermissionTo('submissions.update') ?? false,
            ],
        ]);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'class_id' => ['required', 'exists:classes,id'],
            'subject_id' => ['required', 'exists:subjects,id'],
            'teacher_id' => ['nullable', 'exists:teachers,id'],
            'description' => ['nullable', 'string'],
            'due_date' => ['nullable', 'date'],
            'max_score' => ['required', 'integer', 'min:1', 'max:1000'],
        ]);
    }
}
