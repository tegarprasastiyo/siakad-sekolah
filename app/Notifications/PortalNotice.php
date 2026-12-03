<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Kabar singkat ke lonceng notifikasi (dan email bila alamat terverifikasi dan mailer bukan "log").
 * Dipakai modul keuangan dan layanan siswa; isi pesan sengaja tanpa data sensitif.
 */
class PortalNotice extends Notification
{
    public function __construct(
        public string $title,
        public string $body,
        public string $link,
        public bool $mail = true,
        public string $category = 'umum',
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
            'category' => $this->category,
            'title' => $this->title,
            'body' => $this->body,
            'link' => $this->link,
        ];
    }
}
