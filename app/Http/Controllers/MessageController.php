<?php

namespace App\Http\Controllers;

use App\Models\Message;
use App\Models\User;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class MessageController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $box = $request->query('box') === 'sent' ? 'sent' : 'inbox';

        $query = Message::query()
            ->with(['sender:id,name', 'recipient:id,name'])
            ->when(
                $box === 'sent',
                fn ($q) => $q->where('sender_id', $user->id),
                fn ($q) => $q->where('recipient_id', $user->id),
            )
            ->latest();

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('subject', 'like', "%{$search}%")
                    ->orWhere('body', 'like', "%{$search}%");
            });
        }

        return Inertia::render('messages/index', [
            'messages' => $query->paginate(15)->withQueryString(),
            'box' => $box,
            'filters' => ['search' => $search],
            'unreadInbox' => Message::where('recipient_id', $user->id)->whereNull('read_at')->count(),
            'recipients' => User::where('id', '!=', $user->id)->orderBy('name')->get(['id', 'name'])
                ->map(fn (User $recipient) => [
                    'id' => $recipient->id,
                    'label' => $recipient->name,
                ]),
            'can' => [
                'create' => $user->hasPermissionTo('messages.create'),
                'delete' => $user->hasPermissionTo('messages.delete'),
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'recipient_id' => ['required', 'exists:users,id', Rule::notIn([(string) $request->user()->id])],
            'subject' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string'],
        ]);

        $message = Message::create([
            ...$data,
            'sender_id' => $request->user()->id,
        ]);

        ActivityLogger::log(
            'create',
            "Mengirim pesan {$message->subject} ke ".($message->recipient?->name ?? '#'.$data['recipient_id']),
            $message,
            'messages',
        );

        return redirect()->back()->with('success', 'Pesan berhasil dikirim.');
    }

    public function read(Message $message, Request $request): RedirectResponse
    {
        $user = $request->user();

        abort_unless($message->recipient_id === $user->id, 404);

        if ($message->read_at === null) {
            $message->update(['read_at' => now()]);
        }

        return redirect()->back();
    }

    public function destroy(Message $message, Request $request): RedirectResponse
    {
        $user = $request->user();

        abort_unless($message->sender_id === $user->id || $message->recipient_id === $user->id, 403);

        $message->delete();

        ActivityLogger::log('delete', 'Menghapus pesan '.$message->subject, null, 'messages');

        return redirect()->back()->with('success', 'Pesan berhasil dihapus.');
    }
}
