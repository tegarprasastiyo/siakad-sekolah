<?php

namespace App\Console\Commands;

use App\Http\Controllers\PaymentController;
use App\Models\Invoice;
use App\Services\ArrearsNotifier;
use Illuminate\Console\Command;

/**
 * KEU-05: pengingat tagihan ke orang tua dan akun siswa — 3 hari sebelum jatuh tempo, pada hari jatuh tempo,
 * lalu setiap 7 hari selama masih menunggak. Jadwal tetap agar orang tua tidak dibanjiri pesan.
 */
class SendInvoiceReminders extends Command
{
    protected $signature = 'finance:send-invoice-reminders';

    protected $description = 'Kirim pengingat tagihan yang akan/sudah jatuh tempo kepada orang tua dan siswa.';

    public function handle(ArrearsNotifier $notifier): int
    {
        $today = today();
        $sent = 0;

        Invoice::open()
            ->whereDate('due_date', '<=', $today->copy()->addDays(3))
            ->with(['student.user', 'student.guardians.user'])
            ->chunkById(200, function ($invoices) use ($today, $notifier, &$sent) {
                foreach ($invoices as $invoice) {
                    $daysLate = (int) $invoice->due_date->diffInDays($today, false);

                    $due = match (true) {
                        $daysLate === -3 => 'jatuh tempo 3 hari lagi',
                        $daysLate === 0 => 'jatuh tempo hari ini',
                        $daysLate > 0 && $daysLate % 7 === 0 => "terlambat {$daysLate} hari",
                        default => null,
                    };

                    if ($due === null || $invoice->student === null) {
                        continue;
                    }

                    $sent += $notifier->send(
                        $invoice->student,
                        'Pengingat tagihan: '.$invoice->title,
                        "Tagihan {$invoice->title} untuk {$invoice->student->name} {$due}. Sisa Rp ".PaymentController::rupiah($invoice->remaining()).'.',
                    );
                }
            });

        $this->info("Pengingat tagihan terkirim ke {$sent} penerima.");

        return self::SUCCESS;
    }
}
