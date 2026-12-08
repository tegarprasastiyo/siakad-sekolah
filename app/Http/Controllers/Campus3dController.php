<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\DamageReport;
use App\Models\Room;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\User;
use App\Support\GuardianScope;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Dashboard 3D: tiap kelas digambar sebagai gedung (tinggi = jumlah siswa) yang dikelompokkan
 * per jurusan, warnanya mengikuti metrik terpilih. Hanya agregat per kelas — tanpa nama siswa.
 * Terbuka untuk semua peran; murid & orang tua tidak menerima angka alpa dan pelanggaran per kelas.
 */
class Campus3dController extends Controller
{
    private const WINDOW_DAYS = 30;

    /** Peran yang melihat semua metrik. Selain ini (murid, orang tua) hanya metrik non-sensitif. */
    private const STAFF_ROLES = [
        'kepala_sekolah', 'operator', 'waka', 'waka_kesiswaan', 'guru', 'wali_kelas', 'bk',
        'bendahara', 'tata_usaha', 'kepegawaian', 'bkk', 'kajur', 'pustakawan', 'admin_sistem',
        'ketua_yayasan', 'penjamin_mutu', 'waka_sarpras', 'koor_ekskul',
    ];

    public function index(Request $request): Response
    {
        $user = $request->user();
        $restricted = ! $user->hasAnyRole(self::STAFF_ROLES);
        $ownClassIds = $this->ownClassIds($user);

        $year = AcademicYear::active()->orderByDesc('start_date')->first();
        $yearId = $year?->id ?? 0;
        $from = now()->subDays(self::WINDOW_DAYS - 1)->toDateString();

        $students = Student::active()->select('class_id')->selectRaw('COUNT(*) as total')->groupBy('class_id')->pluck('total', 'class_id');

        $attendance = Attendance::query()
            ->where('date', '>=', $from)
            ->select('class_id')
            ->selectRaw('COUNT(*) as total')
            ->selectRaw("SUM(CASE WHEN status = 'hadir' THEN 1 ELSE 0 END) as hadir")
            ->selectRaw("SUM(CASE WHEN status = 'alpha' THEN 1 ELSE 0 END) as alpha")
            ->groupBy('class_id')
            ->get()
            ->keyBy('class_id');

        $perClass = fn (string $table) => DB::table($table)
            ->join('students', 'students.id', '=', "{$table}.student_id")
            ->where("{$table}.academic_year_id", $yearId)
            ->select('students.class_id')->selectRaw('COUNT(*) as total')->groupBy('students.class_id')
            ->pluck('total', 'class_id');

        $discipline = $perClass('disciplinary_records');
        $achievements = $perClass('student_achievements');
        $ekskul = DB::table('extracurricular_members')
            ->join('students', 'students.id', '=', 'extracurricular_members.student_id')
            ->where('extracurricular_members.academic_year_id', $yearId)
            ->select('students.class_id')->selectRaw('COUNT(DISTINCT extracurricular_members.student_id) as total')->groupBy('students.class_id')
            ->pluck('total', 'class_id');

        $classes = SchoolClass::query()
            ->with('major:id,code,name')
            ->orderBy('name')
            ->get(['id', 'name', 'major_id'])
            ->filter(fn (SchoolClass $class) => (int) ($students[$class->id] ?? 0) > 0)
            ->map(function (SchoolClass $class) use ($students, $attendance, $discipline, $achievements, $ekskul, $restricted) {
                $count = (int) ($students[$class->id] ?? 0);
                $row = $attendance[$class->id] ?? null;
                $total = (int) ($row->total ?? 0);

                return [
                    'id' => $class->id,
                    'name' => $class->name,
                    'grade' => self::grade($class->name),
                    'major' => $class->major?->code ?? '—',
                    'major_name' => $class->major?->name ?? 'Tanpa jurusan',
                    'students' => $count,
                    'attendance_rate' => $total > 0 ? round(((int) $row->hadir / $total) * 100, 1) : null,
                    'alpha' => $restricted ? null : (int) ($row->alpha ?? 0),
                    'discipline' => $restricted ? null : (int) ($discipline[$class->id] ?? 0),
                    'achievements' => (int) ($achievements[$class->id] ?? 0),
                    'ekskul_rate' => round(((int) ($ekskul[$class->id] ?? 0) / $count) * 100, 1),
                ];
            })
            ->values();

        $openDamage = DamageReport::query()
            ->whereNotNull('room_id')
            ->whereIn('status', ['dilaporkan', 'diproses'])
            ->select('room_id')->selectRaw('COUNT(*) as total')->groupBy('room_id')
            ->pluck('total', 'room_id');

        $rooms = Room::query()->orderBy('building')->orderBy('code')->get(['id', 'code', 'name', 'type', 'building', 'capacity', 'condition'])
            ->map(fn (Room $room) => [
                ...$room->only(['id', 'code', 'name', 'type', 'capacity', 'condition']),
                'building' => $room->building ?: 'Lainnya',
                'open_damage' => (int) ($openDamage[$room->id] ?? 0),
            ]);

        return Inertia::render('management/campus-3d', [
            'activeYear' => $year ? trim("{$year->name} {$year->semester}") : null,
            'windowDays' => self::WINDOW_DAYS,
            'classes' => $classes,
            'restricted' => $restricted,
            'ownClassIds' => $ownClassIds,
            'rooms' => $rooms,
        ]);
    }

    /** Kelas milik murid sendiri atau anak-anak orang tua, untuk disorot. @return array<int, int> */
    private function ownClassIds(User $user): array
    {
        $ids = [];
        if ($user->student?->class_id) {
            $ids[] = (int) $user->student->class_id;
        }
        if ($user->hasRole('orang_tua')) {
            $ids = array_merge($ids, Student::whereIn('id', GuardianScope::studentIds($user))->pluck('class_id')->filter()->map(fn ($id) => (int) $id)->all());
        }

        return array_values(array_unique($ids));
    }

    /** Tingkat dari nama kelas: "X ...", "XI ...", "XII ..." atau angka 10–12. */
    private static function grade(string $name): ?int
    {
        if (preg_match('/^\s*(XII|XI|X|1[0-3])\b/i', $name, $match) !== 1) {
            return null;
        }

        return match (strtoupper($match[1])) {
            'X' => 10,
            'XI' => 11,
            'XII' => 12,
            default => (int) $match[1],
        };
    }
}
