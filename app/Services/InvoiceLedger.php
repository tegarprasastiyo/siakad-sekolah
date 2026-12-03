<?php

namespace App\Services;

use App\Models\FeeType;
use App\Models\Invoice;
use App\Models\OnlinePayment;
use App\Models\Payment;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

/**
 * Satu-satunya tempat saldo tagihan berubah. Setiap perubahan berjalan dalam transaksi dengan
 * baris tagihan dikunci, sehingga dua verifikasi bersamaan tidak bisa melebihi sisa tagihan.
 * paid_amount selalu dihitung ulang dari pembayaran yang diterima, bukan ditambah-tambahkan.
 */
final class InvoiceLedger
{
    /**
     * Membuat tagihan massal; siswa yang sudah punya tagihan jenis & periode yang sama dilewati.
     *
     * @param  array<int, int>  $studentIds
     * @return array{created: int, skipped: int}
     */
    public function generate(FeeType $fee, array $studentIds, string $period, string $dueDate, int $amount, ?int $academicYearId, ?int $userId): array
    {
        $studentIds = array_values(array_unique($studentIds));
        $existing = Invoice::where('fee_type_id', $fee->id)
            ->where('period', $period)
            ->whereIn('student_id', $studentIds)
            ->pluck('student_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $missing = array_values(array_diff($studentIds, $existing));
        $title = trim($fee->name.' '.self::periodLabel($fee->billing_cycle, $period));
        $now = now();
        $created = 0;

        foreach (array_chunk($missing, 500) as $chunk) {
            $created += DB::table('invoices')->insertOrIgnore(array_map(fn (int $studentId) => [
                'student_id' => $studentId,
                'fee_type_id' => $fee->id,
                'academic_year_id' => $academicYearId,
                'title' => mb_substr($title, 0, 150),
                'period' => $period,
                'amount' => $amount,
                'discount' => 0,
                'paid_amount' => 0,
                'due_date' => $dueDate,
                'status' => 'belum',
                'created_by' => $userId,
                'created_at' => $now,
                'updated_at' => $now,
            ], $chunk));
        }

        return ['created' => $created, 'skipped' => count($studentIds) - $created];
    }

    public static function periodLabel(string $cycle, string $period): string
    {
        if ($cycle === 'bulanan' && preg_match('/^\d{4}-\d{2}$/', $period) === 1) {
            return CarbonImmutable::createFromFormat('!Y-m', $period)->locale('id')->translatedFormat('F Y');
        }

        return $period;
    }

    /** Pembayaran yang dicatat langsung oleh bendahara (uang sudah diterima). */
    public function recordDirect(Invoice $invoice, int $amount, string $method, string $paidOn, User $user, ?string $note = null): Payment
    {
        return DB::transaction(function () use ($invoice, $amount, $method, $paidOn, $user, $note) {
            $invoice = Invoice::whereKey($invoice->id)->lockForUpdate()->firstOrFail();
            $this->assertPayable($invoice, $amount, 'amount');

            $payment = new Payment([
                'invoice_id' => $invoice->id,
                'amount' => $amount,
                'method' => $method,
                'paid_on' => $paidOn,
                'payer_note' => $note,
                'submitted_by' => $user->id,
            ]);
            $payment->forceFill(['status' => 'diterima', 'verified_by' => $user->id, 'verified_at' => now()])->save();

            $this->refresh($invoice);

            return $payment;
        });
    }

    /** Orang tua mengunggah bukti transfer; menunggu verifikasi bendahara. */
    public function submitTransfer(Invoice $invoice, int $amount, string $paidOn, UploadedFile $proof, User $user, ?string $note = null): Payment
    {
        $path = $proof->store('payments', Payment::PROOF_DISK);

        try {
            return DB::transaction(function () use ($invoice, $amount, $paidOn, $path, $user, $note) {
                $invoice = Invoice::whereKey($invoice->id)->lockForUpdate()->firstOrFail();
                $pending = (int) $invoice->payments()->where('status', 'menunggu')->sum('amount');
                $this->assertPayable($invoice, $amount + $pending, 'amount', $pending);

                $payment = new Payment([
                    'invoice_id' => $invoice->id,
                    'amount' => $amount,
                    'method' => 'transfer',
                    'paid_on' => $paidOn,
                    'proof_path' => $path,
                    'payer_note' => $note,
                    'submitted_by' => $user->id,
                ]);
                $payment->forceFill(['status' => 'menunggu'])->save();

                return $payment;
            });
        } catch (\Throwable $exception) {
            Storage::disk(Payment::PROOF_DISK)->delete($path);

            throw $exception;
        }
    }

    /**
     * Pembayaran online yang sudah settlement di payment gateway. Idempoten per pesanan:
     * notifikasi berulang tidak membuat pembayaran ganda. Bila tagihan sudah lunas/batal atau
     * nominal melebihi sisa, uang tidak dibukukan ke tagihan dan pesanan ditandai untuk ditinjau.
     *
     * @return Payment|null pembayaran yang baru dibukukan, atau null bila sudah pernah/perlu ditinjau
     */
    public function recordGateway(OnlinePayment $order, string $paymentType, ?string $transactionId): ?Payment
    {
        return DB::transaction(function () use ($order, $paymentType, $transactionId) {
            $invoice = Invoice::whereKey($order->invoice_id)->lockForUpdate()->firstOrFail();
            $order = OnlinePayment::whereKey($order->id)->lockForUpdate()->firstOrFail();

            if ($order->status === 'settlement') {
                return null;
            }

            $order->forceFill([
                'status' => 'settlement',
                'gateway_status' => 'settlement',
                'payment_type' => mb_substr($paymentType, 0, 50),
                'transaction_id' => $transactionId ? mb_substr($transactionId, 0, 100) : null,
                'settled_at' => now(),
            ]);

            if (in_array($invoice->status, ['lunas', 'batal'], true) || $order->amount > $invoice->remaining()) {
                $order->forceFill(['needs_review' => true])->save();

                return null;
            }

            $payment = new Payment([
                'invoice_id' => $invoice->id,
                'amount' => $order->amount,
                'method' => 'online',
                'paid_on' => now()->toDateString(),
                'payer_note' => mb_substr('Midtrans '.$paymentType.($transactionId ? ' #'.$transactionId : ''), 0, 255),
                'submitted_by' => $order->requested_by,
            ]);
            $payment->forceFill(['status' => 'diterima', 'verified_at' => now()])->save();

            $order->forceFill(['payment_id' => $payment->id])->save();
            $this->refresh($invoice);

            return $payment;
        });
    }

    public function accept(Payment $payment, User $user): void
    {
        DB::transaction(function () use ($payment, $user) {
            $invoice = Invoice::whereKey($payment->invoice_id)->lockForUpdate()->firstOrFail();
            $payment = Payment::whereKey($payment->id)->lockForUpdate()->firstOrFail();

            if ($payment->status !== 'menunggu') {
                throw ValidationException::withMessages(['payment' => 'Pembayaran ini sudah diproses.']);
            }

            $this->assertPayable($invoice, $payment->amount, 'payment');

            $payment->forceFill(['status' => 'diterima', 'verified_by' => $user->id, 'verified_at' => now()])->save();
            $this->refresh($invoice);
        });
    }

    public function reject(Payment $payment, User $user, string $reason): void
    {
        DB::transaction(function () use ($payment, $user, $reason) {
            $payment = Payment::whereKey($payment->id)->lockForUpdate()->firstOrFail();

            if ($payment->status !== 'menunggu') {
                throw ValidationException::withMessages(['payment' => 'Pembayaran ini sudah diproses.']);
            }

            $payment->forceFill([
                'status' => 'ditolak',
                'rejection_reason' => $reason,
                'verified_by' => $user->id,
                'verified_at' => now(),
            ])->save();
        });
    }

    public function setDiscount(Invoice $invoice, int $discount, ?string $reason): void
    {
        DB::transaction(function () use ($invoice, $discount, $reason) {
            $invoice = Invoice::whereKey($invoice->id)->lockForUpdate()->firstOrFail();

            if ($invoice->status === 'batal') {
                throw ValidationException::withMessages(['discount' => 'Tagihan yang dibatalkan tidak bisa diubah.']);
            }

            if ($discount + $invoice->paid_amount > $invoice->amount) {
                throw ValidationException::withMessages(['discount' => 'Potongan melebihi sisa tagihan yang belum dibayar.']);
            }

            $invoice->forceFill(['discount' => $discount, 'discount_reason' => $discount > 0 ? $reason : null])->save();
            $this->refresh($invoice);
        });
    }

    public function cancel(Invoice $invoice, string $reason): void
    {
        DB::transaction(function () use ($invoice, $reason) {
            $invoice = Invoice::whereKey($invoice->id)->lockForUpdate()->firstOrFail();

            if ($invoice->payments()->whereIn('status', ['diterima', 'menunggu'])->exists()) {
                throw ValidationException::withMessages(['reason' => 'Tagihan sudah punya pembayaran diterima atau menunggu verifikasi; tidak bisa dibatalkan.']);
            }

            $invoice->forceFill(['status' => 'batal', 'cancelled_reason' => $reason])->save();
        });
    }

    /** Menghitung ulang paid_amount dan status dari pembayaran yang diterima. */
    public function refresh(Invoice $invoice): void
    {
        if ($invoice->status === 'batal') {
            return;
        }

        $paid = (int) $invoice->payments()->where('status', 'diterima')->sum('amount');
        $net = max(0, $invoice->amount - $invoice->discount);

        $invoice->forceFill([
            'paid_amount' => $paid,
            'status' => $paid >= $net ? 'lunas' : ($paid > 0 ? 'sebagian' : 'belum'),
        ])->save();
    }

    private function assertPayable(Invoice $invoice, int $amount, string $field, int $alreadyPending = 0): void
    {
        if ($invoice->status === 'batal' || $invoice->status === 'lunas') {
            throw ValidationException::withMessages([$field => 'Tagihan ini sudah '.($invoice->status === 'lunas' ? 'lunas' : 'dibatalkan').'.']);
        }

        $remaining = $invoice->remaining();

        if ($amount > $remaining) {
            $message = $alreadyPending > 0
                ? 'Jumlah melebihi sisa tagihan (Rp '.number_format($remaining - $alreadyPending, 0, ',', '.').' setelah pembayaran yang masih menunggu verifikasi).'
                : 'Jumlah melebihi sisa tagihan (Rp '.number_format($remaining, 0, ',', '.').').';

            throw ValidationException::withMessages([$field => $message]);
        }
    }
}
