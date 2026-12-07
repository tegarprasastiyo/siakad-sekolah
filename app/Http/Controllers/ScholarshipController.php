<?php

namespace App\Http\Controllers;

use App\Models\Scholarship;
use App\Services\ActivityLogger;
use App\Support\StudentAffairs;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Pendataan penerima beasiswa: PIP/KIP, pemda, yayasan, dan lainnya — dari usulan sampai pencairan.
 */
class ScholarshipController extends Controller
{
    public function index(Request $request): Response
    {
        $year = StudentAffairs::selectedYear($request->query('tahun'));
        $search = trim((string) $request->query('search', ''));
        $program = (string) $request->query('program', '');
        $status = (string) $request->query('status', '');

        $rows = $this->filtered($year?->id, $search, $program, $status)
            ->with(['student:id,name,nis,class_id', 'student.schoolClass:id,name'])
            ->orderByRaw("CASE status WHEN 'diusulkan' THEN 0 WHEN 'ditetapkan' THEN 1 WHEN 'dicairkan' THEN 2 ELSE 3 END")
            ->orderByDesc('id')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (Scholarship $item) => [
                ...$item->only(['id', 'student_id', 'program', 'provider', 'status', 'notes']),
                'amount' => $item->amount !== null ? (float) $item->amount : null,
                'decided_on' => $item->decided_on?->toDateString(),
                'student_name' => $item->student?->name,
                'student_nis' => $item->student?->nis,
                'class_name' => $item->student?->schoolClass?->name,
            ]);

        $base = $this->filtered($year?->id, '', $program, '');
        $counts = (clone $base)->select('status')->selectRaw('COUNT(*) as total')->groupBy('status')->pluck('total', 'status');
        $disbursed = (float) (clone $base)->where('status', 'dicairkan')->sum('amount');

        return Inertia::render('student-affairs/scholarships', [
            'rows' => $rows,
            'filters' => ['search' => $search, 'program' => $program, 'status' => $status, 'tahun' => $year?->id],
            'summary' => [
                'counts' => collect(Scholarship::STATUSES)->map(fn ($label, $key) => ['key' => $key, 'label' => $label, 'total' => (int) ($counts[$key] ?? 0)])->values(),
                'disbursed' => $disbursed,
            ],
            'yearOptions' => StudentAffairs::yearOptions(),
            'studentOptions' => StudentAffairs::studentOptions(),
            'programs' => StudentAffairs::options(Scholarship::PROGRAMS),
            'statuses' => StudentAffairs::options(Scholarship::STATUSES),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $year = StudentAffairs::activeYear();
        if ($year === null) {
            return redirect()->back()->with('error', 'Belum ada tahun ajaran aktif.');
        }

        $item = Scholarship::create([
            ...$this->validated($request),
            'academic_year_id' => $year->id,
            'created_by' => $request->user()->id,
        ]);

        ActivityLogger::log('create', "Mencatat beasiswa {$item->program} untuk siswa #{$item->student_id}", $item, 'student_affairs');

        return redirect()->back()->with('success', 'Data beasiswa tersimpan.');
    }

    public function update(Request $request, Scholarship $scholarship): RedirectResponse
    {
        $scholarship->update($this->validated($request));

        ActivityLogger::log('update', "Memperbarui beasiswa #{$scholarship->id} ({$scholarship->status})", $scholarship, 'student_affairs');

        return redirect()->back()->with('success', 'Data beasiswa diperbarui.');
    }

    public function destroy(Scholarship $scholarship): RedirectResponse
    {
        $scholarship->delete();

        ActivityLogger::log('delete', "Menghapus data beasiswa #{$scholarship->id}", null, 'student_affairs');

        return redirect()->back()->with('success', 'Data beasiswa dihapus.');
    }

    public function export(Request $request): StreamedResponse
    {
        $year = StudentAffairs::selectedYear($request->query('tahun'));
        $query = $this->filtered($year?->id, '', (string) $request->query('program', ''), '')
            ->with(['student:id,name,nis,nisn,class_id', 'student.schoolClass:id,name'])
            ->orderBy('program')
            ->orderBy('id');

        ActivityLogger::log('export', 'Mengekspor data beasiswa '.($year?->name ?? ''), null, 'student_affairs');

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['NIS', 'NISN', 'Nama Siswa', 'Kelas', 'Program', 'Pemberi', 'Nominal', 'Status', 'Tanggal Keputusan'], ';');

            foreach ($query->cursor() as $item) {
                fputcsv($out, [
                    StudentAffairs::cell($item->student?->nis),
                    StudentAffairs::cell($item->student?->nisn),
                    StudentAffairs::cell($item->student?->name),
                    StudentAffairs::cell($item->student?->schoolClass?->name),
                    Scholarship::PROGRAMS[$item->program] ?? $item->program,
                    StudentAffairs::cell($item->provider),
                    $item->amount !== null ? number_format((float) $item->amount, 0, ',', '.') : '',
                    Scholarship::STATUSES[$item->status] ?? $item->status,
                    $item->decided_on?->toDateString(),
                ], ';');
            }

            fclose($out);
        }, 'beasiswa-siswa.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function filtered(?int $yearId, string $search, string $program, string $status): Builder
    {
        return Scholarship::query()
            ->where('academic_year_id', $yearId ?? 0)
            ->when(array_key_exists($program, Scholarship::PROGRAMS), fn ($query) => $query->where('program', $program))
            ->when(array_key_exists($status, Scholarship::STATUSES), fn ($query) => $query->where('status', $status))
            ->when($search !== '', fn ($query) => $query->whereHas('student', fn (Builder $students) => $students
                ->where('name', 'like', "%{$search}%")->orWhere('nis', 'like', "%{$search}%")));
    }

    /** @return array<string, mixed> */
    private function validated(Request $request): array
    {
        return $request->validate([
            'student_id' => ['required', 'integer', Rule::exists('students', 'id')],
            'program' => ['required', Rule::in(array_keys(Scholarship::PROGRAMS))],
            'provider' => ['nullable', 'string', 'max:150'],
            'amount' => ['nullable', 'numeric', 'min:0', 'max:9999999999'],
            'status' => ['required', Rule::in(array_keys(Scholarship::STATUSES))],
            'decided_on' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);
    }
}
