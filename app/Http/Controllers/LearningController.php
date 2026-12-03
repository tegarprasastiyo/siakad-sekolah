<?php

namespace App\Http\Controllers;

use App\Models\Assignment;
use App\Models\Material;
use App\Models\Schedule;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Submission;
use App\Models\Teacher;
use App\Models\User;
use App\Support\HomeroomScope;
use App\Support\TeacherScope;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LearningController extends Controller
{
    private const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

    private const DAY_KEYS = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];

    private const MONTH_NAMES = [
        1 => 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
    ];

    private const SUBMISSION_COLUMNS = ['id', 'content', 'file_path', 'score', 'feedback', 'submitted_at'];

    public function index(Request $request): Response
    {
        $user = $request->user();
        $today = $this->todayInfo();

        if ($user !== null) {
            $student = Student::where('user_id', $user->id)->first();

            if ($student !== null) {
                return $this->studentDashboard($student, $today);
            }

            $teacher = Teacher::where('user_id', $user->id)->first();

            if ($teacher !== null) {
                $isWaliKelas = $user->hasRole('wali_kelas') && ! $user->hasRole('guru');

                return $this->teacherDashboard($teacher, $today, $isWaliKelas);
            }

            abort_if($user->hasRole('wali_kelas'), 403);
        }

        return $this->overviewDashboard($user, $today);
    }

    public function tasks(Request $request): Response
    {
        $user = $request->user();

        if ($user === null) {
            abort(403);
        }

        $student = Student::where('user_id', $user->id)->first();

        if ($student !== null) {
            $paginator = Assignment::with(['subject', 'teacher', 'schoolClass.major'])
                ->where('class_id', $student->class_id)
                ->with(['submissions' => fn ($query) => $query->where('student_id', $student->id)])
                ->latest()
                ->paginate(15)
                ->withQueryString();

            $paginator->through(function (Assignment $assignment): Assignment {
                $assignment->setAttribute(
                    'my_submission',
                    $assignment->submissions->first()?->only(self::SUBMISSION_COLUMNS),
                );

                return $assignment;
            });

            return Inertia::render('learn/tugas', [
                'mode' => 'student',
                'assignments' => $paginator,
            ]);
        }

        $teacher = Teacher::where('user_id', $user->id)->first();

        if ($teacher !== null) {
            $assignments = Assignment::with(['subject', 'schoolClass.major'])
                ->withCount('submissions');
            if ($user->hasRole('wali_kelas') && ! $user->hasRole('guru')) {
                $assignments->whereIn('class_id', HomeroomScope::classIds($teacher));
            } else {
                $assignments->where('teacher_id', $teacher->id);
                TeacherScope::constrainToTeachingPairs($assignments, $teacher);
            }
            $assignments->latest();
            $assignments = $assignments->paginate(15)->withQueryString();

            return Inertia::render('learn/tugas', [
                'mode' => 'teacher',
                'assignments' => $assignments,
            ]);
        }

        abort(403);
    }

    public function materials(Request $request): Response
    {
        $user = $request->user();

        if ($user === null) {
            abort(403);
        }

        $query = Material::with(['subject', 'teacher', 'schoolClass.major'])->latest();

        $mode = 'all';

        $student = Student::where('user_id', $user->id)->first();

        if ($student !== null) {
            $mode = 'student';
            $query->where(fn ($builder) => $builder
                ->where('class_id', $student->class_id)
                ->orWhereNull('class_id'));
        } else {
            $teacher = Teacher::where('user_id', $user->id)->first();

            if ($teacher !== null) {
                if ($user->hasRole('wali_kelas') && ! $user->hasRole('guru')) {
                    $mode = 'teacher';
                    $query->whereIn('class_id', HomeroomScope::classIds($teacher))
                        ->whereNotNull('class_id');
                } else {
                    $mode = 'teacher';
                    $query->where('teacher_id', $teacher->id)->whereNotNull('class_id');
                    TeacherScope::constrainToTeachingPairs($query, $teacher);
                }
            } elseif ($user->hasRole('wali_kelas')) {
                abort(403);
            }
        }

        return Inertia::render('learn/materi', [
            'mode' => $mode,
            'materials' => $query->paginate(12)->withQueryString(),
        ]);
    }

    /**
     * @param  array{date: string, day: string, label: string}  $today
     */
    private function studentDashboard(Student $student, array $today): Response
    {
        $classId = $student->class_id;

        $schedules = Schedule::with(['subject', 'teacher'])
            ->where('class_id', $classId)
            ->where('day', $today['day'])
            ->orderBy('start_time')
            ->get();

        $assignments = Assignment::with(['subject', 'teacher', 'schoolClass.major'])
            ->where('class_id', $classId)
            ->with(['submissions' => fn ($query) => $query->where('student_id', $student->id)])
            ->latest()
            ->take(5)
            ->get();

        $assignments->each(function (Assignment $assignment): void {
            $assignment->setAttribute(
                'my_submission',
                $assignment->submissions->first()?->only(self::SUBMISSION_COLUMNS),
            );
        });

        $materials = Material::with(['subject', 'teacher', 'schoolClass.major'])
            ->where(fn ($builder) => $builder
                ->where('class_id', $classId)
                ->orWhereNull('class_id'))
            ->latest()
            ->take(5)
            ->get();

        $totalAssignments = Assignment::where('class_id', $classId)->count();

        $submitted = Submission::query()
            ->where('student_id', $student->id)
            ->whereHas('assignment', fn ($query) => $query->where('class_id', $classId))
            ->count();

        $attendance = fn (string $status): int => $student->attendances()
            ->whereYear('date', now()->year)
            ->whereMonth('date', now()->month)
            ->where('status', $status)
            ->count();

        $average = $student->grades()->avg('score');

        return Inertia::render('learn/index', [
            'role' => 'student',
            'today' => $today,
            'student' => [
                'name' => $student->name,
                'class_name' => SchoolClass::whereKey($classId)->value('name'),
                'summary' => [
                    'subjects' => Schedule::where('class_id', $classId)
                        ->distinct('subject_id')
                        ->count('subject_id'),
                    'pending_assignments' => max(0, $totalAssignments - $submitted),
                    'average_grade' => $average !== null ? round((float) $average, 1) : null,
                    'attendance' => [
                        'hadir' => $attendance('hadir'),
                        'izin' => $attendance('izin'),
                        'sakit' => $attendance('sakit'),
                        'alpha' => $attendance('alpha'),
                    ],
                ],
            ],
            'schedules' => $schedules,
            'assignments' => $assignments,
            'materials' => $materials,
        ]);
    }

    /**
     * @param  array{date: string, day: string, label: string}  $today
     */
    private function teacherDashboard(Teacher $teacher, array $today, bool $homeroomOnly = false): Response
    {
        $classIds = $homeroomOnly
            ? HomeroomScope::classIds($teacher)
            : TeacherScope::classIds($teacher);

        $schedules = Schedule::with(['schoolClass.major', 'subject'])
            ->whereIn('class_id', $classIds)
            ->when(! $homeroomOnly, fn ($query) => $query->where('teacher_id', $teacher->id))
            ->where('day', $today['day'])
            ->orderBy('start_time')
            ->get();

        $submissions = Submission::with(['student:id,name,nis', 'assignment.subject'])
            ->whereHas('assignment', function ($query) use ($teacher, $classIds, $homeroomOnly) {
                if ($homeroomOnly) {
                    $query->whereIn('class_id', $classIds);
                } else {
                    $query->where('teacher_id', $teacher->id);
                    TeacherScope::constrainToTeachingPairs($query, $teacher);
                }
            })
            ->latest('submitted_at')
            ->take(5)
            ->get();

        $teacherAssignments = Assignment::query();
        if ($homeroomOnly) {
            $teacherAssignments->whereIn('class_id', $classIds);
        } else {
            $teacherAssignments->where('teacher_id', $teacher->id);
            TeacherScope::constrainToTeachingPairs($teacherAssignments, $teacher);
        }

        return Inertia::render('learn/index', [
            'role' => 'teacher',
            'today' => $today,
            'teacher' => [
                'name' => $teacher->name,
                'classes' => $homeroomOnly
                    ? count($classIds)
                    : Schedule::where('teacher_id', $teacher->id)->distinct('class_id')->count('class_id'),
                'assignments' => $teacherAssignments->count(),
                'ungraded' => Submission::query()
                    ->whereNull('score')
                    ->whereHas('assignment', function ($query) use ($teacher, $classIds, $homeroomOnly) {
                        if ($homeroomOnly) {
                            $query->whereIn('class_id', $classIds);
                        } else {
                            $query->where('teacher_id', $teacher->id);
                            TeacherScope::constrainToTeachingPairs($query, $teacher);
                        }
                    })
                    ->count(),
            ],
            'schedules' => $schedules,
            'submissions' => $submissions,
        ]);
    }

    /**
     * @param  array{date: string, day: string, label: string}  $today
     */
    private function overviewDashboard(?User $user, array $today): Response
    {
        return Inertia::render('learn/index', [
            'role' => 'staff',
            'today' => $today,
            'stats' => [
                ['label' => 'Peserta Didik', 'value' => Student::where('status', 'aktif')->count(), 'key' => 'students'],
                ['label' => 'Guru', 'value' => Teacher::where('status', 'aktif')->count(), 'key' => 'teachers'],
                ['label' => 'Kelas', 'value' => SchoolClass::count(), 'key' => 'classes'],
                ['label' => 'Mata Pelajaran', 'value' => Subject::count(), 'key' => 'subjects'],
            ],
            'can' => [
                'students' => $user?->hasPermissionTo('students.view') ?? false,
                'schedules' => $user?->hasPermissionTo('schedules.view') ?? false,
                'materials' => $user?->hasPermissionTo('materials.view') ?? false,
            ],
        ]);
    }

    /**
     * @return array{date: string, day: string, label: string}
     */
    private function todayInfo(): array
    {
        $now = now();

        return [
            'date' => $now->toDateString(),
            'day' => self::DAY_KEYS[$now->dayOfWeek],
            'label' => self::DAY_NAMES[$now->dayOfWeek].', '.$now->day.' '.self::MONTH_NAMES[$now->month].' '.$now->year,
        ];
    }
}
