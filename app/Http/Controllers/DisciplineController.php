<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\DisciplinaryRecord;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\ViolationType;
use App\Services\ActivityLogger;
use App\Support\StudentCareScope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * BK-02: catatan kedisiplinan dan akumulasi poin per siswa pada tahun ajaran aktif.
 * Data dibatasi StudentCareScope (bk: siswa binaan, wali kelas: kelas perwaliannya).
 */
class DisciplineController extends Controller
{
    public function index(Request $request): Response
    {
        $allowed = StudentCareScope::disciplineStudentIds($request->user());
        $year = AcademicYear::active()->orderByDesc('start_date')->first();

        $search = trim((string) $request->query('search', ''));
        $classId = $request->integer('class_id');

        $records = $this->scoped(DisciplinaryRecord::query(), $allowed)
            ->with(['student:id,name,nis,class_id', 'student.schoolClass:id,name', 'violationType:id,name,category', 'creator:id,name'])
            ->when($year, fn ($query) => $query->where('academic_year_id', $year->id))
            ->when($search !== '', fn ($query) => $query->whereHas('student', fn (Builder $students) => $students
                ->where('name', 'like', "%{$search}%")
                ->orWhere('nis', 'like', "%{$search}%")))
            ->when($classId > 0, fn ($query) => $query->whereHas('student', fn (Builder $students) => $students->where('class_id', $classId)))
            ->orderByDesc('occurred_on')
            ->orderByDesc('id')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (DisciplinaryRecord $record) => [
                'id' => $record->id,
                'student_id' => $record->student_id,
                'student_name' => $record->student?->name,
                'student_nis' => $record->student?->nis,
                'class_name' => $record->student?->schoolClass?->name,
                'violation_type_id' => $record->violation_type_id,
                'violation_name' => $record->violationType?->name,
                'violation_category' => $record->violationType?->category,
                'points' => $record->points,
                'occurred_on' => $record->occurred_on->toDateString(),
                'description' => $record->description,
                'action_taken' => $record->action_taken,
                'reporter' => $record->creator?->name,
            ]);

