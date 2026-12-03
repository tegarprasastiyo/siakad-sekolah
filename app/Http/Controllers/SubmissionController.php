<?php

namespace App\Http\Controllers;

use App\Models\Assignment;
use App\Models\Submission;
use App\Support\TeacherScope;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SubmissionController extends Controller
{
    public function store(Request $request)
    {
        $student = $request->user()?->student;

        if ($student === null) {
            abort(403);
        }

        $data = $request->validate([
            'assignment_id' => ['required', 'exists:assignments,id'],
            'content' => ['required', 'string'],
            'file_path' => ['nullable', 'string', 'max:255'],
        ]);

        $assignment = Assignment::findOrFail($data['assignment_id']);

        if ($assignment->class_id !== $student->class_id) {
            abort(403);
        }

        $existing = Submission::where('assignment_id', $assignment->id)
            ->where('student_id', $student->id)
            ->first();

        if ($existing !== null && $existing->score !== null) {
            return redirect()->back()->with('error', 'Tugas sudah dinilai dan tidak dapat dikumpulkan ulang.');
        }

        $submission = Submission::updateOrCreate(
            ['assignment_id' => $assignment->id, 'student_id' => $student->id],
            [
                'content' => $data['content'],
                'file_path' => $data['file_path'] ?? null,
                'submitted_at' => now(),
            ],
        );

        ActivityLogger::log('create', "Mengumpulkan tugas {$assignment->title}", $submission, 'submissions');

        return redirect()->back()->with('success', 'Tugas berhasil dikumpulkan.');
    }

    public function update(Request $request, Submission $submission)
    {
        $user = $request->user();
        $student = $user?->student;

        if ($student !== null) {
            if ($submission->student_id !== $student->id) {
                abort(403);
            }

            if ($submission->score !== null) {
                return redirect()->back()->with('error', 'Tugas sudah dinilai.');
            }

            $data = $request->validate([
                'content' => ['required', 'string'],
                'file_path' => ['nullable', 'string', 'max:255'],
            ]);

            $submission->update([
                'content' => $data['content'],
                'file_path' => $data['file_path'] ?? null,
                'submitted_at' => now(),
            ]);

            ActivityLogger::log('update', "Memperbarui pengumpulan tugas #{$submission->id}", $submission, 'submissions');

            return redirect()->back()->with('success', 'Pengumpulan diperbarui.');
        }

        $teacher = $user?->teacher;

        abort_unless(
            $user?->hasRole('guru') && $teacher !== null && $submission->assignment?->teacher_id === $teacher->id,
            403,
        );

        TeacherScope::assertTeaching(
            $teacher,
            (int) $submission->assignment->class_id,
            (int) $submission->assignment->subject_id,
        );

        $data = $request->validate([
            'score' => ['required', 'numeric', 'min:0', Rule::numeric('max', $submission->assignment->max_score)],
            'feedback' => ['nullable', 'string', 'max:1000'],
        ]);

        $submission->update([
            'score' => $data['score'],
            'feedback' => $data['feedback'] ?? null,
            'graded_by' => $user?->id,
        ]);

        ActivityLogger::log('update', "Menilai tugas {$submission->assignment?->title} (skor {$data['score']})", $submission, 'submissions');

        return redirect()->back()->with('success', 'Nilai berhasil disimpan.');
    }
}
