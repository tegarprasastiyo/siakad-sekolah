<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\CalendarEvent;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\Schedule;
use App\Models\StaffAttendance;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\TeachingJournal;
use App\Services\ReportScoreCalculator;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * LM-01..04: ringkasan untuk kepala sekolah/operator. Hanya agregat; rincian kasus
 * BK dan disiplin tetap di modulnya masing-masing.
 */
class ExecutiveDashboardController extends Controller
{
    /** Jumlah minggu pada tren kehadiran. */
    public const WEEKS = 8;

    /** Rentang rekap kinerja guru (hari, termasuk hari ini). */
    public const TEACHER_WINDOW_DAYS = 30;

    private const SCHEDULE_DAYS = ['senin' => 1, 'selasa' => 2, 'rabu' => 3, 'kamis' => 4, 'jumat' => 5, 'sabtu' => 6];

    public function index(Request $request): Response
    {
        $today = CarbonImmutable::today();
        $year = AcademicYear::active()->first();

        return Inertia::render('management/executive', [
            'generated_at' => now()->toDateTimeString(),
            'trend' => $this->weeklyTrend($today),
            'early_warning' => $this->earlyWarning($today, $year),
            'teachers' => $this->teacherPerformance($today, $year),
            'finance' => $request->user()->hasPermissionTo('finance_reports.view') ? $this->financeSummary($today) : null,
        ]);
    }

    /** LM-01: persentase hadir per jurusan per minggu (Senin–Minggu). */
    private function weeklyTrend(CarbonImmutable $today): array
    {
        $start = $today->startOfWeek()->subWeeks(self::WEEKS - 1);
        $weeks = collect(range(0, self::WEEKS - 1))->map(fn (int $offset) => $start->addWeeks($offset)->toDateString());

        $rows = Attendance::query()
            ->join('classes', 'classes.id', '=', 'attendances.class_id')
            ->leftJoin('majors', 'majors.id', '=', 'classes.major_id')
            ->whereDate('attendances.date', '>=', $start->toDateString())
            ->whereDate('attendances.date', '<=', $today->toDateString())
            ->groupBy('attendances.date', 'majors.name', 'attendances.status')
            ->get([
                DB::raw('attendances.date as day'),
                DB::raw('majors.name as major'),
                DB::raw('attendances.status as status'),
                DB::raw('COUNT(*) as total'),
            ]);

        $cells = [];
        foreach ($rows as $row) {
            $major = $row->major ?? 'Tanpa jurusan';
            $week = CarbonImmutable::parse($row->day)->startOfWeek()->toDateString();
            foreach ([$major, '__all'] as $key) {
                $cells[$key][$week]['total'] = ($cells[$key][$week]['total'] ?? 0) + (int) $row->total;
                if ($row->status === 'hadir') {
                    $cells[$key][$week]['hadir'] = ($cells[$key][$week]['hadir'] ?? 0) + (int) $row->total;
                }
            }
        }

        $series = function (string $key) use ($cells, $weeks) {
            return $weeks->map(function (string $week) use ($cells, $key) {
                $cell = $cells[$key][$week] ?? null;

                return $cell === null ? null : round(($cell['hadir'] ?? 0) / $cell['total'] * 100, 1);
            })->all();
        };

        $majors = collect(array_keys($cells))->reject(fn ($key) => $key === '__all')->sort()->values();

        return [
            'weeks' => $weeks->all(),
            'majors' => $majors->map(fn (string $major) => ['major' => $major, 'rates' => $series($major)])->all(),
            'school' => $series('__all'),
        ];
    }

