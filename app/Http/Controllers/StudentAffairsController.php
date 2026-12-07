<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use App\Models\DisciplinaryRecord;
use App\Models\ExtracurricularMember;
use App\Models\Scholarship;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\StudentAchievement;
use App\Support\StudentAffairs;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Rekap kesiswaan untuk Waka Kesiswaan & kepala sekolah: kehadiran 30 hari terakhir,
 * peringatan dini (alpa berulang), kedisiplinan, partisipasi ekskul, prestasi, dan beasiswa.
 */
class StudentAffairsController extends Controller
{
    private const ALPHA_WARNING = 3;

    public function index(Request $request): Response
    {
        $year = StudentAffairs::activeYear();
        $yearId = $year?->id ?? 0;
        $from = now()->subDays(29)->startOfDay();

        $activeStudents = Student::active()->count();

        $attendance = Attendance::query()
            ->where('date', '>=', $from->toDateString())
            ->select('status')->selectRaw('COUNT(*) as total')->groupBy('status')
            ->pluck('total', 'status');

        $alphaByStudent = Attendance::query()
            ->where('date', '>=', $from->toDateString())
            ->where('status', 'alpha')
            ->select('student_id')->selectRaw('COUNT(*) as total')->groupBy('student_id')
            ->pluck('total', 'student_id');

        $pointsByStudent = DisciplinaryRecord::query()
            ->where('academic_year_id', $yearId)
            ->select('student_id')->selectRaw('SUM(points) as total')->groupBy('student_id')
            ->pluck('total', 'student_id');

        $warningIds = $alphaByStudent->filter(fn ($total) => $total >= self::ALPHA_WARNING)->sortDesc()->keys()->take(15);
        $topPointIds = $pointsByStudent->sortDesc()->keys()->take(10);

        $students = Student::query()
            ->with('schoolClass:id,name')
            ->whereIn('id', $warningIds->merge($topPointIds)->unique())
            ->get(['id', 'name', 'nis', 'class_id'])
            ->keyBy('id');

        $describe = fn (int $id) => [
            'id' => $id,
            'name' => $students->get($id)?->name,
            'nis' => $students->get($id)?->nis,
            'class_name' => $students->get($id)?->schoolClass?->name,
            'alpha' => (int) ($alphaByStudent[$id] ?? 0),
            'points' => (int) ($pointsByStudent[$id] ?? 0),
        ];

        $participants = ExtracurricularMember::query()->where('academic_year_id', $yearId)->distinct()->count('student_id');

        $achievementLevels = StudentAchievement::query()->where('academic_year_id', $yearId)
            ->select('level')->selectRaw('COUNT(*) as total')->groupBy('level')->pluck('total', 'level');

        $scholarshipStatus = Scholarship::query()->where('academic_year_id', $yearId)
            ->select('status')->selectRaw('COUNT(*) as total')->groupBy('status')->pluck('total', 'status');

        return Inertia::render('student-affairs/index', [
            'activeYear' => $year ? trim("{$year->name} {$year->semester}") : null,
            'period' => ['from' => $from->toDateString(), 'to' => now()->toDateString()],
            'alphaWarning' => self::ALPHA_WARNING,
            'stats' => [
                'active_students' => $activeStudents,
                'attendance' => collect(['hadir', 'sakit', 'izin', 'alpha'])->mapWithKeys(fn ($status) => [$status => (int) ($attendance[$status] ?? 0)]),
                'discipline_records' => DisciplinaryRecord::query()->where('academic_year_id', $yearId)->count(),
                'discipline_students' => $pointsByStudent->count(),
                'ekskul_participants' => $participants,
                'achievements' => (int) $achievementLevels->sum(),
                'scholarships_active' => (int) (($scholarshipStatus['ditetapkan'] ?? 0) + ($scholarshipStatus['dicairkan'] ?? 0)),
                'scholarships_proposed' => (int) ($scholarshipStatus['diusulkan'] ?? 0),
            ],
            'achievementLevels' => collect(StudentAchievement::LEVELS)
                ->map(fn ($label, $key) => ['key' => $key, 'label' => $label, 'total' => (int) ($achievementLevels[$key] ?? 0)])
                ->values(),
            'warnings' => $warningIds->map(fn ($id) => $describe((int) $id))->values(),
            'topPoints' => $topPointIds->map(fn ($id) => $describe((int) $id))->values(),
            'classes' => $this->classSummary($yearId, $from->toDateString()),
        ]);
    }

    /** @return array<int, array<string, mixed>> */
    private function classSummary(int $yearId, string $from): array
    {
        $studentCounts = Student::active()->select('class_id')->selectRaw('COUNT(*) as total')->groupBy('class_id')->pluck('total', 'class_id');

        $attendance = Attendance::query()
            ->where('date', '>=', $from)
            ->select('class_id')
            ->selectRaw("SUM(CASE WHEN status = 'hadir' THEN 1 ELSE 0 END) as hadir")
            ->selectRaw('COUNT(*) as total')
            ->selectRaw("SUM(CASE WHEN status = 'alpha' THEN 1 ELSE 0 END) as alpha")
            ->groupBy('class_id')
            ->get()
            ->keyBy('class_id');

        $discipline = DB::table('disciplinary_records')
            ->join('students', 'students.id', '=', 'disciplinary_records.student_id')
            ->where('disciplinary_records.academic_year_id', $yearId)
            ->select('students.class_id')->selectRaw('COUNT(*) as total')->groupBy('students.class_id')
            ->pluck('total', 'class_id');

        $achievements = DB::table('student_achievements')
            ->join('students', 'students.id', '=', 'student_achievements.student_id')
            ->where('student_achievements.academic_year_id', $yearId)
            ->select('students.class_id')->selectRaw('COUNT(*) as total')->groupBy('students.class_id')
            ->pluck('total', 'class_id');

        return SchoolClass::query()->orderBy('name')->get(['id', 'name'])
            ->map(function (SchoolClass $class) use ($studentCounts, $attendance, $discipline, $achievements) {
                $row = $attendance[$class->id] ?? null;
                $total = (int) ($row->total ?? 0);

                return [
                    'id' => $class->id,
                    'name' => $class->name,
                    'students' => (int) ($studentCounts[$class->id] ?? 0),
                    'attendance_rate' => $total > 0 ? round(((int) $row->hadir / $total) * 100, 1) : null,
                    'alpha' => (int) ($row->alpha ?? 0),
                    'discipline' => (int) ($discipline[$class->id] ?? 0),
                    'achievements' => (int) ($achievements[$class->id] ?? 0),
                ];
            })
            ->filter(fn (array $row) => $row['students'] > 0)
            ->values()
            ->all();
    }
}
