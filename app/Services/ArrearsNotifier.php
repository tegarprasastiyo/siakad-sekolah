<?php

namespace App\Services;

use App\Models\Student;
use App\Notifications\FinanceNotice;
use Illuminate\Support\Facades\Notification;

/**
 * Kabar tunggakan ke orang tua/wali yang tertaut dan ke akun siswa itu sendiri.
 * Isi pesan hanya nominal dan tanggal; rincian ada di aplikasi.
 */
class ArrearsNotifier
{
    /** @return int jumlah akun penerima */
    public function send(Student $student, string $title, string $body): int
    {
        $student->loadMissing(['user', 'guardians.user']);

        $guardians = $student->guardians->pluck('user')->filter()->unique('id');

        if ($guardians->isNotEmpty()) {
            Notification::send($guardians, new FinanceNotice($title, $body, '/anak-saya/tagihan?anak='.$student->id));
        }

        $own = $student->user !== null && ! $guardians->contains('id', $student->user->id) ? $student->user : null;

        if ($own !== null) {
            $own->notify(new FinanceNotice($title, $body, '/dashboard'));
        }

        return $guardians->count() + ($own !== null ? 1 : 0);
    }

    public function hasRecipients(Student $student): bool
    {
        $student->loadMissing(['user', 'guardians.user']);

        return $student->user !== null || $student->guardians->contains(fn ($guardian) => $guardian->user !== null);
    }
}
