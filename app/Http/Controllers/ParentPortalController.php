<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\Announcement;
use App\Models\Assignment;
use App\Models\Attendance;
use App\Models\Grade;
use App\Models\Role;
use App\Models\Student;
use App\Support\GuardianScope;
use App\Support\ParentPortalSections;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

/**
 * OT-01..04: halaman "Anak Saya" untuk orang tua/wali. Semua data dibatasi pada
 * siswa yang tertaut ke akun wali (GuardianScope); ID anak lain di URL ditolak 403.
 */
class ParentPortalController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_if($user === null, 403);

        $children = GuardianScope::children($user);
        $requested = $request->integer('anak');

        if ($requested > 0) {
            GuardianScope::assertStudent($user, $requested);
        }

        /** @var Student|null $child */
        $child = $requested > 0
            ? $children->firstWhere('id', $requested)
            : $children->first();

        $month = $this->month((string) $request->query('bulan', ''));

        return Inertia::render('parent/children', [
            'children' => $children->map(fn (Student $student) => $this->childSummary($student))->values(),
            'child' => $child ? $this->childSummary($child) : null,
            'month' => [
                'value' => $month->format('Y-m'),
                'label' => $month->locale('id')->translatedFormat('F Y'),
                'prev' => $month->subMonth()->format('Y-m'),
                'next' => $month->addMonth()->format('Y-m'),
            ],
            'attendance' => $child ? $this->attendance($child, $month) : null,
            'grades' => $child ? $this->grades($child) : [],
            'assignments' => $child ? $this->assignments($child) : [],
            'announcements' => $child ? $this->announcements($child) : [],
            'extra' => $child ? ParentPortalSections::for($child) : [],
            'canMessage' => $user->hasPermissionTo('messages.create'),
        ]);
    }

    private function month(string $value): CarbonImmutable
    {
        if (preg_match('/^\d{4}-\d{2}$/', $value) === 1) {
            return CarbonImmutable::createFromFormat('Y-m-d', $value.'-01')->startOfMonth();
        }

        return CarbonImmutable::now()->startOfMonth();
    }

    /** @return array<string, mixed> */
    private function childSummary(Student $student): array
    {
        $class = $student->schoolClass;
        $homeroom = $class?->homeroomTeacher;

        return [
            'id' => $student->id,
            'name' => $student->name,
            'nis' => $student->nis,
            'nisn' => $student->nisn,
            'gender' => $student->gender,
            'status' => $student->status,
            'class_name' => $class?->name,
            'major_name' => $class?->major?->name,
            'homeroom' => $homeroom ? [
                'name' => $homeroom->name,
                'user_id' => $homeroom->user_id,
            ] : null,
        ];
    }

    /** @return array<string, mixed> */
    private function attendance(Student $child, CarbonImmutable $month): array
    {
        $records = Attendance::where('student_id', $child->id)
            ->whereBetween('date', [$month->toDateString(), $month->endOfMonth()->toDateString()])
            ->orderBy('date')
            ->get(['date', 'status', 'note']);

        $counts = ['hadir' => 0, 'izin' => 0, 'sakit' => 0, 'alpha' => 0];
        foreach ($records as $record) {
            $counts[$record->status]++;
        }

        return [
            'days' => $records->map(fn (Attendance $record) => [
                'date' => $record->date->toDateString(),
                'status' => $record->status,
                'note' => $record->note,
            ])->values(),
            'counts' => $counts,
        ];
    }

    /** @return array<int, array<string, mixed>> */
    private function grades(Student $child): array
    {
        $year = AcademicYear::active()->first();

        return Grade::with('subject:id,name')
            ->where('student_id', $child->id)
            ->when($year, fn ($query) => $query->where('academic_year_id', $year->id))
            ->orderBy('created_at')
            ->get()
            ->groupBy('subject_id')
            ->map(fn (Collection $rows) => [
                'subject' => $rows->first()->subject?->name ?? '—',
                'average' => round((float) $rows->avg('score'), 1),
                'count' => $rows->count(),
                'items' => $rows->map(fn (Grade $grade) => [
                    'type' => $grade->type,
                    'label' => $grade->label,
                    'score' => (float) $grade->score,
                ])->values(),
            ])
            ->sortBy('subject')
            ->values()
            ->all();
    }

    /** @return array<int, array<string, mixed>> */
    private function assignments(Student $child): array
    {
        if ($child->class_id === null) {
            return [];
        }

        return Assignment::with(['subject:id,name', 'submissions' => fn ($query) => $query->where('student_id', $child->id)])
            ->where('class_id', $child->class_id)
            ->orderByDesc('due_date')
            ->limit(20)
            ->get()
            ->map(function (Assignment $assignment) {
                $submission = $assignment->submissions->first();

                return [
                    'id' => $assignment->id,
                    'title' => $assignment->title,
                    'subject' => $assignment->subject?->name,
                    'due_date' => $assignment->due_date?->toDateString(),
                    'max_score' => $assignment->max_score,
                    'submitted_at' => $submission?->submitted_at?->toDateTimeString(),
                    'score' => $submission?->score !== null ? (float) $submission->score : null,
                ];
            })
            ->values()
            ->all();
    }

    /** @return array<int, array<string, mixed>> */
    private function announcements(Student $child): array
    {
        $parentRoleId = Role::where('name', 'orang_tua')->value('id');

        return Announcement::query()
            ->where(fn ($query) => $query
                ->whereNull('published_at')
                ->orWhereDate('published_at', '<=', now()))
            ->where(fn ($query) => $query
                ->where('audience_type', 'all')
                ->orWhere(fn ($inner) => $inner->where('audience_type', 'role')->where('role_id', $parentRoleId))
                ->orWhere(fn ($inner) => $inner->where('audience_type', 'class')->where('class_id', $child->class_id)))
            ->latest('published_at')
            ->latest('id')
            ->limit(5)
            ->get(['id', 'title', 'content', 'published_at'])
            ->map(fn (Announcement $announcement) => [
                'id' => $announcement->id,
                'title' => $announcement->title,
                'excerpt' => str(strip_tags($announcement->content))->squish()->limit(160)->toString(),
                'published_at' => $announcement->published_at?->toDateString(),
            ])
            ->values()
            ->all();
    }
}
