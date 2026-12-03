<?php

namespace App\Notifications;

use App\Models\Student;
use App\Notifications\Concerns\SendsWhatsApp;
use Carbon\CarbonInterface;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * OT-03: kabar ke orang tua/wali ketika anak tercatat alpa (tanpa keterangan).
 * Hanya dikirim saat status baru berubah menjadi alpa, bukan setiap kali presensi disimpan ulang.
 */
class StudentMarkedAbsent extends Notification
{
    use SendsWhatsApp;

    public function __construct(
        public Student $student,
        public CarbonInterface $date,
        public ?string $className = null,
    ) {}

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

        if ($this->canWhatsApp($notifiable)) {
            $channels[] = 'whatsapp';
        }

        return $channels;
    }

    public function toWhatsApp(object $notifiable): string
    {
        return $this->whatsAppText('Ketidakhadiran tanpa keterangan', $this->body().' Bila ada keterangan (sakit/izin), mohon hubungi wali kelas.', $this->link());
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Kabar presensi: '.$this->student->name.' tidak hadir tanpa keterangan')
            ->greeting('Yth. '.($notifiable->name ?? 'Bapak/Ibu'))
            ->line($this->body())
            ->line('Bila ada keterangan (sakit/izin), mohon hubungi wali kelas.')
            ->action('Lihat presensi anak', url($this->link()))
            ->line('Pesan ini dikirim otomatis oleh AS Syifa School System.');
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'category' => 'presensi',
            'title' => 'Ketidakhadiran tanpa keterangan',
            'body' => $this->body(),
            'link' => $this->link(),
        ];
    }

    private function body(): string
    {
        $date = $this->date->locale('id')->translatedFormat('l, d F Y');
        $class = $this->className ? " ({$this->className})" : '';

        return "{$this->student->name}{$class} tercatat alpa pada {$date}.";
    }

    private function link(): string
    {
        return '/anak-saya?anak='.$this->student->id.'&bulan='.$this->date->format('Y-m');
    }
}
