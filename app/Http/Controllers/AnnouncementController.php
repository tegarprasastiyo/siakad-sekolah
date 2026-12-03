<?php

namespace App\Http\Controllers;

use App\Models\Announcement;
use App\Models\Guardian;
use App\Models\Role;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\User;
use App\Notifications\AnnouncementPublished;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AnnouncementController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $canManage = $user?->hasPermissionTo('announcements.create') ?? false;

        $query = Announcement::query()->with(['role:id,name,label', 'schoolClass:id,name', 'creator:id,name'])
            ->orderByDesc('published_at')
            ->latest();

        if (! $canManage && $user !== null) {
            $this->restrictToAudience($query, $user);
        }

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where('title', 'like', "%{$search}%");
        }

        return Inertia::render('announcements/index', [
            'announcements' => $query->paginate(15)->withQueryString(),
            'filters' => ['search' => $search],
            'roles' => Role::orderBy('label')->get(['id', 'label'])
                ->map(fn (Role $role) => ['id' => $role->id, 'label' => $role->label]),
            'classes' => SchoolClass::with('major')->orderBy('name')->get()
                ->map(fn (SchoolClass $class) => [
                    'id' => $class->id,
                    'label' => "{$class->name} — {$class->major?->name}",
                ]),
            'can' => [
                'create' => $canManage,
                'update' => $user?->hasPermissionTo('announcements.update') ?? false,
                'delete' => $user?->hasPermissionTo('announcements.delete') ?? false,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $data['created_by'] = $request->user()?->id;

        $announcement = Announcement::create($data);

        $recipients = $this->recipients($announcement);
        Notification::send($recipients, new AnnouncementPublished($announcement));

        ActivityLogger::log(
            'create',
            "Mengumumkan {$announcement->title} (".count($recipients).' penerima)',
            $announcement,
            'announcements',
        );

        return redirect()->back()->with('success', 'Pengumuman terbit dan notifikasi terkirim ke '.count($recipients).' pengguna.');
    }

    public function update(Request $request, Announcement $announcement)
    {
        $data = $this->validated($request);
        $announcement->update($data);

        ActivityLogger::log('update', "Memperbarui pengumuman {$announcement->title}", $announcement, 'announcements');

        return redirect()->back()->with('success', 'Pengumuman berhasil diperbarui.');
    }

    public function destroy(Announcement $announcement)
    {
        $announcement->delete();

        ActivityLogger::log('delete', 'Menghapus pengumuman', null, 'announcements');

        return redirect()->back()->with('success', 'Pengumuman berhasil dihapus.');
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'content' => ['required', 'string'],
            'audience_type' => ['required', Rule::in([
                Announcement::AUDIENCE_ALL,
                Announcement::AUDIENCE_ROLE,
                Announcement::AUDIENCE_CLASS,
            ])],
            'role_id' => ['nullable', Rule::requiredIf($request->input('audience_type') === Announcement::AUDIENCE_ROLE), 'exists:roles,id'],
            'class_id' => ['nullable', Rule::requiredIf($request->input('audience_type') === Announcement::AUDIENCE_CLASS), 'exists:classes,id'],
            'published_at' => ['nullable', 'date'],
        ]);
    }

    /**
     * @return array<int, User>
     */
    private function recipients(Announcement $announcement): array
    {
        $userIds = match ($announcement->audience_type) {
            Announcement::AUDIENCE_ROLE => User::whereHas(
                'roles',
                fn ($query) => $query->where('roles.id', $announcement->role_id),
            )->pluck('id'),
            Announcement::AUDIENCE_CLASS => $this->classUserIds((int) $announcement->class_id),
            default => User::pluck('id'),
        };

        return User::whereIn('id', $userIds)->get()->all();
    }

    /**
     * @return Collection<int, int>
     */
    private function classUserIds(int $classId)
    {
        $studentUserIds = Student::where('class_id', $classId)
            ->whereNotNull('user_id')
            ->pluck('user_id');

        $guardianUserIds = Guardian::whereHas(
            'students',
            fn ($query) => $query->where('class_id', $classId),
        )->pluck('user_id');

        return $studentUserIds->merge($guardianUserIds)->unique()->values();
    }

    private function restrictToAudience($query, User $user): void
    {
        $roleIds = $user->roles->pluck('id');
        $studentClassIds = Student::where('user_id', $user->id)->pluck('class_id');
        $guardianClassIds = Guardian::where('user_id', $user->id)->first()?->students()->pluck('class_id') ?? collect();
        $visibleClassIds = $studentClassIds->merge($guardianClassIds)->unique()->values();

        $query->where(function ($q) use ($roleIds, $visibleClassIds, $user) {
            $q->where('audience_type', Announcement::AUDIENCE_ALL)
                ->orWhere(fn ($sub) => $sub
                    ->where('audience_type', Announcement::AUDIENCE_ROLE)
                    ->whereIn('role_id', $roleIds))
                ->orWhere(fn ($sub) => $sub
                    ->where('audience_type', Announcement::AUDIENCE_CLASS)
                    ->whereIn('class_id', $visibleClassIds));

            if ($user->student !== null || $user->guardian !== null) {
                return;
            }

            $q->orWhere('created_by', $user->id);
        });
    }
}
