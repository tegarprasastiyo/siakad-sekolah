<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $notifications = $user->notifications()->paginate(20)->through(fn (DatabaseNotification $notification) => [
            'id' => $notification->id,
            'type' => $notification->type,
            'data' => $notification->data,
            'read_at' => $notification->read_at?->toIso8601String(),
            'created_at' => $notification->created_at->toIso8601String(),
        ]);

        return Inertia::render('notifications/index', [
            'notifications' => $notifications,
            'unreadCount' => $user->unreadNotifications()->count(),
        ]);
    }

    public function read(DatabaseNotification $notification, Request $request): RedirectResponse
    {
        $this->authorizeOwnership($notification, $request->user());

        $notification->markAsRead();

        return redirect()->back()->with('success', 'Notifikasi ditandai sudah dibaca.');
    }

    public function readAll(Request $request): RedirectResponse
    {
        $request->user()?->unreadNotifications->each->markAsRead();

        return redirect()->back()->with('success', 'Semua notifikasi ditandai sudah dibaca.');
    }

    public function open(DatabaseNotification $notification, Request $request): RedirectResponse
    {
        $this->authorizeOwnership($notification, $request->user());

        if ($notification->read_at === null) {
            $notification->markAsRead();
        }

        $link = $notification->data['link'] ?? null;

        return is_string($link) && $link !== ''
            ? redirect()->to($link)
            : redirect()->route('notifications.index');
    }

    private function authorizeOwnership(DatabaseNotification $notification, ?User $user): void
    {
        abort_unless(
            $user !== null
                && $notification->notifiable_type === $user->getMorphClass()
                && (int) $notification->notifiable_id === $user->id,
            404,
        );
    }
}
