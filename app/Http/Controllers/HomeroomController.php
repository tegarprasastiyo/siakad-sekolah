<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\Assignment;
use App\Models\Attendance;
use App\Models\CounselingRecord;
use App\Models\DisciplinaryRecord;
use App\Models\Message;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Submission;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Services\ReportScoreCalculator;
use App\Support\HomeroomScope;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * WK-01, WK-03, WK-04: rekap kelas binaan, siswa berisiko, dan pesan massal ke orang tua.
 */
class HomeroomController extends Controller
{
    /** WK-03: ambang siswa berisiko. */
    private const ABSENCE_THRESHOLD = 3;

    private const BELOW_KKM_THRESHOLD = 3;

    public function index(Request $request): Response
    {
        $user = $request->user();
        $classIds = $this->classIds($user);

        $classes = SchoolClass::with(['major:id,name', 'homeroomTeacher:id,name'])
            ->when($classIds !== null, fn ($query) => $query->whereIn('id', $classIds))
            ->orderBy('name')
            ->get();

        $requested = $request->integer('kelas');
        $class = $requested > 0 ? $classes->firstWhere('id', $requested) : $classes->first();
        abort_if($requested > 0 && $class === null, 403);

        [$from, $to] = $this->period($request);
        $year = AcademicYear::active()->orderByDesc('start_date')->first();

        return Inertia::render('homeroom/index', [
            'classes' => $classes->map(fn (SchoolClass $item) => [
                'value' => $item->id,
                'label' => trim($item->name.' — '.($item->major?->name ?? '')),
            ])->values(),
            'currentClass' => $class ? [
                'id' => $class->id,
                'name' => $class->name,
                'major' => $class->major?->name,
                'homeroom' => $class->homeroomTeacher?->name,
            ] : null,
            'period' => ['from' => $from->toDateString(), 'to' => $to->toDateString()],
            'activeYear' => $year?->name,
            'recap' => $class ? $this->recap($class, $from, $to, $year) : null,
            'canMessage' => $class !== null
                && $user->teacher !== null
                && $user->hasPermissionTo('homeroom.message')
                && HomeroomScope::hasClass($user->teacher, $class->id),
        ]);
    }

    public function messageParents(Request $request, SchoolClass $class): RedirectResponse
    {
        $user = $request->user();
        $teacher = $user->teacher;
        abort_if($teacher === null, 403);
        HomeroomScope::assertClass($teacher, $class->id);

        $data = $request->validate([
            'subject' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string', 'max:5000'],
        ]);

        $recipientIds = User::query()
            ->whereIn('id', DB::table('guardians')
                ->join('student_guardian', 'student_guardian.guardian_id', '=', 'guardians.id')
                ->join('students', 'students.id', '=', 'student_guardian.student_id')
                ->where('students.class_id', $class->id)
                ->where('students.status', 'aktif')
                ->whereNotNull('guardians.user_id')
                ->select('guardians.user_id'))
            ->where('id', '!=', $user->id)
            ->pluck('id');

        if ($recipientIds->isEmpty()) {
            return redirect()->back()->with('error', 'Belum ada akun orang tua yang tertaut ke siswa kelas ini.');
        }

        DB::transaction(function () use ($recipientIds, $data, $user) {
            $now = now();
            Message::insert($recipientIds->map(fn (int $id) => [
                'sender_id' => $user->id,
                'recipient_id' => $id,
                'subject' => $data['subject'],
                'body' => $data['body'],
                'created_at' => $now,
                'updated_at' => $now,
            ])->all());
        });

        ActivityLogger::log('create', "Mengirim pesan massal \"{$data['subject']}\" ke {$recipientIds->count()} orang tua kelas {$class->name}", $class, 'homeroom');

        return redirect()->back()->with('success', "Pesan terkirim ke {$recipientIds->count()} akun orang tua.");
    }

    /** @return array<int, int>|null null = semua kelas */
    private function classIds(User $user): ?array
    {
        if (! $user->hasRole('wali_kelas') || $user->hasRole('kepala_sekolah')) {
            return null;
        }

        $teacher = $user->teacher;

        return $teacher ? HomeroomScope::classIds($teacher) : [];
    }

    /** @return array{0: CarbonImmutable, 1: CarbonImmutable} */
    private function period(Request $request): array
    {
        $parse = function (string $key, CarbonImmutable $fallback) use ($request): CarbonImmutable {
            $value = (string) $request->query($key, '');

            return preg_match('/^\d{4}-\d{2}-\d{2}$/', $value) === 1 ? CarbonImmutable::parse($value) : $fallback;
        };

        $to = $parse('sampai', CarbonImmutable::today());
        $from = $parse('dari', $to->subDays(29));

        return $from->greaterThan($to) ? [$to, $from] : [$from, $to];
    }

