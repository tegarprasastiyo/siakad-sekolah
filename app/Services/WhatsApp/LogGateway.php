<?php

namespace App\Services\WhatsApp;

use Illuminate\Support\Facades\Log;

/** Driver uji coba: pesan hanya ditulis ke log, tidak dikirim. */
class LogGateway implements WhatsAppGateway
{
    public function send(string $phone, string $message): bool
    {
        Log::info('WhatsApp (log driver)', ['target' => PhoneNumber::mask($phone), 'message' => $message]);

        return true;
    }
}
