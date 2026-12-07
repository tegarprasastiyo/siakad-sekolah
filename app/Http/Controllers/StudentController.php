<?php

namespace App\Http\Controllers;

use App\Models\Guardian;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Services\ActivityLogger;
use App\Support\CounselingScope;
use App\Support\HomeroomScope;
use App\Support\TeacherScope;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class StudentController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $schoolWide = $user?->hasRole('waka_kesiswaan') ?? false;
        $isGuru = ! $schoolWide && ($user?->hasRole('guru') ?? false);
        $isWaliKelas = ! $schoolWide && ($user?->hasRole('wali_kelas') ?? false);
        $isBk = ! $schoolWide && ($user?->hasRole('bk') ?? false);
        $isTataUsaha = $user?->hasRole('tata_usaha') ?? false;
        $isBkk = $user?->hasRole('bkk') ?? false;
        $isClassScoped = $isGuru || $isWaliKelas || $isBk;
        $teacher = $isClassScoped ? $user?->teacher : null;
        abort_if($isClassScoped && $teacher === null, 403);

        $studentIds = $isBk && $teacher !== null ? CounselingScope::studentIds($teacher) : [];
        $classIds = $teacher === null
            ? []
            : ($isGuru
                ? TeacherScope::classIds($teacher)
                : ($isWaliKelas ? HomeroomScope::classIds($teacher) : CounselingScope::classIds($teacher)));
        $query = Student::query()
            ->with($isBkk
                ? ['schoolClass:id,name,major_id', 'schoolClass.major:id,code,name']
                : ['schoolClass.major'])
            ->latest();

        if ($isGuru) {
            $query->select(['id', 'class_id', 'nis', 'name', 'gender', 'status'])
                ->whereIn('class_id', $classIds);
        } elseif ($isWaliKelas) {
            $query->whereIn('class_id', $classIds);
        } elseif ($isBk) {
            $query->select(['id', 'class_id', 'nis', 'name', 'gender', 'status'])
                ->whereIn('id', $studentIds);
        } elseif ($isTataUsaha) {
            $query->select(['id', 'class_id', 'nis', 'name', 'gender', 'status'])
                ->where('status', 'aktif');
        } elseif ($isBkk) {
            $query->select(['id', 'class_id', 'nis', 'name', 'status']);
        } else {
            $query->with('guardians');
        }

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where(fn ($q) => $q
                ->where('name', 'like', "%{$search}%")
                ->orWhere('nis', 'like', "%{$search}%")
                ->when(! $isGuru && ! $isBk && ! $isTataUsaha && ! $isBkk, fn ($inner) => $inner->orWhere('nisn', 'like', "%{$search}%")));
        }

        if ($classId = $request->query('class_id')) {
            abort_unless(! $isClassScoped || in_array((int) $classId, $classIds, true), 403);
            $query->where('class_id', $classId);
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $students = $query->paginate(15)->withQueryString();
        if ($isGuru || $isBk || $isTataUsaha || $isBkk) {
            $students->through(fn (Student $student) => array_merge($student->toArray(), [
                'nisn' => null,
                'birth_place' => null,
                'birth_date' => null,
                'phone' => null,
                'address' => null,
                'entrance_year' => null,
                'guardians' => [],
            ]));
        }

        return Inertia::render('master/students', [
            'students' => $students,
            'filters' => ['search' => $search, 'class_id' => $classId ?? '', 'status' => $status ?? ''],
            'isTeacher' => $isGuru,
            'isCounselor' => $isBk,
            'isAdministrativeView' => $isTataUsaha,
            'isCareerService' => $isBkk,
            'classes' => $isTataUsaha ? [] : SchoolClass::query()
                ->when($isClassScoped, fn ($classes) => $classes->whereIn('id', $classIds))
                ->with('major')->get()
                ->map(fn (SchoolClass $class) => [
                    'id' => $class->id,
                    'label' => "{$class->name} — {$class->major?->name}",
                ]),
            'guardians' => ($isClassScoped || $isTataUsaha || $isBkk) ? [] : Guardian::orderBy('name')->get()
                ->map(fn (Guardian $guardian) => [
                    'id' => $guardian->id,
                    'label' => $guardian->phone
                        ? "{$guardian->name} ({$guardian->phone})"
                        : $guardian->name,
                ]),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'nis' => ['required', 'string', 'max:30', 'unique:students,nis'],
            'nisn' => ['nullable', 'string', 'max:30', 'unique:students,nisn'],
            'gender' => ['required', Rule::in(['L', 'P'])],
            'class_id' => ['nullable', 'exists:classes,id'],
            'birth_place' => ['nullable', 'string', 'max:100'],
            'birth_date' => ['nullable', 'date'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:500'],
            'status' => ['required', Rule::in(['aktif', 'lulus', 'keluar'])],
            'entrance_year' => ['nullable', 'integer', 'min:2000', 'max:2100'],
            'guardian_ids' => ['nullable', 'array'],
            'guardian_ids.*' => ['integer', 'exists:guardians,id'],
        ]);

        $guardianIds = $data['guardian_ids'] ?? [];
        unset($data['guardian_ids']);

        $student = Student::create($data);

        $student->guardians()->sync($guardianIds);

        ActivityLogger::log('create', "Menambahkan siswa {$student->name} ({$student->nis})", $student, 'students');

        return redirect()->back()->with('success', 'Data siswa berhasil ditambahkan.');
    }

    public function update(Request $request, Student $student)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'nis' => ['required', 'string', 'max:30', Rule::unique('students', 'nis')->ignore($student->id)],
            'nisn' => ['nullable', 'string', 'max:30', Rule::unique('students', 'nisn')->ignore($student->id)],
            'gender' => ['required', Rule::in(['L', 'P'])],
            'class_id' => ['nullable', 'exists:classes,id'],
            'birth_place' => ['nullable', 'string', 'max:100'],
            'birth_date' => ['nullable', 'date'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:500'],
            'status' => ['required', Rule::in(['aktif', 'lulus', 'keluar'])],
            'entrance_year' => ['nullable', 'integer', 'min:2000', 'max:2100'],
            'guardian_ids' => ['nullable', 'array'],
            'guardian_ids.*' => ['integer', 'exists:guardians,id'],
        ]);

        $guardianIds = $data['guardian_ids'] ?? [];
        unset($data['guardian_ids']);

        $student->update($data);

        $student->guardians()->sync($guardianIds);

        ActivityLogger::log('update', "Memperbarui data siswa {$student->name} ({$student->nis})", $student, 'students');

        return redirect()->back()->with('success', 'Data siswa berhasil diperbarui.');
    }

    public function destroy(Student $student)
    {
        $student->delete();

        ActivityLogger::log('delete', "Menghapus siswa {$student->name} ({$student->nis})", null, 'students');

        return redirect()->back()->with('success', 'Data siswa berhasil dihapus.');
    }
}
