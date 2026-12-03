<?php

namespace App\Http\Controllers;

use App\Models\Material;
use App\Models\SchoolClass;
use App\Models\Subject;
use App\Models\Teacher;
use App\Support\HomeroomScope;
use App\Support\TeacherScope;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MaterialController extends Controller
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

        $query = Material::query()->with(['subject', 'schoolClass.major', 'teacher'])->latest();

        if ($student = $user?->student) {
            $query->where(fn ($q) => $q
                ->where('class_id', $student->class_id)
                ->orWhereNull('class_id'));
        } else {
            if ($isGuru) {
                $query->where('teacher_id', $teacher->id)->whereNotNull('class_id');
                TeacherScope::constrainToTeachingPairs($query, $teacher);
            } elseif ($isWaliKelas) {
                $query->whereIn('class_id', $classIds)->whereNotNull('class_id');
            }

            if ($classId = $request->query('class_id')) {
                if ($isGuru) {
                    TeacherScope::assertClass($teacher, (int) $classId);
                } elseif ($isWaliKelas) {
                    HomeroomScope::assertClass($teacher, (int) $classId);
                }
                if ($isWaliKelas && ! $isGuru) {
                    $query->where('class_id', $classId);
                } else {
                    $query->where(fn ($q) => $q
                        ->where('class_id', $classId)
                        ->orWhereNull('class_id'));
                }
            }
        }

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where('title', 'like', "%{$search}%");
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

        return Inertia::render('master/materials', [
            'materials' => $query->paginate(15)->withQueryString(),
            'filters' => ['search' => $search, 'subject_id' => (string) ($subjectId ?? '')],
            'subjects' => Subject::query()
                ->when($isGuru, fn ($query) => $query->whereIn('id', TeacherScope::subjectIds($teacher, $request->query('class_id') ? (int) $request->query('class_id') : null)))
                ->when($isWaliKelas && ! $isGuru, fn ($query) => $query->whereIn(
                    'id',
                    Material::query()->whereIn('class_id', $classIds)->select('subject_id'),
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
                    Material::query()->whereIn('class_id', $classIds)->select('teacher_id'),
                ))
                ->when(! $isClassScoped, fn ($query) => $query->where('status', 'aktif'))
                ->orderBy('name')->get(['id', 'name'])
                ->map(fn (Teacher $teacher) => [
                    'id' => $teacher->id,
                    'label' => $teacher->name,
                ]),
            'isStudent' => $user?->student !== null,
            'isTeacher' => $isGuru,
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $teacher = $this->authorizeTeacherMaterial($request, $data);
        $data['teacher_id'] = $teacher?->id ?? ($data['teacher_id'] ?? $request->user()?->teacher?->id);

        $material = Material::create($data);

        ActivityLogger::log('create', "Menambahkan materi {$material->title}", $material, 'materials');

        return redirect()->back()->with('success', 'Materi berhasil ditambahkan.');
    }

    public function update(Request $request, Material $material)
    {
        $this->authorizeHomeroomMaterial($request, $material->class_id);
        if ($request->user()?->hasRole('guru')) {
            abort_if($request->user()->teacher === null || $material->teacher_id !== $request->user()->teacher->id, 403);
        }

        $data = $this->validated($request);
        $teacher = $this->authorizeTeacherMaterial($request, $data);
        if ($teacher !== null) {
            $data['teacher_id'] = $teacher->id;
        }
        $material->update($data);

        ActivityLogger::log('update', "Memperbarui materi {$material->title}", $material, 'materials');

        return redirect()->back()->with('success', 'Materi berhasil diperbarui.');
    }

    public function destroy(Request $request, Material $material)
    {
        $this->authorizeHomeroomMaterial($request, $material->class_id);
        if ($request->user()?->hasRole('guru')) {
            abort_if($request->user()->teacher === null || $material->teacher_id !== $request->user()->teacher->id, 403);
            $this->authorizeTeacherMaterial($request, [
                'class_id' => $material->class_id,
                'subject_id' => $material->subject_id,
            ]);
        }

        $material->delete();

        ActivityLogger::log('delete', 'Menghapus materi', null, 'materials');

        return redirect()->back()->with('success', 'Materi berhasil dihapus.');
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'subject_id' => ['required', 'exists:subjects,id'],
            'class_id' => [$request->user()?->hasRole('guru') ? 'required' : 'nullable', 'exists:classes,id'],
            'teacher_id' => ['nullable', 'exists:teachers,id'],
            'content' => ['nullable', 'string'],
            'file_path' => ['nullable', 'string', 'max:255'],
            'published_at' => ['nullable', 'date'],
        ]);
    }

    private function authorizeTeacherMaterial(Request $request, array $data): ?Teacher
    {
        $user = $request->user();
        if ($user?->hasRole('wali_kelas') && ! $user->hasRole('guru')) {
            $teacher = $user->teacher;
            abort_if($teacher === null || $data['class_id'] === null, 403);
            HomeroomScope::assertClass($teacher, (int) $data['class_id']);

            return null;
        }

        if (! $user?->hasRole('guru')) {
            return null;
        }

        $teacher = $user->teacher;
        abort_if($teacher === null, 403);

        abort_if($data['class_id'] === null, 403);
        TeacherScope::assertTeaching(
            $teacher,
            (int) $data['class_id'],
            isset($data['subject_id']) ? (int) $data['subject_id'] : null,
        );

        return $teacher;
    }

    private function authorizeHomeroomMaterial(Request $request, ?int $classId): void
    {
        $user = $request->user();
        if ($user?->hasRole('wali_kelas') && ! $user->hasRole('guru')) {
            $teacher = $user->teacher;
            abort_if($teacher === null || $classId === null, 403);
            HomeroomScope::assertClass($teacher, $classId);
        }
    }
}
