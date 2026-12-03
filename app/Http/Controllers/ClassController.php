<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\Major;
use App\Models\SchoolClass;
use App\Models\Teacher;
use App\Support\HomeroomScope;
use App\Support\CounselingScope;
use App\Support\TeacherScope;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ClassController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $isGuru = $user?->hasRole('guru') ?? false;
        $isWaliKelas = $user?->hasRole('wali_kelas') ?? false;
        $isBk = $user?->hasRole('bk') ?? false;
        $isClassScoped = $isGuru || $isWaliKelas || $isBk;
        $teacher = $isClassScoped ? $user?->teacher : null;
        abort_if($isClassScoped && $teacher === null, 403);
        $classIds = $teacher === null
            ? []
            : ($isGuru
                ? TeacherScope::classIds($teacher)
                : ($isWaliKelas ? HomeroomScope::classIds($teacher) : CounselingScope::classIds($teacher)));

        $query = SchoolClass::query()
            ->with(['major', 'academicYear', 'homeroomTeacher'])
            ->when($isClassScoped, fn ($classes) => $classes->whereIn('id', $classIds))
            ->latest();

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where('name', 'like', "%{$search}%");
        }

        if ($majorId = $request->query('major_id')) {
            $query->where('major_id', $majorId);
        }

        return Inertia::render('master/classes', [
            'classes' => $query->paginate(15)->withQueryString(),
            'filters' => ['search' => $search, 'major_id' => $majorId ?? ''],
            'majors' => Major::query()
                ->when($isClassScoped, fn ($majors) => $majors->whereIn(
                    'id',
                    SchoolClass::query()->whereIn('id', $classIds)->select('major_id'),
                ))
                ->orderBy('name')->get(['id', 'code', 'name']),
            'academicYears' => AcademicYear::query()
                ->when($isClassScoped, fn ($years) => $years->whereIn(
                    'id',
                    SchoolClass::query()->whereIn('id', $classIds)->select('academic_year_id'),
                ))
                ->latest('id')->get(['id', 'name', 'semester', 'is_active']),
            'teachers' => Teacher::active()
                ->when($isClassScoped, fn ($teachers) => $teachers->whereIn(
                    'id',
                    SchoolClass::query()->whereIn('id', $classIds)->select('homeroom_teacher_id'),
                ))
                ->orderBy('name')->get(['id', 'name', 'nip']),
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);

        $class = SchoolClass::create($data);

        ActivityLogger::log('create', "Menambahkan kelas {$class->name}", $class, 'classes');

        return redirect()->back()->with('success', 'Kelas berhasil ditambahkan.');
    }

    public function update(Request $request, SchoolClass $class)
    {
        $data = $this->validated($request, $class);

        $class->update($data);

        ActivityLogger::log('update', "Memperbarui kelas {$class->name}", $class, 'classes');

        return redirect()->back()->with('success', 'Kelas berhasil diperbarui.');
    }

    public function destroy(SchoolClass $class)
    {
        $class->delete();

        ActivityLogger::log('delete', "Menghapus kelas {$class->name}", null, 'classes');

        return redirect()->back()->with('success', 'Kelas berhasil dihapus.');
    }

    private function validated(Request $request, ?SchoolClass $class = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'major_id' => ['required', 'exists:majors,id'],
            'academic_year_id' => ['required', 'exists:academic_years,id'],
            'homeroom_teacher_id' => ['nullable', 'exists:teachers,id'],
            'capacity' => ['required', 'integer', 'min:1', 'max:100'],
        ]);
    }
}
