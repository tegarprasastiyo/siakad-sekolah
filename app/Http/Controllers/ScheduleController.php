<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\Schedule;
use App\Models\SchoolClass;
use App\Models\Subject;
use App\Models\Teacher;
use App\Support\HomeroomScope;
use App\Support\TeacherScope;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ScheduleController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $isMurid = $user?->hasRole('murid') ?? false;
        $isOrangTua = ! $isMurid && ($user?->hasRole('orang_tua') ?? false);
        $isGuru = ! $isMurid && ! $isOrangTua && ($user?->hasRole('guru') ?? false);
        $isWaliKelas = ! $isMurid && ! $isOrangTua && ($user?->hasRole('wali_kelas') ?? false);
        $isTeacherScoped = $isGuru || $isWaliKelas;
        $isStudentScoped = $isMurid || $isOrangTua;
        $isClassScoped = $isTeacherScoped || $isStudentScoped;
        $student = $isMurid ? $user?->student : null;
        $guardian = $isOrangTua ? $user?->guardian : null;
        $teacher = $isTeacherScoped ? $user?->teacher : null;
        abort_if($isTeacherScoped && $teacher === null, 403);
        abort_if($isMurid && $student === null, 403);
        abort_if($isOrangTua && $guardian === null, 403);
        $classIds = $isMurid
            ? ($student->status === 'aktif' && $student->class_id !== null ? [(int) $student->class_id] : [])
            : ($isOrangTua
                ? $guardian->students()
                    ->where('students.status', 'aktif')
                    ->whereNotNull('students.class_id')
                    ->pluck('students.class_id')
                    ->unique()
                    ->map(fn ($id) => (int) $id)
                    ->values()
                    ->all()
                : ($teacher === null
                    ? []
                    : ($isGuru ? TeacherScope::classIds($teacher) : HomeroomScope::classIds($teacher))));

        $query = Schedule::query()
            ->with($isStudentScoped
                ? [
                    'schoolClass:id,name,major_id',
                    'schoolClass.major:id,code,name',
                    'subject:id,code,name',
                    'teacher:id,name',
                ]
                : ['schoolClass.major', 'subject', 'teacher'])
            ->orderByRaw("FIELD(day, 'senin','selasa','rabu','kamis','jumat','sabtu')")
            ->orderBy('start_time');

        if ($isStudentScoped) {
            $query->whereIn('class_id', $classIds);
        } elseif ($isGuru) {
            $query->where('teacher_id', $teacher->id);
        } elseif ($isWaliKelas) {
            $query->whereIn('class_id', $classIds);
        }

        if ($classId = $request->query('class_id')) {
            if ($isStudentScoped) {
                abort_unless(in_array((int) $classId, $classIds, true), 403);
            } elseif ($isGuru) {
                TeacherScope::assertClass($teacher, (int) $classId);
            } elseif ($isWaliKelas) {
                HomeroomScope::assertClass($teacher, (int) $classId);
            }
            $query->where('class_id', $classId);
        }

        if ($day = $request->query('day')) {
            $query->where('day', $day);
        }

        $teacherId = $request->query('teacher_id');
        if ($isGuru && $teacherId !== null) {
            abort_unless((int) $teacherId === (int) $teacher->id, 403);
        }
        if ($isStudentScoped && $teacherId !== null) {
            abort_unless(
                Schedule::query()->whereIn('class_id', $classIds)->where('teacher_id', $teacherId)->exists(),
                403,
            );
        }
        if ($teacherId) {
            $query->where('teacher_id', $teacherId);
        }

        $classOptions = SchoolClass::query()
            ->when($isClassScoped, fn ($query) => $query->whereIn('id', $classIds))
            ->with('major')->get()
            ->map(fn (SchoolClass $class) => [
                'id' => $class->id,
                'label' => "{$class->name} — {$class->major?->name}",
            ]);

        return Inertia::render('master/schedules', [
            'schedules' => $query->paginate(15)->withQueryString(),
            'filters' => [
                'class_id' => (string) ($classId ?? ''),
                'day' => (string) ($day ?? ''),
                'teacher_id' => (string) ($teacherId ?? ''),
            ],
            'classes' => $classOptions,
            'subjects' => Subject::query()
                ->when($isStudentScoped, fn ($query) => $query->whereIn(
                    'id',
                    Schedule::query()->whereIn('class_id', $classIds)->select('subject_id'),
                ))
                ->when($isGuru, fn ($query) => $query->whereIn('id', TeacherScope::subjectIds($teacher)))
                ->when($isWaliKelas && ! $isGuru, fn ($query) => $query->whereIn(
                    'id',
                    Schedule::query()->whereIn('class_id', $classIds)->select('subject_id'),
                ))
                ->orderBy('name')->get(['id', 'code', 'name'])
                ->map(fn (Subject $subject) => [
                    'id' => $subject->id,
                    'label' => "{$subject->code} — {$subject->name}",
                ]),
            'teachers' => Teacher::query()
                ->when($isStudentScoped, fn ($query) => $query->whereIn(
                    'id',
                    Schedule::query()->whereIn('class_id', $classIds)->select('teacher_id'),
                ))
                ->when($isGuru, fn ($query) => $query->whereKey($teacher->id))
                ->when($isWaliKelas && ! $isGuru, fn ($query) => $query->whereIn(
                    'id',
                    Schedule::query()->whereIn('class_id', $classIds)->select('teacher_id'),
                ))
                ->when(! $isClassScoped, fn ($query) => $query->where('status', 'aktif'))
                ->orderBy('name')->get(['id', 'name'])
                ->map(fn (Teacher $teacher) => [
                    'id' => $teacher->id,
                    'label' => $teacher->name,
                ]),
            'academicYears' => AcademicYear::query()
                ->when($isClassScoped, fn ($query) => $query->whereIn(
                    'id',
                    SchoolClass::query()->whereIn('id', $classIds)->select('academic_year_id'),
                ))
                ->orderByDesc('name')->get(['id', 'name'])
                ->map(fn (AcademicYear $year) => [
                    'id' => $year->id,
                    'label' => $year->name,
                ]),
            'dayOptions' => [
                ['value' => 'senin', 'label' => 'Senin'],
                ['value' => 'selasa', 'label' => 'Selasa'],
                ['value' => 'rabu', 'label' => 'Rabu'],
                ['value' => 'kamis', 'label' => 'Kamis'],
                ['value' => 'jumat', 'label' => 'Jumat'],
                ['value' => 'sabtu', 'label' => 'Sabtu'],
            ],
            'isTeacher' => $isGuru,
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);

        $schedule = Schedule::create($data);

        ActivityLogger::log('create', "Menambahkan jadwal {$schedule->schoolClass?->name} {$schedule->day} {$schedule->start_time}", $schedule, 'schedules');

        return redirect()->back()->with('success', 'Jadwal berhasil ditambahkan.');
    }

    public function update(Request $request, Schedule $schedule)
    {
        $data = $this->validated($request, $schedule);

        $schedule->update($data);

        ActivityLogger::log('update', "Memperbarui jadwal {$schedule->schoolClass?->name} {$schedule->day} {$schedule->start_time}", $schedule, 'schedules');

        return redirect()->back()->with('success', 'Jadwal berhasil diperbarui.');
    }

    public function destroy(Schedule $schedule)
    {
        $schedule->delete();

        ActivityLogger::log('delete', 'Menghapus jadwal', null, 'schedules');

        return redirect()->back()->with('success', 'Jadwal berhasil dihapus.');
    }

    private function validated(Request $request, ?Schedule $schedule = null): array
    {
        return $request->validate([
            'academic_year_id' => ['required', 'exists:academic_years,id'],
            'class_id' => ['required', 'exists:classes,id', Rule::unique('schedules', 'class_id')->where('day', $request->input('day'))->where('start_time', $request->input('start_time'))->ignore($schedule?->id)],
            'subject_id' => ['required', 'exists:subjects,id'],
            'teacher_id' => ['nullable', 'exists:teachers,id'],
            'day' => ['required', Rule::in(['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'])],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i', 'after:start_time'],
            'room' => ['nullable', 'string', 'max:50'],
        ]);
    }
}