    /** LM-02: agregat peringatan dini sekolah, kriteria sama dengan rekap wali kelas (WK-03). */
    private function earlyWarning(CarbonImmutable $today, ?AcademicYear $year): array
    {
        $students = Student::active()->with('schoolClass:id,name')->get(['id', 'name', 'nis', 'class_id']);
        $ids = $students->pluck('id')->map(fn ($id) => (int) $id)->all();

        $absences = Attendance::query()
            ->whereIn('student_id', $ids)
            ->where('status', 'alpha')
            ->whereDate('date', '>=', $today->subDays(29)->toDateString())
            ->selectRaw('student_id, COUNT(*) as total')
            ->groupBy('student_id')
            ->pluck('total', 'student_id');

        $scores = $year && $ids !== [] ? ReportScoreCalculator::forStudents($ids, $year->id) : ['scores' => [], 'settings' => []];

        $flagged = $students->map(function (Student $student) use ($absences, $scores) {
            $alpha = (int) ($absences[$student->id] ?? 0);
            $below = collect($scores['scores'][$student->id] ?? [])
                ->filter(fn (float $score, int $subjectId) => $score < $scores['settings'][$subjectId]['kkm'])
                ->count();
            $reasons = [];
            if ($alpha >= HomeroomController::ABSENCE_THRESHOLD) {
                $reasons[] = "Alpa {$alpha} hari dalam 30 hari";
            }
            if ($below >= HomeroomController::BELOW_KKM_THRESHOLD) {
                $reasons[] = "{$below} mapel di bawah KKM";
            }

            return [
                'id' => $student->id,
                'name' => $student->name,
                'nis' => $student->nis,
                'class_name' => $student->schoolClass?->name ?? 'Tanpa kelas',
                'alpha' => $alpha,
                'below_kkm' => $below,
                'absence' => $alpha >= HomeroomController::ABSENCE_THRESHOLD,
                'academic' => $below >= HomeroomController::BELOW_KKM_THRESHOLD,
                'reasons' => $reasons,
            ];
        });

        $atRisk = $flagged->filter(fn (array $row) => $row['reasons'] !== []);

        return [
            'students' => $students->count(),
            'at_risk' => $atRisk->count(),
            'absence' => $atRisk->where('absence', true)->count(),
            'academic' => $atRisk->where('academic', true)->count(),
            'both' => $atRisk->where('absence', true)->where('academic', true)->count(),
            'thresholds' => ['absence' => HomeroomController::ABSENCE_THRESHOLD, 'below_kkm' => HomeroomController::BELOW_KKM_THRESHOLD],
            'classes' => $flagged->groupBy('class_name')
                ->map(fn ($rows, $class) => [
                    'class_name' => $class,
                    'students' => $rows->count(),
                    'at_risk' => $rows->filter(fn (array $row) => $row['reasons'] !== [])->count(),
                ])
                ->filter(fn (array $row) => $row['at_risk'] > 0)
                ->sortByDesc(fn (array $row) => [$row['at_risk'] / max(1, $row['students']), $row['at_risk']])
                ->values()
                ->all(),
            'top' => $atRisk
                ->sortByDesc(fn (array $row) => [count($row['reasons']), $row['alpha'] + $row['below_kkm']])
                ->take(15)
                ->map(fn (array $row) => collect($row)->only(['id', 'name', 'nis', 'class_name', 'reasons'])->all())
                ->values()
                ->all(),
        ];
    }