        return Inertia::render('bk/discipline', [
            'records' => $records,
            'filters' => ['search' => $search, 'class_id' => $classId > 0 ? $classId : null],
            'activeYear' => $year?->name,
            'summary' => $this->summary($allowed, $year),
            'ranking' => $this->ranking($allowed, $year),
            'studentOptions' => $this->studentOptions($allowed),
            'classOptions' => $this->classOptions($allowed),
            'violationOptions' => ViolationType::active()->orderBy('name')->get(['id', 'name', 'points'])
                ->map(fn (ViolationType $type) => ['value' => $type->id, 'label' => "{$type->name} ({$type->points} poin)"]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        StudentCareScope::assert(StudentCareScope::disciplineStudentIds($request->user()), (int) $data['student_id']);

        $year = AcademicYear::active()->orderByDesc('start_date')->first();
        if ($year === null) {
            return redirect()->back()->with('error', 'Belum ada tahun ajaran aktif.');
        }

        $type = ViolationType::findOrFail($data['violation_type_id']);

        $record = DisciplinaryRecord::create([
            ...$data,
            'academic_year_id' => $year->id,
            'points' => $type->points,
            'created_by' => $request->user()->id,
        ]);

        ActivityLogger::log('create', "Mencatat pelanggaran {$type->name} untuk siswa #{$record->student_id}", $record, 'discipline');

        return redirect()->back()->with('success', 'Catatan kedisiplinan tersimpan.');
    }

    public function update(Request $request, DisciplinaryRecord $disciplinaryRecord): RedirectResponse
    {
        $allowed = StudentCareScope::disciplineStudentIds($request->user());
        StudentCareScope::assert($allowed, $disciplinaryRecord->student_id);

        $data = $this->validated($request);
        StudentCareScope::assert($allowed, (int) $data['student_id']);

        if ((int) $data['violation_type_id'] !== $disciplinaryRecord->violation_type_id) {
            $data['points'] = ViolationType::findOrFail($data['violation_type_id'])->points;
        }

        $disciplinaryRecord->update($data);

        ActivityLogger::log('update', "Memperbarui catatan kedisiplinan #{$disciplinaryRecord->id}", $disciplinaryRecord, 'discipline');

        return redirect()->back()->with('success', 'Catatan kedisiplinan diperbarui.');
    }

    public function destroy(Request $request, DisciplinaryRecord $disciplinaryRecord): RedirectResponse
    {
        StudentCareScope::assert(StudentCareScope::disciplineStudentIds($request->user()), $disciplinaryRecord->student_id);

        $disciplinaryRecord->delete();

        ActivityLogger::log('delete', "Menghapus catatan kedisiplinan #{$disciplinaryRecord->id} siswa #{$disciplinaryRecord->student_id}", null, 'discipline');

        return redirect()->back()->with('success', 'Catatan kedisiplinan dihapus.');
    }

    /** @return array<string, mixed> */
    private function validated(Request $request): array
    {
        return $request->validate([
            'student_id' => ['required', 'integer', Rule::exists('students', 'id')->where('status', 'aktif')],
            'violation_type_id' => ['required', 'integer', Rule::exists('violation_types', 'id')->where('is_active', true)],
            'occurred_on' => ['required', 'date', 'before_or_equal:today'],
            'description' => ['nullable', 'string', 'max:2000'],
            'action_taken' => ['nullable', 'string', 'max:2000'],
        ]);
    }

    /**
     * @param  Builder<DisciplinaryRecord>  $query
     * @param  array<int, int>|null  $allowed
     * @return Builder<DisciplinaryRecord>
     */
    private function scoped(Builder $query, ?array $allowed): Builder
    {
        return $allowed === null ? $query : $query->whereIn('student_id', $allowed);
    }

    /**
     * @param  array<int, int>|null  $allowed
     * @return array<string, int>
     */
    private function summary(?array $allowed, ?AcademicYear $year): array
    {
        $base = fn () => $this->scoped(DisciplinaryRecord::query(), $allowed)
            ->when($year, fn ($query) => $query->where('academic_year_id', $year->id));

        return [
            'records' => $base()->count(),
            'students' => $base()->distinct()->count('student_id'),
            'points' => (int) $base()->sum('points'),
            'this_month' => $base()->where('occurred_on', '>=', now()->startOfMonth()->toDateString())->count(),
        ];
    }

    /**
     * @param  array<int, int>|null  $allowed
     * @return array<int, array<string, mixed>>
     */
    private function ranking(?array $allowed, ?AcademicYear $year): array
    {
        $totals = $this->scoped(DisciplinaryRecord::query(), $allowed)
            ->when($year, fn ($query) => $query->where('academic_year_id', $year->id))
            ->selectRaw('student_id, SUM(points) as total_points, COUNT(*) as total_records')
            ->groupBy('student_id')
            ->orderByDesc('total_points')
            ->limit(10)
            ->get();

        $students = Student::with('schoolClass:id,name')->whereIn('id', $totals->pluck('student_id'))->get()->keyBy('id');

        return $totals->map(fn ($row) => [
            'student_id' => (int) $row->student_id,
            'name' => $students->get($row->student_id)?->name ?? '—',
            'class_name' => $students->get($row->student_id)?->schoolClass?->name,
            'points' => (int) $row->total_points,
            'records' => (int) $row->total_records,
        ])->values()->all();
    }

    /**
     * @param  array<int, int>|null  $allowed
     * @return array<int, array{value: int, label: string}>
     */
    private function studentOptions(?array $allowed): array
    {
        return Student::active()
            ->with('schoolClass:id,name')
            ->when($allowed !== null, fn ($query) => $query->whereIn('id', $allowed))
            ->orderBy('name')
            ->get(['id', 'name', 'nis', 'class_id'])
            ->map(fn (Student $student) => [
                'value' => $student->id,
                'label' => trim("{$student->name} — ".($student->schoolClass?->name ?? 'tanpa kelas')." ({$student->nis})"),
            ])
            ->all();
    }

    /**
     * @param  array<int, int>|null  $allowed
     * @return array<int, array{value: int, label: string}>
     */
    private function classOptions(?array $allowed): array
    {
        return SchoolClass::query()
            ->when($allowed !== null, fn ($query) => $query->whereIn('id', Student::whereIn('id', $allowed)->whereNotNull('class_id')->select('class_id')))
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (SchoolClass $class) => ['value' => $class->id, 'label' => $class->name])
            ->all();
    }
}
