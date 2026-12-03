<?php

namespace App\Notifications;

use App\Models\Assignment;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class AssignmentDueReminder extends Notification
{
    public function __construct(public Assignment $assignment) {}

    /** @return array<int, string> */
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

    /** @return array<string, mixed> */
    public function toArray(object $notifiable): array
    {
        return [
            'category' => 'tugas',
            'title' => 'Tugas segera dikumpulkan',
            'body' => "{$this->assignment->title} dikumpulkan paling lambat besok.",
            'link' => '/belajar/tugas',
        ];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $subject = $this->assignment->subject?->name;

        return (new MailMessage)
            ->subject('Pengingat tugas: '.$this->assignment->title)
            ->greeting('Halo '.($notifiable->name ?? ''))
            ->line("Tugas {$this->assignment->title}".($subject ? " untuk mata pelajaran {$subject}" : '').' harus dikumpulkan besok.')
            ->action('Buka tugas', url('/belajar/tugas'))
            ->line('Jika tugas sudah dikumpulkan, abaikan pengingat ini.');
    }
}