    /** @return array<string, mixed> */
    private function recap(SchoolClass $class, CarbonImmutable $from, CarbonImmutable $to, ?AcademicYear $year): array
    {
        $students = Student::active()->where('class_id', $class->id)->orderBy('name')->get(['id', 'name', 'nis', 'gender']);
        $studentIds = $students->pluck('id')->map(fn ($id) => (int) $id)->all();

        $attendance = Attendance::whereIn('student_id', $studentIds)
            ->whereBetween('date', [$from->toDateString(), $to->toDateString()])
            ->selectRaw('student_id, status, COUNT(*) as total')
            ->groupBy('student_id', 'status')
            ->get()
            ->groupBy('student_id');

        $recentAbsences = Attendance::whereIn('student_id', $studentIds)
            ->where('status', 'alpha')
            ->where('date', '>=', CarbonImmutable::today()->subDays(29)->toDateString())
            ->selectRaw('student_id, COUNT(*) as total')
            ->groupBy('student_id')
            ->pluck('total', 'student_id');

        $overdue = Assignment::where('class_id', $class->id)
            ->whereNotNull('due_date')
            ->where('due_date', '<', CarbonImmutable::today()->toDateString())
            ->pluck('id');
        $submitted = Submission::whereIn('assignment_id', $overdue)
            ->whereIn('student_id', $studentIds)
            ->selectRaw('student_id, COUNT(*) as total')
            ->groupBy('student_id')
            ->pluck('total', 'student_id');

        $scores = $year ? ReportScoreCalculator::forStudents($studentIds, $year->id) : ['scores' => [], 'settings' => []];
        $subjects = Subject::whereIn('id', array_keys($scores['settings']))->pluck('name', 'id');

        $points = $year
            ? DisciplinaryRecord::whereIn('student_id', $studentIds)->where('academic_year_id', $year->id)
                ->selectRaw('student_id, SUM(points) as total')->groupBy('student_id')->pluck('total', 'student_id')
            : collect();

        // BK-05: wali kelas hanya melihat bahwa ada pendampingan BK yang berjalan, bukan isinya.
        $inCounseling = CounselingRecord::whereIn('student_id', $studentIds)
            ->where('status', '!=', 'selesai')
            ->distinct()
            ->pluck('student_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $rows = $students->map(function (Student $student) use ($attendance, $recentAbsences, $overdue, $submitted, $scores, $subjects, $points, $inCounseling) {
            $counts = ['hadir' => 0, 'izin' => 0, 'sakit' => 0, 'alpha' => 0];
            foreach ($attendance->get($student->id, collect()) as $row) {
                $counts[$row->status] = (int) $row->total;
            }

            $studentScores = $scores['scores'][$student->id] ?? [];
            $belowKkm = collect($studentScores)
                ->filter(fn (float $score, int $subjectId) => $score < $scores['settings'][$subjectId]['kkm'])
                ->map(fn (float $score, int $subjectId) => ['subject' => $subjects[$subjectId] ?? '—', 'score' => $score])
                ->values();

            $absences30 = (int) ($recentAbsences[$student->id] ?? 0);
            $reasons = [];
            if ($absences30 >= self::ABSENCE_THRESHOLD) {
                $reasons[] = "Alpa {$absences30} hari dalam 30 hari terakhir";
            }
            if ($belowKkm->count() >= self::BELOW_KKM_THRESHOLD) {
                $reasons[] = "{$belowKkm->count()} mapel di bawah KKM";
            }

            $recorded = array_sum($counts);

            return [
                'id' => $student->id,
                'name' => $student->name,
                'nis' => $student->nis,
                'attendance' => $counts,
                'attendance_rate' => $recorded > 0 ? round($counts['hadir'] / $recorded * 100) : null,
                'average' => $studentScores === [] ? null : round(array_sum($studentScores) / count($studentScores), 1),
                'below_kkm' => $belowKkm->all(),
                'overdue_assignments' => max(0, $overdue->count() - (int) ($submitted[$student->id] ?? 0)),
                'discipline_points' => (int) ($points[$student->id] ?? 0),
                'in_counseling' => in_array($student->id, $inCounseling, true),
                'risk_reasons' => $reasons,
            ];
        })->values();

        $subjectAverages = collect($scores['settings'])
            ->map(function (array $setting, int $subjectId) use ($scores, $subjects) {
                $values = collect($scores['scores'])->pluck($subjectId)->filter(fn ($value) => $value !== null);

                return [
                    'subject_id' => $subjectId,
                    'subject' => $subjects[$subjectId] ?? '—',
                    'average' => $values->isEmpty() ? null : round((float) $values->avg(), 1),
                    'kkm' => $setting['kkm'],
                    'below' => $values->filter(fn ($value) => $value < $setting['kkm'])->count(),
                ];
            })
            ->sortBy('subject')
            ->values();

        $rates = $rows->pluck('attendance_rate')->filter(fn ($rate) => $rate !== null);

        return [
            'students' => $rows,
            'subjects' => $subjectAverages,
            'summary' => [
                'students' => $rows->count(),
                'attendance_rate' => $rates->isEmpty() ? null : round((float) $rates->avg()),
                'at_risk' => $rows->filter(fn (array $row) => $row['risk_reasons'] !== [])->count(),
                'overdue' => $rows->sum('overdue_assignments'),
            ],
        ];
    }
}
