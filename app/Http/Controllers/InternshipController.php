<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\IndustryPartner;
use App\Models\Internship;
use App\Models\Student;
use App\Models\Teacher;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * BKK: penempatan PKL siswa di mitra industri, pembimbing sekolah & industri, nilai akhir.
 */
class InternshipController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', '');
        $partnerId = (int) $request->query('mitra', 0);

        $internships = Internship::query()
            ->with(['student:id,name,nis,class_id', 'student.schoolClass:id,name', 'partner:id,name', 'supervisor:id,name'])
            ->when($search !== '', fn ($query) => $query->whereHas('student', fn ($students) => $students
                ->where('name', 'like', "%{$search}%")
                ->orWhere('nis', 'like', "%{$search}%")))
            ->when(array_key_exists($status, Internship::STATUSES), fn ($query) => $query->where('status', $status))
            ->when($partnerId > 0, fn ($query) => $query->where('industry_partner_id', $partnerId))
            ->orderByRaw("CASE status WHEN 'berjalan' THEN 0 WHEN 'direncanakan' THEN 1 WHEN 'selesai' THEN 2 ELSE 3 END")
            ->orderByDesc('start_date')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (Internship $item) => [
                'id' => $item->id,
                'student_id' => $item->student_id,
                'student' => $item->student ? [
                    'name' => $item->student->name,
                    'nis' => $item->student->nis,
                    'class' => $item->student->schoolClass?->name,
                ] : null,
                'industry_partner_id' => $item->industry_partner_id,
                'partner' => $item->partner?->name,
                'academic_year_id' => $item->academic_year_id,
                'supervisor_id' => $item->supervisor_id,
                'supervisor' => $item->supervisor?->name,
                'mentor_name' => $item->mentor_name,
                'start_date' => $item->start_date?->toDateString(),
                'end_date' => $item->end_date?->toDateString(),
                'status' => $item->status,
                'score' => $item->score,
                'notes' => $item->notes,
            ]);

        $counts = Internship::query()->select('status')->selectRaw('COUNT(*) as total')->groupBy('status')->pluck('total', 'status');

        return Inertia::render('bkk/internships', [
            'internships' => $internships,
            'filters' => ['search' => $search, 'status' => $status, 'mitra' => $partnerId > 0 ? (string) $partnerId : ''],
            'counts' => collect(Internship::STATUSES)->map(fn ($label, $key) => (int) ($counts[$key] ?? 0)),
            'statuses' => RoomController::options(Internship::STATUSES),
            'students' => Student::active()->with('schoolClass:id,name')->orderBy('name')->get(['id', 'name', 'nis', 'class_id'])
                ->map(fn (Student $student) => [
                    'value' => (string) $student->id,
                    'label' => "{$student->name} — ".($student->schoolClass?->name ?? 'tanpa kelas')." ({$student->nis})",
                ]),
            'partners' => IndustryPartner::where('is_active', true)->orderBy('name')->get(['id', 'name'])
                ->map(fn (IndustryPartner $partner) => ['value' => (string) $partner->id, 'label' => $partner->name]),
            'teachers' => Teacher::where('status', 'aktif')->orderBy('name')->get(['id', 'name'])
                ->map(fn (Teacher $teacher) => ['value' => (string) $teacher->id, 'label' => $teacher->name]),
            'years' => AcademicYear::orderByDesc('name')->orderByDesc('semester')->get(['id', 'name', 'semester'])
                ->map(fn (AcademicYear $year) => ['value' => (string) $year->id, 'label' => "{$year->name} ".ucfirst($year->semester)]),
            'active_year_id' => AcademicYear::where('is_active', true)->value('id'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        $this->assertNoOverlap($data);

        $item = Internship::create($data);
        $item->load(['student', 'partner']);
        ActivityLogger::log('create', "Menempatkan PKL {$item->student?->name} di {$item->partner?->name}", $item, 'bkk');

        return redirect()->back()->with('success', 'Penempatan PKL disimpan.');
    }

    public function update(Request $request, Internship $internship): RedirectResponse
    {
        $data = $this->validated($request, $internship);
        $this->assertNoOverlap($data, $internship);

        $internship->update($data);
        $internship->load(['student', 'partner']);
        ActivityLogger::log('update', "Memperbarui PKL {$internship->student?->name} di {$internship->partner?->name}", $internship, 'bkk');

        return redirect()->back()->with('success', 'Data PKL diperbarui.');
    }

    public function destroy(Internship $internship): RedirectResponse
    {
        $internship->load(['student', 'partner']);
        $internship->delete();
        ActivityLogger::log('delete', "Menghapus PKL {$internship->student?->name} di {$internship->partner?->name}", null, 'bkk');

        return redirect()->back()->with('success', 'Data PKL dihapus.');
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, ?Internship $internship = null): array
    {
        $data = $request->validate([
            // Siswa yang sudah lulus tetap bisa diubah datanya bila PKL-nya tercatat sebelum lulus.
            'student_id' => ['required', 'integer', $internship
                ? Rule::exists('students', 'id')
                : Rule::exists('students', 'id')->where('status', 'aktif')],
            'industry_partner_id' => ['required', 'integer', $internship
                ? Rule::exists('industry_partners', 'id')
                : Rule::exists('industry_partners', 'id')->where('is_active', true)],
            'academic_year_id' => ['nullable', 'integer', Rule::exists('academic_years', 'id')],
            'supervisor_id' => ['nullable', 'integer', Rule::exists('teachers', 'id')],
            'mentor_name' => ['nullable', 'string', 'max:100'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'status' => ['required', Rule::in(array_keys(Internship::STATUSES))],
            'score' => ['nullable', 'numeric', 'min:0', 'max:100', Rule::prohibitedIf(fn () => $request->input('status') !== 'selesai')],
            'notes' => ['nullable', 'string', 'max:500'],
        ], [
            'score.prohibited' => 'Nilai PKL hanya diisi bila status sudah Selesai.',
            'end_date.after_or_equal' => 'Tanggal selesai tidak boleh sebelum tanggal mulai.',
        ]);

        foreach (['academic_year_id', 'supervisor_id', 'score'] as $key) {
            $data[$key] = $data[$key] ?? null;
        }

        return $data;
    }

    /** Satu siswa tidak boleh punya dua PKL aktif yang tanggalnya bertumpuk. */
    private function assertNoOverlap(array $data, ?Internship $ignore = null): void
    {
        if ($data['status'] === 'batal') {
            return;
        }

        $overlap = Internship::query()
            ->where('student_id', $data['student_id'])
            ->where('status', '!=', 'batal')
            ->when($ignore, fn ($query) => $query->whereKeyNot($ignore->id))
            ->whereDate('start_date', '<=', $data['end_date'])
            ->whereDate('end_date', '>=', $data['start_date'])
            ->exists();

        if ($overlap) {
            throw ValidationException::withMessages(['start_date' => 'Siswa ini sudah punya PKL pada rentang tanggal tersebut.']);
        }
    }
}
