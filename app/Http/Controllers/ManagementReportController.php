<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\Grade;
use App\Models\PmbApplication;
use App\Models\SchoolClass;
use App\Models\Student;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Inertia\Inertia;
use Inertia\Response;

class ManagementReportController extends Controller
{
    public function index(Request $request): Response
    {
        [$from, $to] = $this->dateRange($request);
        $academicYear = AcademicYear::active()->first();

        $attendance = Attendance::query()->whereBetween('date', [$from, $to]);
        $attendanceCounts = (clone $attendance)->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')->pluck('total', 'status');

        $classAttendance = (clone $attendance)->selectRaw('class_id, status, COUNT(*) as total')
            ->with('schoolClass:id,name')->groupBy('class_id', 'status')->get()
            ->groupBy('class_id')->map(function ($rows) {
                $first = $rows->first();
                $counts = $rows->pluck('total', 'status');
                $total = (int) $counts->sum();

                return [
                    'class' => $first->schoolClass?->name ?? 'Tanpa kelas',
                    'total' => $total,
                    'hadir' => (int) $counts->get('hadir', 0),
                    'izin' => (int) $counts->get('izin', 0),
                    'sakit' => (int) $counts->get('sakit', 0),
                    'alpha' => (int) $counts->get('alpha', 0),
                    'attendanceRate' => $total > 0 ? round(((int) $counts->get('hadir', 0) / $total) * 100, 1) : 0,
                ];
            })->sortBy('class')->values();

        $classGrades = Grade::query()
            ->when($academicYear, fn ($query) => $query->where('academic_year_id', $academicYear->id))
            ->selectRaw('class_id, AVG(score) as average_score, COUNT(*) as total_scores')
            ->with('schoolClass:id,name')->groupBy('class_id')->get()
            ->map(fn (Grade $grade) => [
                'class' => $grade->schoolClass?->name ?? 'Tanpa kelas',
                'average' => round((float) $grade->average_score, 2),
                'total' => (int) $grade->total_scores,
            ])->sortBy('class')->values();

        $majorCounts = Student::query()->active()->with('schoolClass.major')->get()
            ->groupBy(fn (Student $student) => $student->schoolClass?->major?->name ?? 'Belum ditentukan')
            ->map(fn ($students, $major) => ['major' => $major, 'total' => $students->count()])
            ->sortByDesc('total')->values();

        $pmb = PmbApplication::query()->whereBetween('submitted_at', [$from, $to.' 23:59:59']);

        return Inertia::render('management/reports', [
            'filters' => ['from' => $from, 'to' => $to],
            'summary' => [
                'activeStudents' => Student::active()->count(),
                'attendanceRate' => (int) $attendanceCounts->sum() > 0
                    ? round(((int) $attendanceCounts->get('hadir', 0) / (int) $attendanceCounts->sum()) * 100, 1)
                    : 0,
                'gradeAverage' => round((float) (clone Grade::query())->when(
                    $academicYear,
                    fn ($query) => $query->where('academic_year_id', $academicYear->id),
                )->avg('score'), 2),
                'pmbApplications' => (clone $pmb)->count(),
            ],
            'attendance' => [
                'counts' => [
                    'hadir' => (int) $attendanceCounts->get('hadir', 0),
                    'izin' => (int) $attendanceCounts->get('izin', 0),
                    'sakit' => (int) $attendanceCounts->get('sakit', 0),
                    'alpha' => (int) $attendanceCounts->get('alpha', 0),
                ],
                'classes' => $classAttendance,
            ],
            'grades' => $classGrades,
            'majors' => $majorCounts,
            'pmb' => [
                'pending' => (clone $pmb)->where('status', 'pending')->count(),
                'accepted' => (clone $pmb)->where('status', 'diterima')->count(),
                'rejected' => (clone $pmb)->where('status', 'ditolak')->count(),
            ],
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        [$from, $to] = $this->dateRange($request);
        $filename = "laporan-manajemen-{$from}-{$to}.csv";

        return response()->streamDownload(function () use ($from, $to) {
            $output = fopen('php://output', 'w');
            fwrite($output, "\xEF\xBB\xBF");
            fputcsv($output, ['LAPORAN MANAJEMEN SEKOLAH', $from, $to]);
            fputcsv($output, []);
            fputcsv($output, ['REKAP PRESENSI', 'Kelas', 'Hadir', 'Izin', 'Sakit', 'Alpha']);

            Attendance::query()->whereBetween('date', [$from, $to])
                ->selectRaw('class_id, status, COUNT(*) as total')->with('schoolClass:id,name')
                ->groupBy('class_id', 'status')->orderBy('class_id')->get()
                ->groupBy('class_id')->each(function ($rows) use ($output) {
                    $counts = $rows->pluck('total', 'status');
                    fputcsv($output, [
                        'Kelas', $rows->first()->schoolClass?->name ?? 'Tanpa kelas',
                        (int) $counts->get('hadir', 0), (int) $counts->get('izin', 0),
                        (int) $counts->get('sakit', 0), (int) $counts->get('alpha', 0),
                    ]);
                });

            fputcsv($output, []);
            fputcsv($output, ['RATA-RATA NILAI PER KELAS', 'Kelas', 'Rata-rata', 'Jumlah nilai']);
            $activeYearId = AcademicYear::active()->value('id');
            Grade::query()->when($activeYearId, fn ($query) => $query->where('academic_year_id', $activeYearId))
                ->selectRaw('class_id, AVG(score) as average_score, COUNT(*) as total_scores')
                ->with('schoolClass:id,name')->groupBy('class_id')->orderBy('class_id')->get()
                ->each(fn (Grade $grade) => fputcsv($output, [
                    'Nilai', $grade->schoolClass?->name ?? 'Tanpa kelas',
                    round((float) $grade->average_score, 2), (int) $grade->total_scores,
                ]));

            fputcsv($output, []);
            fputcsv($output, ['SISWA AKTIF PER JURUSAN', 'Jurusan', 'Jumlah siswa']);
            Student::query()->active()->with('schoolClass.major')->get()
                ->groupBy(fn (Student $student) => $student->schoolClass?->major?->name ?? 'Belum ditentukan')
                ->each(fn ($students, $major) => fputcsv($output, ['Siswa', $major, $students->count()]));

            fputcsv($output, []);
            fputcsv($output, ['REKAP PMB', 'Status', 'Jumlah']);
            foreach (['pending' => 'Menunggu', 'diterima' => 'Diterima', 'ditolak' => 'Ditolak'] as $status => $label) {
                fputcsv($output, ['PMB', $label, PmbApplication::query()->whereBetween('submitted_at', [$from, $to.' 23:59:59'])->where('status', $status)->count()]);
            }

            fclose($output);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** @return array{string, string} */
    private function dateRange(Request $request): array
    {
        $data = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
        ]);

        return [
            $data['from'] ?? now()->startOfMonth()->toDateString(),
            $data['to'] ?? now()->toDateString(),
        ];
    }
}
