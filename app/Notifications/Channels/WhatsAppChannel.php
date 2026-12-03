<?php

namespace App\Notifications\Channels;

use App\Jobs\SendWhatsAppMessage;
use App\Services\WhatsApp\PhoneNumber;
use Illuminate\Notifications\Notification;

/**
 * Kanal notifikasi "whatsapp": notifikasi menyediakan toWhatsApp(), penerima menyediakan
 * routeNotificationForWhatsApp(). Pengiriman sebenarnya dilakukan job di antrean.
 */
class WhatsAppChannel
{
    public function send(object $notifiable, Notification $notification): void
    {
        $phone = PhoneNumber::normalize($notifiable->routeNotificationFor('whatsapp', $notification));

        if ($phone === null || ! method_exists($notification, 'toWhatsApp')) {
            return;
        }

        SendWhatsAppMessage::dispatch($phone, $notification->toWhatsApp($notifiable));
    }
}
