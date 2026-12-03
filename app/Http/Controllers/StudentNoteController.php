<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\Student;
use App\Models\StudentNote;
use App\Services\ActivityLogger;
use App\Support\StudentCareScope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * WK-02: catatan wali kelas (prestasi, perilaku, komunikasi dengan orang tua), dapat dilihat BK.
 */
class StudentNoteController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $allowed = StudentCareScope::disciplineStudentIds($user);
        $search = trim((string) $request->query('search', ''));
        $category = (string) $request->query('category', '');

        $notes = StudentNote::query()
            ->with(['student:id,name,nis,class_id', 'student.schoolClass:id,name', 'author:id,name'])
            ->when($allowed !== null, fn ($query) => $query->whereIn('student_id', $allowed))
            ->when($search !== '', fn ($query) => $query->whereHas('student', fn (Builder $students) => $students
                ->where('name', 'like', "%{$search}%")
                ->orWhere('nis', 'like', "%{$search}%")))
            ->when(in_array($category, StudentNote::CATEGORIES, true), fn ($query) => $query->where('category', $category))
            ->orderByDesc('noted_on')
            ->orderByDesc('id')
            ->paginate(15)
            ->withQueryString()
            ->through(fn (StudentNote $note) => [
                'id' => $note->id,
                'student_id' => $note->student_id,
                'student_name' => $note->student?->name,
                'class_name' => $note->student?->schoolClass?->name,
                'category' => $note->category,
                'noted_on' => $note->noted_on->toDateString(),
                'note' => $note->note,
                'author' => $note->author?->name,
                'mine' => $note->author_id === $user->id,
            ]);

        return Inertia::render('homeroom/notes', [
            'notes' => $notes,
            'filters' => compact('search', 'category'),
            'studentOptions' => $user->hasPermissionTo('student_notes.create')
                ? Student::active()->with('schoolClass:id,name')
                    ->when($allowed !== null, fn ($query) => $query->whereIn('id', $allowed))
                    ->orderBy('name')->get(['id', 'name', 'nis', 'class_id'])
                    ->map(fn (Student $student) => [
                        'value' => $student->id,
                        'label' => "{$student->name} — ".($student->schoolClass?->name ?? 'tanpa kelas'),
                    ])
                : [],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        StudentCareScope::assert(StudentCareScope::disciplineStudentIds($request->user()), (int) $data['student_id']);

        $year = AcademicYear::active()->orderByDesc('start_date')->first();
        if ($year === null) {
            return redirect()->back()->with('error', 'Belum ada tahun ajaran aktif.');
        }

        $note = StudentNote::create([...$data, 'academic_year_id' => $year->id, 'author_id' => $request->user()->id]);

        ActivityLogger::log('create', "Menambah catatan {$note->category} siswa #{$note->student_id}", $note, 'student_notes');

        return redirect()->back()->with('success', 'Catatan siswa tersimpan.');
    }

    public function update(Request $request, StudentNote $studentNote): RedirectResponse
    {
        abort_unless($studentNote->author_id === $request->user()->id, 403);

        $data = $this->validated($request);
        StudentCareScope::assert(StudentCareScope::disciplineStudentIds($request->user()), (int) $data['student_id']);

        $studentNote->update($data);

        ActivityLogger::log('update', "Memperbarui catatan siswa #{$studentNote->id}", $studentNote, 'student_notes');

        return redirect()->back()->with('success', 'Catatan siswa diperbarui.');
    }

    public function destroy(Request $request, StudentNote $studentNote): RedirectResponse
    {
        abort_unless($studentNote->author_id === $request->user()->id, 403);

        $studentNote->delete();

        ActivityLogger::log('delete', "Menghapus catatan siswa #{$studentNote->id}", null, 'student_notes');

        return redirect()->back()->with('success', 'Catatan siswa dihapus.');
    }

    /** @return array<string, mixed> */
    private function validated(Request $request): array
    {
        return $request->validate([
            'student_id' => ['required', 'integer', Rule::exists('students', 'id')],
            'category' => ['required', Rule::in(StudentNote::CATEGORIES)],
            'noted_on' => ['required', 'date', 'before_or_equal:today'],
            'note' => ['required', 'string', 'max:3000'],
        ]);
    }
}
