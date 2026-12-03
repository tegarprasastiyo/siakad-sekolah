<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\Grade;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\Subject;
use App\Support\HomeroomScope;
use App\Support\TeacherScope;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class GradeController extends Controller
{
    private const TYPES = ['harian', 'tugas', 'uts', 'uas', 'praktek'];

    public function index(Request $request): Response
    {
        $user = $request->user();

        if ($student = $user?->student) {
            return $this->mine($student);
        }

        if ($guardian = $user?->guardian) {
            return $this->children($guardian, $request);
        }

        $isGuru = $user?->hasRole('guru') ?? false;
        $isWaliKelas = $user?->hasRole('wali_kelas') ?? false;
        $isClassScoped = $isGuru || $isWaliKelas;
        $teacher = $isClassScoped ? $user?->teacher : null;
        abort_if($isClassScoped && $teacher === null, 403);
        $classIds = $teacher === null
            ? []
            : ($isGuru ? TeacherScope::classIds($teacher) : HomeroomScope::classIds($teacher));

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
            } else {
                HomeroomScope::assertClass($teacher, $classId);
            }
        }

        $subjectIds = ! $isGuru
            ? []
            : ($classId > 0 ? TeacherScope::subjectIds($teacher, $classId) : []);
        $subjects = Subject::query()
            ->when($isGuru, fn ($query) => $query->whereIn('id', $subjectIds))
            ->orderBy('name')->get(['id', 'code', 'name'])
            ->map(fn (Subject $subject) => [
                'id' => $subject->id,
                'label' => "{$subject->code} — {$subject->name}",
            ]);

        $academicYears = AcademicYear::query()
            ->when($isClassScoped, fn ($query) => $query->whereIn(
                'id',
                SchoolClass::query()->whereIn('id', $classIds)->select('academic_year_id'),
            ))
            ->orderByDesc('name')->get(['id', 'name', 'is_active'])
            ->map(fn (AcademicYear $year) => [
                'id' => $year->id,
                'label' => $year->name,
                'is_active' => $year->is_active,
            ]);

        $filters = [
            'class_id' => $classId,
            'subject_id' => (int) ($request->query('subject_id') ?: ($subjects->first()['id'] ?? 0)),
            'academic_year_id' => (int) ($request->query('academic_year_id')
                ?: ($academicYears->firstWhere('is_active', true)['id'] ?? null)
                ?: ($academicYears->first()['id'] ?? 0)),
            'type' => in_array($request->query('type'), self::TYPES, true)
                ? $request->query('type')
                : 'tugas',
            'label' => trim((string) $request->query('label', '')),
        ];

        if ($isGuru && $filters['subject_id'] > 0) {
            abort_unless(TeacherScope::teachesSubject($teacher, $classId, $filters['subject_id']), 403);
        }

        $students = Student::active()
            ->where('class_id', $filters['class_id'])
            ->orderBy('name')
            ->get(['id', 'nis', 'name']);

        $grades = Grade::where('class_id', $filters['class_id'])
            ->where('subject_id', $filters['subject_id'])
            ->where('academic_year_id', $filters['academic_year_id'])
            ->where('type', $filters['type'])
            ->where('label', $filters['label'])
            ->get()
            ->keyBy('student_id');

        $rows = $students->map(fn (Student $student) => [
            'student_id' => $student->id,
            'nis' => $student->nis,
            'name' => $student->name,
            'score' => $grades->get($student->id)?->score,
        ]);

        return Inertia::render('grades/index', [
            'mode' => 'entry',
            'classes' => $classes,
            'subjects' => $subjects,
            'academicYears' => $academicYears,
            'typeOptions' => collect(self::TYPES)
                ->map(fn (string $type) => ['value' => $type, 'label' => strtoupper($type)])
                ->all(),
            'filters' => $filters,
            'rows' => $rows,
            'can' => [
                'create' => $user?->hasPermissionTo('grades.create') ?? false,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'class_id' => ['required', 'exists:classes,id'],
            'subject_id' => ['required', 'exists:subjects,id'],
            'academic_year_id' => ['required', 'exists:academic_years,id'],
            'type' => ['required', Rule::in(self::TYPES)],
            'label' => ['nullable', 'string', 'max:100'],
            'records' => ['array'],
            'records.*.student_id' => ['required', 'integer', Rule::exists('students', 'id')->where('class_id', $request->input('class_id'))],
            'records.*.score' => ['nullable', 'numeric', 'min:0', 'max:1000'],
        ]);

        $user = $request->user();
        if ($user?->hasRole('guru')) {
            $teacher = $user->teacher;
            abort_if($teacher === null, 403);
            TeacherScope::assertTeaching($teacher, (int) $data['class_id'], (int) $data['subject_id']);
        } elseif ($user?->hasRole('wali_kelas')) {
            $teacher = $user->teacher;
            abort_if($teacher === null, 403);
            HomeroomScope::assertClass($teacher, (int) $data['class_id']);
        }

        $label = trim((string) ($data['label'] ?? ''));
        $saved = 0;
        $removed = 0;

        foreach ($data['records'] ?? [] as $record) {
            $match = [
                'student_id' => $record['student_id'],
                'subject_id' => $data['subject_id'],
                'academic_year_id' => $data['academic_year_id'],
                'type' => $data['type'],
                'label' => $label,
            ];

            if (! isset($record['score']) || $record['score'] === null || $record['score'] === '') {
                if (Grade::where($match)->delete() > 0) {
                    $removed++;
                }

                continue;
            }

            Grade::updateOrCreate($match, [
                'class_id' => $data['class_id'],
                'score' => $record['score'],
                'recorded_by' => $request->user()?->id,
            ]);

            $saved++;
        }

        ActivityLogger::log('create', "Menyimpan nilai {$data['type']} {$label} ({$saved} siswa, {$removed} dihapus)", null, 'grades');

        return redirect()->back()->with('success', "Nilai tersimpan ({$saved} siswa".($removed > 0 ? ", {$removed} dihapus" : '').').');
    }

    private function mine(Student $student): Response
    {
        return Inertia::render('grades/index', [
            'mode' => 'mine',
            'myGrades' => $student->grades()
                ->with(['subject', 'academicYear'])
                ->latest()
                ->get()
                ->map(fn (Grade $grade) => [
                    'id' => $grade->id,
                    'subject' => $grade->subject?->name,
                    'academic_year' => $grade->academicYear?->name,
                    'type' => $grade->type,
                    'label' => $grade->label,
                    'score' => $grade->score,
                ]),
        ]);
    }

    private function children($guardian, Request $request): Response
    {
        $children = $guardian->students()->active()->get(['students.id', 'students.name', 'students.nis']);
        $selectedId = (int) $request->query('student_id');
        $selected = $children->firstWhere('id', $selectedId) ?? $children->first();

        return Inertia::render('grades/index', [
            'mode' => 'children',
            'childOptions' => $children->map(fn (Student $child) => [
                'id' => $child->id,
                'name' => $child->name,
                'nis' => $child->nis,
            ])->all(),
            'selectedChildId' => $selected?->id,
            'myGrades' => $selected
                ? Grade::where('student_id', $selected->id)
                    ->with(['subject', 'academicYear'])
                    ->latest()
                    ->get()
                    ->map(fn (Grade $grade) => [
                        'id' => $grade->id,
                        'subject' => $grade->subject?->name,
                        'academic_year' => $grade->academicYear?->name,
                        'type' => $grade->type,
                        'label' => $grade->label,
                        'score' => $grade->score,
                    ])
                : collect(),
        ]);
    }
}
