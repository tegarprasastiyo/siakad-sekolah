<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\CounselingRecord;
use App\Models\Student;
use App\Services\ActivityLogger;
use App\Support\StudentCareScope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * BK-01 / BK-05: catatan konseling rahasia. Hanya bk (siswa binaannya) dan kepala sekolah (lihat).
 * Setiap pembukaan daftar dicatat di audit log; uraian terenkripsi di database.
 */
class CounselingController extends Controller
{
    public function index(Request $request): Response
    {
        $allowed = StudentCareScope::counselingStudentIds($request->user());
        $year = AcademicYear::active()->orderByDesc('start_date')->first();

        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', '');
        $category = (string) $request->query('category', '');

        $records = $this->scoped(CounselingRecord::query(), $allowed)
            ->with(['student:id,name,nis,class_id', 'student.schoolClass:id,name', 'counselor:id,name'])
            ->when($search !== '', fn ($query) => $query->whereHas('student', fn (Builder $students) => $students
                ->where('name', 'like', "%{$search}%")
                ->orWhere('nis', 'like', "%{$search}%")))
            ->when(in_array($status, CounselingRecord::STATUSES, true), fn ($query) => $query->where('status', $status))
            ->when(in_array($category, CounselingRecord::CATEGORIES, true), fn ($query) => $query->where('category', $category))
            ->orderByDesc('session_date')
            ->orderByDesc('id')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (CounselingRecord $record) => [
                'id' => $record->id,
                'student_id' => $record->student_id,
                'student_name' => $record->student?->name,
                'student_nis' => $record->student?->nis,
                'class_name' => $record->student?->schoolClass?->name,
                'session_date' => $record->session_date->toDateString(),
                'category' => $record->category,
                'status' => $record->status,
                'summary' => $record->summary,
                'follow_up' => $record->follow_up,
                'counselor' => $record->counselor?->name,
            ]);

        ActivityLogger::log('view', 'Membuka daftar catatan konseling (halaman '.$records->currentPage().')', null, 'counseling');

        $statusCounts = $this->scoped(CounselingRecord::query(), $allowed)
            ->when($year, fn ($query) => $query->where('academic_year_id', $year->id))
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        return Inertia::render('bk/counseling', [
            'records' => $records,
            'filters' => compact('search', 'status', 'category'),
            'activeYear' => $year?->name,
            'summary' => collect(CounselingRecord::STATUSES)->mapWithKeys(fn (string $key) => [$key => (int) ($statusCounts[$key] ?? 0)]),
            'studentOptions' => Student::active()
                ->with('schoolClass:id,name')
                ->when($allowed !== null, fn ($query) => $query->whereIn('id', $allowed))
                ->orderBy('name')
                ->get(['id', 'name', 'nis', 'class_id'])
                ->map(fn (Student $student) => [
                    'value' => $student->id,
                    'label' => "{$student->name} — ".($student->schoolClass?->name ?? 'tanpa kelas')." ({$student->nis})",
                ]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        StudentCareScope::assert(StudentCareScope::counselingStudentIds($request->user()), (int) $data['student_id']);

        $year = AcademicYear::active()->orderByDesc('start_date')->first();
        if ($year === null) {
            return redirect()->back()->with('error', 'Belum ada tahun ajaran aktif.');
        }

        $record = CounselingRecord::create([
            ...$data,
            'academic_year_id' => $year->id,
            'counselor_id' => $request->user()->id,
        ]);

        ActivityLogger::log('create', "Menambah catatan konseling siswa #{$record->student_id}", $record, 'counseling');

        return redirect()->back()->with('success', 'Catatan konseling tersimpan.');
    }

    public function update(Request $request, CounselingRecord $counselingRecord): RedirectResponse
    {
        $allowed = StudentCareScope::counselingStudentIds($request->user());
        StudentCareScope::assert($allowed, $counselingRecord->student_id);

        $data = $this->validated($request);
        StudentCareScope::assert($allowed, (int) $data['student_id']);

        $counselingRecord->update($data);

        ActivityLogger::log('update', "Memperbarui catatan konseling #{$counselingRecord->id}", $counselingRecord, 'counseling');

        return redirect()->back()->with('success', 'Catatan konseling diperbarui.');
    }

    public function destroy(Request $request, CounselingRecord $counselingRecord): RedirectResponse
    {
        StudentCareScope::assert(StudentCareScope::counselingStudentIds($request->user()), $counselingRecord->student_id);

        $counselingRecord->delete();

        ActivityLogger::log('delete', "Menghapus catatan konseling #{$counselingRecord->id} siswa #{$counselingRecord->student_id}", null, 'counseling');

        return redirect()->back()->with('success', 'Catatan konseling dihapus.');
    }

    /** @return array<string, mixed> */
    private function validated(Request $request): array
    {
        return $request->validate([
            'student_id' => ['required', 'integer', Rule::exists('students', 'id')],
            'session_date' => ['required', 'date', 'before_or_equal:today'],
            'category' => ['required', Rule::in(CounselingRecord::CATEGORIES)],
            'status' => ['required', Rule::in(CounselingRecord::STATUSES)],
            'summary' => ['required', 'string', 'max:5000'],
            'follow_up' => ['nullable', 'string', 'max:5000'],
        ]);
    }

    /**
     * @param  Builder<CounselingRecord>  $query
     * @param  array<int, int>|null  $allowed
     * @return Builder<CounselingRecord>
     */
    private function scoped(Builder $query, ?array $allowed): Builder
    {
        return $allowed === null ? $query : $query->whereIn('student_id', $allowed);
    }
}
