<?php

namespace App\Listeners;

use App\Models\ActivityLog;
use App\Models\User;
use App\Services\ActivityLogger;
use Illuminate\Auth\Events\Failed;
use Illuminate\Auth\Events\Login;
use Illuminate\Support\Facades\Request;

/**
 * SEC-07: catat login berhasil (beserta waktu login terakhir) dan percobaan gagal.
 */
class RecordAuthenticationActivity
{
    public function onLogin(Login $event): void
    {
        $user = $event->user;

        if (! $user instanceof User) {
            return;
        }

        $user->forceFill(['last_login_at' => now()])->saveQuietly();

        ActivityLogger::log('login', 'Masuk ke sistem', $user, 'auth');
    }

    public function onFailed(Failed $event): void
    {
        $identifier = (string) ($event->credentials['email'] ?? '');

        ActivityLog::create([
            'user_id' => $event->user instanceof User ? $event->user->id : null,
            'action' => 'login_failed',
            'module' => 'auth',
            'subject_type' => null,
            'subject_id' => null,
            'description' => 'Percobaan login gagal untuk "'.str($identifier)->limit(80).'"',
            'ip_address' => Request::ip(),
            'user_agent' => str(Request::userAgent() ?? '')->limit(255, ''),
        ]);
    }

    /** @return array<class-string, string> */
    public function subscribe(): array
    {
        return [
            Login::class => 'onLogin',
            Failed::class => 'onFailed',
        ];
    }
}