    /**
     * LM-03: kelengkapan jurnal mengajar terhadap jadwal, dan kehadiran guru (AK-03)
     * terhadap hari kerja, dalam 30 hari terakhir.
     */
    private function teacherPerformance(CarbonImmutable $today, ?AcademicYear $year): array
    {
        $from = $today->subDays(self::TEACHER_WINDOW_DAYS - 1);
        $holidays = array_flip(CalendarEvent::schoolHolidays($from->toDateString(), $today->toDateString()));

        $teachingDays = [];
        $workingDays = 0;
        for ($day = $from; $day->lte($today); $day = $day->addDay()) {
            if (isset($holidays[$day->toDateString()])) {
                continue;
            }
            $teachingDays[$day->isoWeekday()] = ($teachingDays[$day->isoWeekday()] ?? 0) + 1;
            if (in_array($day->isoWeekday(), StaffAttendance::WORKING_DAYS, true)) {
                $workingDays++;
            }
        }

        $expected = [];
        if ($year) {
            Schedule::query()
                ->where('academic_year_id', $year->id)
                ->whereNotNull('teacher_id')
                ->get(['teacher_id', 'day'])
                ->each(function (Schedule $schedule) use (&$expected, $teachingDays) {
                    $iso = self::SCHEDULE_DAYS[$schedule->day] ?? null;
                    $expected[$schedule->teacher_id] = ($expected[$schedule->teacher_id] ?? 0) + ($iso ? ($teachingDays[$iso] ?? 0) : 0);
                });
        }

        $journals = TeachingJournal::query()
            ->whereDate('date', '>=', $from->toDateString())
            ->whereDate('date', '<=', $today->toDateString())
            ->get(['teacher_id', 'class_id', 'subject_id', 'date'])
            ->groupBy('teacher_id')
            ->map(fn ($rows) => $rows->unique(fn (TeachingJournal $row) => $row->date->toDateString().'|'.$row->class_id.'|'.$row->subject_id)->count());

        $teachers = Teacher::active()
            ->where(fn ($query) => $query->whereIn('id', array_keys($expected))->orWhereNotNull('user_id'))
            ->orderBy('name')
            ->get(['id', 'name', 'user_id']);

        $presence = StaffAttendance::query()
            ->whereIn('user_id', $teachers->pluck('user_id')->filter())
            ->whereDate('date', '>=', $from->toDateString())
            ->whereDate('date', '<=', $today->toDateString())
            ->selectRaw('user_id, status, COUNT(*) as total')
            ->groupBy('user_id', 'status')
            ->get()
            ->groupBy('user_id');

        // Sebelum presensi GTK dipakai, angka 0% untuk semua guru hanya menyesatkan.
        $presenceInUse = $presence->isNotEmpty();

        $rows = $teachers->map(function (Teacher $teacher) use ($expected, $journals, $presence, $workingDays, $presenceInUse) {
            $sessions = (int) ($expected[$teacher->id] ?? 0);
            $written = (int) ($journals[$teacher->id] ?? 0);
            $counts = ($presence[$teacher->user_id] ?? collect())->pluck('total', 'status');
            $present = (int) $counts->get('hadir', 0) + (int) $counts->get('dinas', 0);
            $excused = (int) $counts->get('izin', 0) + (int) $counts->get('sakit', 0);

            return [
                'id' => $teacher->id,
                'name' => $teacher->name,
                'sessions' => $sessions,
                'journals' => min($written, $sessions ?: $written),
                'journal_rate' => $sessions > 0 ? round(min($written, $sessions) / $sessions * 100) : null,
                'present' => $present,
                'excused' => $excused,
                'presence_rate' => $presenceInUse && $teacher->user_id && $workingDays > 0 ? round(min($present, $workingDays) / $workingDays * 100) : null,
            ];
        })->filter(fn (array $row) => $row['sessions'] > 0 || $row['presence_rate'] !== null);

        $journalRates = $rows->pluck('journal_rate')->filter(fn ($rate) => $rate !== null);
        $presenceRates = $rows->pluck('presence_rate')->filter(fn ($rate) => $rate !== null);

        return [
            'from' => $from->toDateString(),
            'to' => $today->toDateString(),
            'working_days' => $workingDays,
            'presence_in_use' => $presenceInUse,
            'journal_rate' => $journalRates->isEmpty() ? null : round((float) $journalRates->avg()),
            'presence_rate' => $presenceRates->isEmpty() ? null : round((float) $presenceRates->avg()),
            // Yang paling perlu perhatian di atas.
            'rows' => $rows->sortBy(fn (array $row) => [$row['journal_rate'] ?? 101, $row['presence_rate'] ?? 101])->values()->all(),
        ];
    }

    /** LM-04: ringkasan keuangan; detailnya di Laporan Keuangan. */
    private function financeSummary(CarbonImmutable $today): array
    {
        $open = Invoice::query()->whereIn('status', ['belum', 'sebagian']);
        $remaining = DB::raw('SUM(amount - discount - paid_amount)');

        $billed = Invoice::query()->where('status', '!=', 'batal')
            ->selectRaw('SUM(amount - discount) as billed, SUM(paid_amount) as paid')
            ->first();
        $billedTotal = (int) ($billed->billed ?? 0);
        $paidTotal = (int) ($billed->paid ?? 0);

        $monthly = Payment::query()
            ->where('status', 'diterima')
            ->whereDate('paid_on', '>=', $today->startOfMonth()->subMonths(5)->toDateString())
            ->get(['amount', 'paid_on'])
            ->groupBy(fn (Payment $payment) => $payment->paid_on->format('Y-m'))
            ->map(fn ($rows) => (int) $rows->sum('amount'));

        return [
            'outstanding' => (int) (clone $open)->value($remaining),
            'overdue' => (int) (clone $open)->whereDate('due_date', '<', $today->toDateString())->value($remaining),
            'overdue_students' => (clone $open)->whereDate('due_date', '<', $today->toDateString())->distinct()->count('student_id'),
            'collected_this_month' => (int) ($monthly[$today->format('Y-m')] ?? 0),
            'pending_verification' => Payment::query()->where('status', 'menunggu')->count(),
            'collection_rate' => $billedTotal > 0 ? round($paidTotal / $billedTotal * 100, 1) : null,
            'months' => collect(range(5, 0))
                ->map(fn (int $back) => $today->startOfMonth()->subMonths($back))
                ->map(fn (CarbonImmutable $month) => ['month' => $month->format('Y-m'), 'total' => (int) ($monthly[$month->format('Y-m')] ?? 0)])
                ->all(),
        ];
    }
}
