<?php

namespace App\Http\Controllers;

use App\Enums\StudyGroupType;
use App\Models\AcademicYear;
use App\Models\Student;
use App\Models\StudyGroup;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\TeachingAssignment;
use App\Services\ActivityLogger;
use App\Services\DapodikImporter;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class StudyGroupController extends Controller
{
    public function index(Request $request, string $type): Response
    {
        $groupType = StudyGroupType::tryFrom($type);

        abort_if($groupType === null, 404);

        $query = StudyGroup::query()
            ->with([
                'academicYear:id,name,semester',
                'teacher:id,name',
                'subject:id,name,code',
                'students:id,name,nis',
            ])
            ->withCount(['students', 'teachingAssignments'])
            ->where('type', $groupType->value)
            ->latest();

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where('name', 'like', "%{$search}%");
        }

        return Inertia::render('study-groups/index', [
            'type' => $groupType->value,
            'typeLabel' => $groupType->label(),
            'typeDescription' => $groupType->description(),
            'groups' => $query->paginate(15)->withQueryString(),
            'filters' => ['search' => $search],
            'academicYears' => AcademicYear::latest('id')->get(['id', 'name', 'semester', 'is_active']),
            'teachers' => Teacher::active()->orderBy('name')->get(['id', 'name', 'nip']),
            'subjects' => Subject::orderBy('name')->get(['id', 'name', 'code']),
            'students' => Student::with('schoolClass:id,name')
                ->orderBy('name')
                ->get(['id', 'name', 'nis', 'class_id']),
        ]);
    }

    public function teaching(Request $request, StudyGroup $studyGroup): Response
    {
        $studyGroup->load(['academicYear:id,name,semester', 'teacher:id,name']);

        $query = $studyGroup->teachingAssignments()
            ->with(['subject:id,name,code', 'teacher:id,name'])
            ->latest();

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('subject_code', 'like', "%{$search}%")
                    ->orWhere('sk_number', 'like', "%{$search}%")
                    ->orWhereHas('subject', fn ($sub) => $sub->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('teacher', fn ($t) => $t->where('name', 'like', "%{$search}%"));
            });
        }

        return Inertia::render('study-groups/teaching', [
            'group' => $studyGroup,
            'assignments' => $query->paginate(15)->withQueryString(),
            'filters' => ['search' => $search],
            'subjects' => Subject::orderBy('name')->get(['id', 'name', 'code']),
            'teachers' => Teacher::active()->orderBy('name')->get(['id', 'name', 'nip']),
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);

        $group = StudyGroup::create($data);

        ActivityLogger::log('create', "Menambahkan rombel {$group->name}", $group, 'study_groups');

        return redirect()->back()->with('success', 'Rombongan pembelajaran berhasil ditambahkan.');
    }

    public function update(Request $request, StudyGroup $studyGroup)
    {
        $data = $this->validated($request);

        $studyGroup->update($data);

        ActivityLogger::log('update', "Memperbarui rombel {$studyGroup->name}", $studyGroup, 'study_groups');

        return redirect()->back()->with('success', 'Rombongan pembelajaran berhasil diperbarui.');
    }

    public function members(Request $request, StudyGroup $studyGroup)
    {
        $data = $request->validate([
            'student_ids' => ['present', 'array'],
            'student_ids.*' => ['integer', 'exists:students,id'],
        ]);

        $studyGroup->students()->sync($data['student_ids']);

        ActivityLogger::log('update', "Memperbarui anggota rombel {$studyGroup->name}", $studyGroup, 'study_groups');

        return redirect()->back()->with('success', 'Anggota rombel berhasil diperbarui.');
    }

    public function storeTeaching(Request $request)
    {
        $data = $this->validateTeaching($request, withGroup: true);

        $assignment = TeachingAssignment::create($data);

        ActivityLogger::log('create', "Menambahkan pembelajaran {$this->assignmentLabel($assignment)}", $assignment, 'study_groups');

        return redirect()->back()->with('success', 'Pembelajaran berhasil ditambahkan.');
    }

    public function updateTeaching(Request $request, TeachingAssignment $teachingAssignment)
    {
        $data = $this->validateTeaching($request);

        $teachingAssignment->update($data);

        ActivityLogger::log('update', "Memperbarui pembelajaran {$this->assignmentLabel($teachingAssignment)}", $teachingAssignment, 'study_groups');

        return redirect()->back()->with('success', 'Pembelajaran berhasil diperbarui.');
    }

    public function destroyTeaching(TeachingAssignment $teachingAssignment)
    {
        $label = $this->assignmentLabel($teachingAssignment);

        $teachingAssignment->delete();

        ActivityLogger::log('delete', "Menghapus pembelajaran {$label}", null, 'study_groups');

        return redirect()->back()->with('success', 'Pembelajaran berhasil dihapus.');
    }

    public function destroy(StudyGroup $studyGroup)
    {
        $studyGroup->delete();

        ActivityLogger::log('delete', "Menghapus rombel {$studyGroup->name}", null, 'study_groups');

        return redirect()->back()->with('success', 'Rombongan pembelajaran berhasil dihapus.');
    }

    public function import(Request $request)
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:xlsx', 'max:10240'],
        ]);

        $result = (new DapodikImporter)->import((string) $request->file('file')->get());

        $message = sprintf(
            'Import Dapodik selesai: %d rombel baru, %d diperbarui, %d mapel & %d guru dibuat, %d pembelajaran baru (%d diperbarui). data dilewati: %d',
            $result['rombel_created'],
            $result['rombel_updated'],
            $result['subject_created'],
            $result['teacher_created'],
            $result['assignment_created'],
            $result['assignment_updated'],
            $result['skipped'],
        );

        ActivityLogger::log('create', $message, null, 'study_groups');

        return redirect()->back()->with('success', $message);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'type' => ['required', Rule::enum(StudyGroupType::class)],
            'dapodik_jenis_rombel' => ['nullable', 'string', 'max:50'],
            'tingkat' => ['nullable', 'string', 'max:10'],
            'kurikulum' => ['nullable', 'string', 'max:150'],
            'program_keahlian' => ['nullable', 'string', 'max:150'],
            'jumlah_siswa' => ['nullable', 'integer', 'min:0', 'max:1000'],
            'prasarana' => ['nullable', 'string', 'max:150'],
            'academic_year_id' => ['required', 'exists:academic_years,id'],
            'teacher_id' => ['nullable', 'exists:teachers,id'],
            'subject_id' => ['nullable', 'exists:subjects,id'],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['required', 'boolean'],
        ]);
    }

    private function validateTeaching(Request $request, bool $withGroup = false): array
    {
        $rules = [
            'subject_id' => ['nullable', 'exists:subjects,id'],
            'teacher_id' => ['nullable', 'exists:teachers,id'],
            'subject_code' => ['nullable', 'string', 'max:30'],
            'nuptk' => ['nullable', 'string', 'max:30'],
            'ptk_induk' => ['nullable', 'string', 'max:30'],
            'kepegawaian' => ['nullable', 'string', 'max:50'],
            'jjm' => ['nullable', 'integer', 'min:0', 'max:100'],
            'student_count' => ['nullable', 'integer', 'min:0', 'max:1000'],
            'sk_date' => ['nullable', 'date'],
            'sk_number' => ['nullable', 'string', 'max:255'],
            'curriculum_status' => ['nullable', 'string', 'max:100'],
        ];

        if ($withGroup) {
            $rules['study_group_id'] = ['required', 'exists:study_groups,id'];
        }

        return $request->validate($rules);
    }

    private function assignmentLabel(TeachingAssignment $assignment): string
    {
        return $assignment->subject?->name ?? "mapel #{$assignment->id}";
    }
}
