<?php

namespace App\Notifications;

use App\Models\Announcement;
use Illuminate\Notifications\Notification;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Str;

class AnnouncementPublished extends Notification
{
    public function __construct(public Announcement $announcement) {}

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        $channels = ['database'];

        if (filter_var($notifiable->email ?? null, FILTER_VALIDATE_EMAIL)
            && $notifiable->email_verified_at !== null
            && config('mail.default') !== 'log') {
            $channels[] = 'mail';
        }

        return $channels;
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Pengumuman sekolah: '.$this->announcement->title)
            ->greeting('Halo '.($notifiable->name ?? ''))
            ->line(Str::limit(trim(strip_tags($this->announcement->content)), 900))
            ->action('Buka pengumuman', url('/announcements'))
            ->line('Kamu menerima email ini karena terdaftar sebagai pengguna AS Syifa School System.');
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'category' => 'pengumuman',
            'title' => $this->announcement->title,
            'body' => Str::limit(trim(strip_tags($this->announcement->content)), 180),
            'link' => '/announcements',
        ];
    }
}
