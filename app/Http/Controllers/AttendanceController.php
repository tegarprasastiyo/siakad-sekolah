<?php

namespace App\Http\Controllers;

use App\Models\Attendance;
use App\Models\CalendarEvent;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Notifications\StudentMarkedAbsent;
use App\Services\ActivityLogger;
use App\Support\CounselingScope;
use App\Support\HomeroomScope;
use App\Support\TeacherScope;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AttendanceController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        if ($student = $user?->student) {
            return $this->mine($student);
        }

        if ($guardian = $user?->guardian) {
            return $this->children($guardian, $request);
        }

        // Waka kesiswaan memantau kehadiran seluruh kelas walau juga mengajar.
        $schoolWide = $user?->hasRole('waka_kesiswaan') ?? false;
        $isGuru = ! $schoolWide && ($user?->hasRole('guru') ?? false);
        $isWaliKelas = ! $schoolWide && ($user?->hasRole('wali_kelas') ?? false);
        $isBk = ! $schoolWide && ($user?->hasRole('bk') ?? false);
        $isClassScoped = $isGuru || $isWaliKelas || $isBk;
        $teacher = $isClassScoped ? $user?->teacher : null;
        abort_if($isClassScoped && $teacher === null, 403);
        $studentIds = $isBk && $teacher !== null ? CounselingScope::studentIds($teacher) : [];
        $classIds = $teacher === null
            ? []
            : ($isGuru
                ? TeacherScope::classIds($teacher)
                : ($isWaliKelas ? HomeroomScope::classIds($teacher) : CounselingScope::classIds($teacher)));

        $classes = SchoolClass::query()
            ->when($isClassScoped, fn ($query) => $query->whereIn('id', $classIds))
            ->with('major')->get()
            ->map(fn (SchoolClass $class) => [
                'id' => $class->id,
                'label' => "{$class->name} — {$class->major?->name}",
            ]);

        $classId = (int) ($request->query('class_id') ?: ($classes->first()['id'] ?? 0));
        if ($isClassScoped && $classId > 0) {
            if ($isGuru) {
                TeacherScope::assertClass($teacher, $classId);
            } elseif ($isWaliKelas) {
                HomeroomScope::assertClass($teacher, $classId);
            } else {
                abort_unless(in_array($classId, $classIds, true), 403);
            }
        }
        $date = (string) ($request->query('date') ?: now()->toDateString());

        $students = Student::active()
            ->where('class_id', $classId)
            ->when($isBk, fn ($query) => $query->whereIn('id', $studentIds))
            ->orderBy('name')
            ->get(['id', 'nis', 'name', 'gender']);

        $existing = Attendance::where('class_id', $classId)
            ->where('date', $date)
            ->when($isBk, fn ($query) => $query->whereIn('student_id', $studentIds))
            ->get()
            ->keyBy('student_id');

        $rows = $students->map(fn (Student $student) => [
            'id' => $student->id,
            'nis' => $student->nis,
            'name' => $student->name,
            'gender' => $student->gender,
            'status' => $existing[$student->id]?->status ?? '',
            'note' => $existing[$student->id]?->note ?? '',
        ]);

        $summary = [
            'hadir' => $rows->where('status', 'hadir')->count(),
            'izin' => $rows->where('status', 'izin')->count(),
            'sakit' => $rows->where('status', 'sakit')->count(),
            'alpha' => $rows->where('status', 'alpha')->count(),
            'belum' => $rows->where('status', '')->count(),
        ];

        return Inertia::render('attendances/index', [
            'mode' => 'entry',
            'classes' => $classes,
            'classId' => $classId,
            'date' => $date,
            'students' => $rows,
            'summary' => $summary,
            'can' => [
                'create' => $user?->hasPermissionTo('attendances.create') ?? false,
                'delete' => $user?->hasPermissionTo('attendances.delete') ?? false,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'class_id' => ['required', 'exists:classes,id'],
            'date' => ['required', 'date'],
            'records' => ['array'],
            'records.*.student_id' => ['required', 'integer', Rule::exists('students', 'id')->where('class_id', $request->input('class_id'))],
            'records.*.status' => ['required', Rule::in(['hadir', 'izin', 'sakit', 'alpha'])],
            'records.*.note' => ['nullable', 'string', 'max:255'],
        ]);

        $user = $request->user();
        $isGuru = $user?->hasRole('guru') ?? false;
        $isWaliKelas = $user?->hasRole('wali_kelas') ?? false;
        $teacher = ($isGuru || $isWaliKelas) ? $user?->teacher : null;
        abort_if(($isGuru || $isWaliKelas) && $teacher === null, 403);
        if ($isGuru) {
            TeacherScope::assertClass($teacher, (int) $data['class_id']);
        } elseif ($isWaliKelas) {
            HomeroomScope::assertClass($teacher, (int) $data['class_id']);
        }

        $rows = collect($data['records'] ?? [])->map(fn (array $record) => [
            'student_id' => $record['student_id'],
            'class_id' => $data['class_id'],
            'date' => $data['date'],
            'status' => $record['status'],
            'note' => $record['note'] ?? null,
            'recorded_by' => $request->user()?->id,
        ])->all();

        // KAL-03: hari libur di kalender tidak dihitung sebagai hari presensi.
        if (CalendarEvent::isHolidayFor((int) $data['class_id'], CarbonImmutable::parse($data['date'])->toDateString())) {
            return redirect()->back()->withErrors(['date' => 'Tanggal ini tercatat sebagai hari libur di kalender akademik.']);
        }

        $class = SchoolClass::find($data['class_id']);
        $newlyAbsent = $this->newlyAbsentStudentIds($rows, $data['date']);

        if ($rows !== []) {
            Attendance::upsert($rows, ['student_id', 'date'], ['class_id', 'status', 'note', 'recorded_by']);
        }

        $this->notifyGuardians($newlyAbsent, CarbonImmutable::parse($data['date']), $class?->name);

        $count = count($rows);

        ActivityLogger::log('create', "Mengisi presensi {$class?->name} tanggal {$data['date']} ({$count} siswa)", null, 'attendances');

        return redirect()->back()->with('success', "Presensi {$class?->name} tersimpan ({$count} siswa).");
    }

    /**
     * Siswa yang di simpanan ini berstatus alpa tetapi sebelumnya belum alpa pada tanggal itu.
     *
     * @param  array<int, array<string, mixed>>  $rows
     * @return array<int, int>
     */
    private function newlyAbsentStudentIds(array $rows, string $date): array
    {
        $absentIds = collect($rows)->where('status', 'alpha')->pluck('student_id')->map(fn ($id) => (int) $id);

        if ($absentIds->isEmpty()) {
            return [];
        }

        $alreadyAbsent = Attendance::whereIn('student_id', $absentIds)
            ->whereDate('date', $date)
            ->where('status', 'alpha')
            ->pluck('student_id')
            ->map(fn ($id) => (int) $id);

        return $absentIds->diff($alreadyAbsent)->values()->all();
    }

    /** @param  array<int, int>  $studentIds */
    private function notifyGuardians(array $studentIds, CarbonImmutable $date, ?string $className): void
    {
        if ($studentIds === []) {
            return;
        }

        Student::with('guardians.user')->whereIn('id', $studentIds)->get()->each(function (Student $student) use ($date, $className) {
            $users = $student->guardians->pluck('user')->filter()->unique('id');

            if ($users->isNotEmpty()) {
                Notification::send($users, new StudentMarkedAbsent($student, $date, $className));
            }
        });
    }

    public function destroy(Request $request, Attendance $attendance)
    {
        $user = $request->user();
        $isGuru = $user?->hasRole('guru') ?? false;
        $isWaliKelas = $user?->hasRole('wali_kelas') ?? false;
        $teacher = ($isGuru || $isWaliKelas) ? $user?->teacher : null;
        abort_if(($isGuru || $isWaliKelas) && $teacher === null, 403);
        if ($isGuru) {
            TeacherScope::assertClass($teacher, (int) $attendance->class_id);
        } elseif ($isWaliKelas) {
            HomeroomScope::assertClass($teacher, (int) $attendance->class_id);
        }

        $attendance->delete();

        ActivityLogger::log('delete', "Menghapus presensi siswa #{$attendance->student_id} tanggal {$attendance->date->toDateString()}", null, 'attendances');

        return redirect()->back()->with('success', 'Data presensi dihapus.');
    }

    private function mine(Student $student): Response
    {
        return Inertia::render('attendances/index', [
            'mode' => 'mine',
            'myAttendance' => $student->attendances()
                ->with('schoolClass')
                ->latest('date')
                ->limit(60)
                ->get()
                ->map(fn (Attendance $attendance) => [
                    'id' => $attendance->id,
                    'date' => $attendance->date->toDateString(),
                    'status' => $attendance->status,
                    'note' => $attendance->note,
                    'class_name' => $attendance->schoolClass?->name,
                ]),
        ]);
    }

    private function children($guardian, Request $request): Response
    {
        $children = $guardian->students()->active()->get(['students.id', 'students.name', 'students.nis', 'students.class_id']);

        $month = (string) ($request->query('month') ?: now()->format('Y-m'));

        $rows = [];

        foreach ($children as $child) {
            $records = $child->attendances()
                ->where('date', 'like', "{$month}%")
                ->get();

            $rows[] = [
                'id' => $child->id,
                'name' => $child->name,
                'nis' => $child->nis,
                'counts' => [
                    'hadir' => $records->where('status', 'hadir')->count(),
                    'izin' => $records->where('status', 'izin')->count(),
                    'sakit' => $records->where('status', 'sakit')->count(),
                    'alpha' => $records->where('status', 'alpha')->count(),
                ],
                'total' => $records->count(),
            ];
        }

        return Inertia::render('attendances/index', [
            'mode' => 'children',
            'children' => $rows,
            'month' => $month,
        ]);
    }
}
