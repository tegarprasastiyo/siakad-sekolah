<?php

namespace App\Console\Commands;

use App\Http\Controllers\PaymentController;
use App\Models\Invoice;
use App\Notifications\FinanceNotice;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Notification;

/**
 * KEU-05: pengingat tagihan ke orang tua — 3 hari sebelum jatuh tempo, pada hari jatuh tempo,
 * lalu setiap 7 hari selama masih menunggak. Jadwal tetap agar orang tua tidak dibanjiri pesan.
 */
class SendInvoiceReminders extends Command
{
    protected $signature = 'finance:send-invoice-reminders';

    protected $description = 'Kirim pengingat tagihan yang akan/sudah jatuh tempo kepada orang tua.';

    public function handle(): int
    {
        $today = today();
        $sent = 0;

        Invoice::open()
            ->whereDate('due_date', '<=', $today->copy()->addDays(3))
            ->with('student.guardians.user')
            ->chunkById(200, function ($invoices) use ($today, &$sent) {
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

                    $users = $invoice->student->guardians->pluck('user')->filter()->unique('id');

                    if ($users->isEmpty()) {
                        continue;
                    }

                    Notification::send($users, new FinanceNotice(
                        'Pengingat tagihan: '.$invoice->title,
                        "Tagihan {$invoice->title} untuk {$invoice->student->name} {$due}. Sisa Rp ".PaymentController::rupiah($invoice->remaining()).'.',
                        '/anak-saya/tagihan?anak='.$invoice->student_id,
                    ));
                    $sent += $users->count();
                }
            });

        $this->info("Pengingat tagihan terkirim ke {$sent} penerima.");

        return self::SUCCESS;
    }
}
