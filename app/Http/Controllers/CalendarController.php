<?php

namespace App\Http\Controllers;

use App\Models\Assignment;
use App\Models\CalendarEvent;
use App\Models\Invoice;
use App\Models\Role;
use App\Models\SchoolClass;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Support\GuardianScope;
use App\Support\HomeroomScope;
use App\Support\TeacherScope;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * KAL-01: agenda sekolah dengan audiens; KAL-02: tenggat tugas yang relevan bagi pengguna ikut tampil.
 */
class CalendarController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $month = $this->month((string) $request->query('bulan', ''));
        $from = $month->toDateString();
        $to = $month->endOfMonth()->toDateString();

        $manager = $user->hasPermissionTo('calendar.update');
        $classIds = $this->classIds($user);
        $roleIds = $user->roles()->pluck('roles.id')->all();

        $events = CalendarEvent::with(['role:id,label', 'schoolClass:id,name'])
            ->overlapping($from, $to)
            ->when(! $manager, fn (Builder $query) => $query->where(fn (Builder $audience) => $audience
                ->where('audience_type', 'all')
                ->orWhere(fn (Builder $inner) => $inner->where('audience_type', 'role')->whereIn('role_id', $roleIds))
                ->orWhere(fn (Builder $inner) => $inner->where('audience_type', 'class')->whereIn('class_id', $classIds))))
            ->orderBy('start_date')
            ->get()
            ->map(fn (CalendarEvent $event) => [
                'id' => $event->id,
                'title' => $event->title,
                'description' => $event->description,
                'category' => $event->category,
                'start_date' => $event->start_date->toDateString(),
                'end_date' => $event->end_date->toDateString(),
                'audience_type' => $event->audience_type,
                'role_id' => $event->role_id,
                'class_id' => $event->class_id,
                'audience' => match ($event->audience_type) {
                    'role' => $event->role?->label ?? 'Peran',
                    'class' => 'Kelas '.($event->schoolClass?->name ?? '-'),
                    default => 'Semua',
                },
            ]);

        $deadlines = Assignment::with(['subject:id,name', 'schoolClass:id,name'])
            ->whereBetween('due_date', [$from, $to])
            ->whereIn('class_id', $classIds)
            ->orderBy('due_date')
            ->limit(200)
            ->get()
            ->map(fn (Assignment $assignment) => [
                'id' => 'tugas-'.$assignment->id,
                'title' => $assignment->title,
                'date' => $assignment->due_date?->toDateString(),
                'subject' => $assignment->subject?->name,
                'class_name' => $assignment->schoolClass?->name,
            ]);

        // KAL-02: orang tua juga melihat jatuh tempo tagihan anaknya.
        $childIds = GuardianScope::studentIds($user);
        if ($childIds !== []) {
            $deadlines = $deadlines->concat(Invoice::with('student:id,name')
                ->open()
                ->whereIn('student_id', $childIds)
                ->whereBetween('due_date', [$from, $to])
                ->orderBy('due_date')
                ->get()
                ->map(fn (Invoice $invoice) => [
                    'id' => 'tagihan-'.$invoice->id,
                    'title' => $invoice->title,
                    'date' => $invoice->due_date->toDateString(),
                    'subject' => 'Tagihan',
                    'class_name' => $invoice->student?->name,
                ]))->sortBy('date')->values();
        }

        return Inertia::render('calendar/index', [
            'month' => [
                'value' => $month->format('Y-m'),
                'label' => $month->locale('id')->translatedFormat('F Y'),
                'prev' => $month->subMonth()->format('Y-m'),
                'next' => $month->addMonth()->format('Y-m'),
                'first' => $from,
                'days' => $month->daysInMonth,
            ],
            'events' => $events,
            'deadlines' => $deadlines,
            'roleOptions' => $manager ? Role::orderBy('label')->get(['id', 'label'])->map(fn (Role $role) => ['value' => $role->id, 'label' => $role->label]) : [],
            'classOptions' => $manager ? SchoolClass::orderBy('name')->get(['id', 'name'])->map(fn (SchoolClass $class) => ['value' => $class->id, 'label' => $class->name]) : [],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $event = CalendarEvent::create([...$this->validated($request), 'created_by' => $request->user()->id]);

        ActivityLogger::log('create', "Menambah agenda {$event->title} ({$event->start_date->toDateString()})", $event, 'calendar');

        return redirect()->back()->with('success', 'Agenda ditambahkan.');
    }

    public function update(Request $request, CalendarEvent $calendarEvent): RedirectResponse
    {
        $calendarEvent->update($this->validated($request));

        ActivityLogger::log('update', "Memperbarui agenda {$calendarEvent->title}", $calendarEvent, 'calendar');

        return redirect()->back()->with('success', 'Agenda diperbarui.');
    }

    public function destroy(CalendarEvent $calendarEvent): RedirectResponse
    {
        $calendarEvent->delete();

        ActivityLogger::log('delete', "Menghapus agenda {$calendarEvent->title}", null, 'calendar');

        return redirect()->back()->with('success', 'Agenda dihapus.');
    }

    /** @return array<string, mixed> */
    private function validated(Request $request): array
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:2000'],
            'category' => ['required', Rule::in(CalendarEvent::CATEGORIES)],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'audience_type' => ['required', Rule::in(['all', 'role', 'class'])],
            'role_id' => ['nullable', 'required_if:audience_type,role', 'exists:roles,id'],
            'class_id' => ['nullable', 'required_if:audience_type,class', 'exists:classes,id'],
        ]);

        $data['role_id'] = $data['audience_type'] === 'role' ? $data['role_id'] : null;
        $data['class_id'] = $data['audience_type'] === 'class' ? $data['class_id'] : null;

        return $data;
    }

    /** Kelas yang relevan bagi pengguna: kelasnya sendiri, kelas anak, kelas yang diajar/diwalikan. */
    private function classIds(User $user): array
    {
        $ids = [];

        if ($user->student?->class_id) {
            $ids[] = (int) $user->student->class_id;
        }

        foreach (GuardianScope::children($user) as $child) {
            if ($child->class_id) {
                $ids[] = (int) $child->class_id;
            }
        }

        if ($teacher = $user->teacher) {
            $ids = array_merge($ids, TeacherScope::classIds($teacher), HomeroomScope::classIds($teacher));
        }

        return array_values(array_unique($ids));
    }

    private function month(string $value): CarbonImmutable
    {
        return preg_match('/^\d{4}-\d{2}$/', $value) === 1
            ? CarbonImmutable::createFromFormat('Y-m-d', $value.'-01')->startOfMonth()
            : CarbonImmutable::now()->startOfMonth();
    }
}
