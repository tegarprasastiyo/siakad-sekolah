<?php

namespace App\Http\Controllers;

use App\Models\SchoolClass;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\TeachingJournal;
use App\Support\HomeroomScope;
use App\Support\TeacherScope;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TeachingJournalController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $query = TeachingJournal::query()->with(['teacher', 'schoolClass.major', 'subject'])->latest('date')->latest('id');

        $isGuru = $user?->hasRole('guru') ?? false;
        $isWaliKelas = $user?->hasRole('wali_kelas') ?? false;
        $isClassScoped = $isGuru || $isWaliKelas;
        $teacher = $isClassScoped ? $user?->teacher : null;
        abort_if($isClassScoped && $teacher === null, 403);
        $classIds = $teacher === null
            ? []
            : ($isGuru ? TeacherScope::classIds($teacher) : HomeroomScope::classIds($teacher));

        if ($isGuru) {
            $query->where('teacher_id', $teacher->id)
                ->whereIn('class_id', $classIds)
                ->where(fn ($scope) => $scope
                    ->whereNull('subject_id')
                    ->orWhere(fn ($pairScope) => TeacherScope::constrainToTeachingPairs($pairScope->whereNotNull('subject_id'), $teacher)));
        } elseif ($isWaliKelas) {
            $query->whereIn('class_id', $classIds);
        } elseif ($teacherId = $request->query('teacher_id')) {
            $query->where('teacher_id', $teacherId);
        }

        if ($classId = $request->query('class_id')) {
            if ($isGuru) {
                TeacherScope::assertClass($teacher, (int) $classId);
            } elseif ($isWaliKelas) {
                HomeroomScope::assertClass($teacher, (int) $classId);
            }
            $query->where('class_id', $classId);
        }

        if ($dateFrom = $request->query('from')) {
            $query->whereDate('date', '>=', $dateFrom);
        }

        if ($dateTo = $request->query('to')) {
            $query->whereDate('date', '<=', $dateTo);
        }

        return Inertia::render('master/journals', [
            'journals' => $query->paginate(15)->withQueryString(),
            'filters' => [
                'class_id' => (string) ($classId ?? ''),
                'from' => (string) ($dateFrom ?? ''),
                'to' => (string) ($dateTo ?? ''),
            ],
            'classes' => SchoolClass::query()
                ->when($isClassScoped, fn ($query) => $query->whereIn('id', $classIds))
                ->with('major')->get()
                ->map(fn (SchoolClass $class) => [
                    'id' => $class->id,
                    'label' => "{$class->name} — {$class->major?->name}",
                ]),
            'subjects' => Subject::query()
                ->when($isGuru, fn ($query) => $query->whereIn('id', TeacherScope::subjectIds($teacher, $request->query('class_id') ? (int) $request->query('class_id') : null)))
                ->when($isWaliKelas && ! $isGuru, fn ($query) => $query->whereIn(
                    'id',
                    TeachingJournal::query()->whereIn('class_id', $classIds)->whereNotNull('subject_id')->select('subject_id'),
                ))
                ->orderBy('name')->get(['id', 'code', 'name'])
                ->map(fn (Subject $subject) => [
                    'id' => $subject->id,
                    'label' => "{$subject->code} — {$subject->name}",
                ]),
            'teachers' => Teacher::query()
                ->when($isGuru, fn ($query) => $query->whereKey($teacher->id))
                ->when($isWaliKelas && ! $isGuru, fn ($query) => $query->whereIn(
                    'id',
                    TeachingJournal::query()->whereIn('class_id', $classIds)->select('teacher_id'),
                ))
                ->when(! $isClassScoped, fn ($query) => $query->where('status', 'aktif'))
                ->orderBy('name')->get(['id', 'name'])
                ->map(fn (Teacher $teacher) => [
                    'id' => $teacher->id,
                    'label' => $teacher->name,
                ]),
            'isGuru' => $isGuru,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'class_id' => ['required', 'exists:classes,id'],
            'subject_id' => ['nullable', 'exists:subjects,id'],
            'date' => ['required', 'date'],
            'topic' => ['required', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $user = $request->user();
        $teacherId = $user?->teacher?->id;

        if ($user?->hasRole('guru')) {
            $teacher = $user->teacher;
            abort_if($teacher === null, 403);
            $this->authorizeTeacherJournal($teacher, $data);
        } elseif ($user?->hasRole('wali_kelas')) {
            $teacher = $user->teacher;
            abort_if($teacher === null, 403);
            HomeroomScope::assertClass($teacher, (int) $data['class_id']);
        }

        if ($teacherId === null) {
            $data += $request->validate([
                'teacher_id' => ['required', 'exists:teachers,id'],
            ]);
        } else {
            $data['teacher_id'] = $teacherId;
        }

        $journal = TeachingJournal::create($data);

        ActivityLogger::log('create', "Menulis jurnal mengajar {$journal->topic}", $journal, 'journals');

        return redirect()->back()->with('success', 'Jurnal mengajar tersimpan.');
    }

    public function update(Request $request, TeachingJournal $journal)
    {
        $user = $request->user();

        if ($user?->hasRole('guru')) {
            abort_if($user->teacher === null || $journal->teacher_id !== $user->teacher->id, 403);
        } elseif ($user?->hasRole('wali_kelas')) {
            abort_if($user->teacher === null, 403);
            HomeroomScope::assertClass($user->teacher, (int) $journal->class_id);
        }

        $data = $request->validate([
            'class_id' => ['required', 'exists:classes,id'],
            'subject_id' => ['nullable', 'exists:subjects,id'],
            'date' => ['required', 'date'],
            'topic' => ['required', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        if ($user?->hasRole('guru')) {
            $this->authorizeTeacherJournal($user->teacher, $data);
        } elseif ($user?->hasRole('wali_kelas')) {
            HomeroomScope::assertClass($user->teacher, (int) $data['class_id']);
        }

        $journal->update($data);

        ActivityLogger::log('update', "Memperbarui jurnal mengajar {$journal->topic}", $journal, 'journals');

        return redirect()->back()->with('success', 'Jurnal mengajar diperbarui.');
    }

    public function destroy(Request $request, TeachingJournal $journal)
    {
        if ($request->user()?->hasRole('guru')) {
            abort_if($request->user()->teacher === null || $journal->teacher_id !== $request->user()->teacher->id, 403);
            $this->authorizeTeacherJournal($request->user()->teacher, [
                'class_id' => $journal->class_id,
                'subject_id' => $journal->subject_id,
            ]);
        } elseif ($request->user()?->hasRole('wali_kelas')) {
            abort_if($request->user()->teacher === null, 403);
            HomeroomScope::assertClass($request->user()->teacher, (int) $journal->class_id);
        }

        $journal->delete();

        ActivityLogger::log('delete', 'Menghapus jurnal mengajar', null, 'journals');

        return redirect()->back()->with('success', 'Jurnal mengajar dihapus.');
    }

    private function authorizeTeacherJournal(Teacher $teacher, array $data): void
    {
        TeacherScope::assertTeaching(
            $teacher,
            (int) $data['class_id'],
            isset($data['subject_id']) ? (int) $data['subject_id'] : null,
        );
    }
}
