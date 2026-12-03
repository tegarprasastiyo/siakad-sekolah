<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * KEU-05/06: kabar keuangan (bukti transfer masuk, pembayaran diterima/ditolak, pengingat jatuh tempo).
 * Selalu masuk lonceng notifikasi; email hanya bila alamat terverifikasi dan mailer bukan "log".
 * Isi pesan sengaja ringkas: tanpa nomor rekening atau data pembayaran lain.
 */
class FinanceNotice extends Notification
{
    public function __construct(
        public string $title,
        public string $body,
        public string $link,
        public bool $mail = true,
    ) {}

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        $channels = ['database'];

        if ($this->mail
            && filter_var($notifiable->email ?? null, FILTER_VALIDATE_EMAIL)
            && $notifiable->email_verified_at !== null
            && config('mail.default') !== 'log') {
            $channels[] = 'mail';
        }

        return $channels;
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject($this->title)
            ->greeting('Yth. '.($notifiable->name ?? 'Bapak/Ibu'))
            ->line($this->body)
            ->action('Buka di aplikasi', url($this->link))
            ->line('Pesan ini dikirim otomatis oleh AS Syifa School System.');
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'category' => 'keuangan',
            'title' => $this->title,
            'body' => $this->body,
            'link' => $this->link,
        ];
    }
}
