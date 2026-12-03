<?php

namespace App\Notifications\Concerns;

use App\Services\WhatsApp\PhoneNumber;
use App\Services\WhatsApp\WhatsApp;

/** Tambahan kanal WhatsApp untuk notifikasi yang penting bagi orang tua. */
trait SendsWhatsApp
{
    protected function canWhatsApp(object $notifiable): bool
    {
        return WhatsApp::enabled()
            && method_exists($notifiable, 'routeNotificationForWhatsApp')
            && PhoneNumber::normalize($notifiable->routeNotificationForWhatsApp()) !== null;
    }

    protected function whatsAppText(string $title, string $body, string $link): string
    {
        return "*{$title}*\n{$body}\n\nSelengkapnya: ".url($link)."\n\n_Pesan otomatis AS Syifa School System. Mohon tidak membalas pesan ini._";
    }
}
