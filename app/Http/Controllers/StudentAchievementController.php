<?php

namespace App\Http\Controllers;

use App\Models\Extracurricular;
use App\Models\StudentAchievement;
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
 * Buku prestasi siswa (akademik & non-akademik) per tingkat lomba.
 */
class StudentAchievementController extends Controller
{
    public function index(Request $request): Response
    {
        $year = StudentAffairs::selectedYear($request->query('tahun'));
        $search = trim((string) $request->query('search', ''));
        $level = (string) $request->query('tingkat', '');

        $rows = $this->filtered($year?->id, $search, $level)
            ->with(['student:id,name,nis,class_id', 'student.schoolClass:id,name', 'extracurricular:id,name'])
            ->orderByDesc('achieved_on')
            ->orderByDesc('id')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (StudentAchievement $item) => [
                ...$item->only(['id', 'student_id', 'extracurricular_id', 'title', 'field', 'level', 'rank', 'organizer', 'notes']),
                'achieved_on' => $item->achieved_on->toDateString(),
                'student_name' => $item->student?->name,
                'student_nis' => $item->student?->nis,
                'class_name' => $item->student?->schoolClass?->name,
                'extracurricular' => $item->extracurricular?->name,
            ]);

        $byLevel = $this->filtered($year?->id, '', '')->select('level')->selectRaw('COUNT(*) as total')->groupBy('level')->pluck('total', 'level');

        return Inertia::render('student-affairs/achievements', [
            'rows' => $rows,
            'filters' => ['search' => $search, 'tingkat' => $level, 'tahun' => $year?->id],
            'byLevel' => collect(StudentAchievement::LEVELS)->map(fn ($label, $key) => ['key' => $key, 'label' => $label, 'total' => (int) ($byLevel[$key] ?? 0)])->values(),
            'yearOptions' => StudentAffairs::yearOptions(),
            'studentOptions' => StudentAffairs::studentOptions(),
            'extracurricularOptions' => Extracurricular::query()->orderBy('name')->get(['id', 'name'])
                ->map(fn (Extracurricular $item) => ['value' => $item->id, 'label' => $item->name]),
            'fields' => StudentAffairs::options(StudentAchievement::FIELDS),
            'levels' => StudentAffairs::options(StudentAchievement::LEVELS),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $year = StudentAffairs::activeYear();
        if ($year === null) {
            return redirect()->back()->with('error', 'Belum ada tahun ajaran aktif.');
        }

        $item = StudentAchievement::create([
            ...$this->validated($request),
            'academic_year_id' => $year->id,
            'created_by' => $request->user()->id,
        ]);

        ActivityLogger::log('create', "Mencatat prestasi {$item->title} untuk siswa #{$item->student_id}", $item, 'student_affairs');

        return redirect()->back()->with('success', 'Prestasi siswa tersimpan.');
    }

    public function update(Request $request, StudentAchievement $achievement): RedirectResponse
    {
        $achievement->update($this->validated($request));

        ActivityLogger::log('update', "Memperbarui prestasi #{$achievement->id}", $achievement, 'student_affairs');

        return redirect()->back()->with('success', 'Prestasi siswa diperbarui.');
    }

    public function destroy(StudentAchievement $achievement): RedirectResponse
    {
        $achievement->delete();

        ActivityLogger::log('delete', "Menghapus prestasi {$achievement->title}", null, 'student_affairs');

        return redirect()->back()->with('success', 'Prestasi siswa dihapus.');
    }

    public function export(Request $request): StreamedResponse
    {
        $year = StudentAffairs::selectedYear($request->query('tahun'));
        $query = $this->filtered($year?->id, '', '')
            ->with(['student:id,name,nis,class_id', 'student.schoolClass:id,name'])
            ->orderBy('achieved_on');

        ActivityLogger::log('export', 'Mengekspor buku prestasi siswa '.($year?->name ?? ''), null, 'student_affairs');

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['Tanggal', 'NIS', 'Nama Siswa', 'Kelas', 'Prestasi/Lomba', 'Bidang', 'Tingkat', 'Peringkat', 'Penyelenggara'], ';');

            foreach ($query->cursor() as $item) {
                fputcsv($out, [
                    $item->achieved_on->toDateString(),
                    StudentAffairs::cell($item->student?->nis),
                    StudentAffairs::cell($item->student?->name),
                    StudentAffairs::cell($item->student?->schoolClass?->name),
                    StudentAffairs::cell($item->title),
                    StudentAchievement::FIELDS[$item->field] ?? $item->field,
                    StudentAchievement::LEVELS[$item->level] ?? $item->level,
                    StudentAffairs::cell($item->rank),
                    StudentAffairs::cell($item->organizer),
                ], ';');
            }

            fclose($out);
        }, 'prestasi-siswa.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function filtered(?int $yearId, string $search, string $level): Builder
    {
        return StudentAchievement::query()
            ->where('academic_year_id', $yearId ?? 0)
            ->when(array_key_exists($level, StudentAchievement::LEVELS), fn ($query) => $query->where('level', $level))
            ->when($search !== '', fn ($query) => $query->where(fn ($inner) => $inner
                ->where('title', 'like', "%{$search}%")
                ->orWhereHas('student', fn (Builder $students) => $students->where('name', 'like', "%{$search}%")->orWhere('nis', 'like', "%{$search}%"))));
    }

    /** @return array<string, mixed> */
    private function validated(Request $request): array
    {
        return $request->validate([
            'student_id' => ['required', 'integer', Rule::exists('students', 'id')],
            'extracurricular_id' => ['nullable', 'integer', Rule::exists('extracurriculars', 'id')],
            'title' => ['required', 'string', 'max:200'],
            'field' => ['required', Rule::in(array_keys(StudentAchievement::FIELDS))],
            'level' => ['required', Rule::in(array_keys(StudentAchievement::LEVELS))],
            'rank' => ['required', 'string', 'max:60'],
            'organizer' => ['nullable', 'string', 'max:150'],
            'achieved_on' => ['required', 'date', 'before_or_equal:today'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);
    }
}
