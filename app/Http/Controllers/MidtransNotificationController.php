<?php

namespace App\Http\Controllers;

use App\Models\OnlinePayment;
use App\Models\Student;
use App\Models\User;
use App\Notifications\FinanceNotice;
use App\Services\ActivityLogger;
use App\Services\InvoiceLedger;
use App\Services\Payments\MidtransGateway;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;

/**
 * Webhook notifikasi Midtrans (HTTP POST JSON). Tanpa sesi & CSRF, jadi satu-satunya
 * bukti keaslian adalah signature_key; nominal juga dicocokkan dengan pesanan tersimpan.
 */
class MidtransNotificationController extends Controller
{
    public function __construct(
        private MidtransGateway $gateway,
        private InvoiceLedger $ledger,
    ) {}

    public function __invoke(Request $request): JsonResponse
    {
        $payload = $request->json()->all() ?: $request->all();

        if (! $this->gateway->hasValidSignature($payload)) {
            Log::warning('Notifikasi Midtrans dengan tanda tangan tidak valid', ['ip' => $request->ip(), 'order_id' => $payload['order_id'] ?? null]);

            return response()->json(['message' => 'Tanda tangan tidak valid.'], 403);
        }

        $order = OnlinePayment::where('order_id', $payload['order_id'])->first();
        if ($order === null) {
            return response()->json(['message' => 'Pesanan tidak dikenal.'], 404);
        }

        if ((int) round((float) $payload['gross_amount']) !== $order->amount) {
            Log::warning('Nominal notifikasi Midtrans tidak cocok', ['order_id' => $order->order_id]);

            return response()->json(['message' => 'Nominal tidak cocok.'], 422);
        }

        $status = (string) ($payload['transaction_status'] ?? '');
        $fraud = (string) ($payload['fraud_status'] ?? '');
        $type = (string) ($payload['payment_type'] ?? 'online');
        $transactionId = isset($payload['transaction_id']) ? (string) $payload['transaction_id'] : null;

        match (true) {
            $status === 'settlement', $status === 'capture' && $fraud === 'accept' => $this->settle($order, $type, $transactionId),
            in_array($status, ['refund', 'partial_refund', 'chargeback'], true) => $this->flag($order, $status),
            default => $this->track($order, $status, $fraud),
        };

        return response()->json(['ok' => true]);
    }

    private function settle(OnlinePayment $order, string $type, ?string $transactionId): void
    {
        $alreadyFlagged = $order->needs_review;
        $payment = $this->ledger->recordGateway($order, $type, $transactionId);
        $order->refresh();
        $invoice = $order->invoice()->with('student.guardians.user')->first();

        if ($payment !== null) {
            ActivityLogger::log('create', "Pembayaran online {$order->order_id} diterima (Rp {$payment->amount})", $payment, 'payments');
            $this->notifyGuardians($invoice?->student, 'Pembayaran online diterima',
                'Pembayaran Rp '.PaymentController::rupiah($payment->amount).' untuk '.$invoice?->title.' sudah diterima. Kwitansi bisa diunduh di aplikasi.');

            return;
        }

        if ($order->needs_review && ! $alreadyFlagged) {
            ActivityLogger::log('update', "Pembayaran online {$order->order_id} masuk tetapi tagihan sudah lunas/berubah; perlu ditinjau", $order, 'payments');
            $treasurers = User::whereHas('roles', fn ($query) => $query->where('name', 'bendahara'))->get();
            if ($treasurers->isNotEmpty()) {
                Notification::send($treasurers, new FinanceNotice(
                    'Pembayaran online perlu ditinjau',
                    'Pembayaran online Rp '.PaymentController::rupiah($order->amount).' untuk '.$invoice?->title.' masuk setelah tagihan lunas atau berubah. Periksa di dasbor Midtrans untuk pengembalian dana.',
                    '/keuangan/tagihan/'.$order->invoice_id,
                    mail: true,
                ));
            }
        }
    }

    private function flag(OnlinePayment $order, string $status): void
    {
        $order->forceFill(['gateway_status' => $status, 'needs_review' => true])->save();
        ActivityLogger::log('update', "Pembayaran online {$order->order_id} berstatus {$status} di Midtrans; perlu ditinjau bendahara", $order, 'payments');
    }

    /** Status non-final atau gagal: hanya mengubah pesanan yang belum settlement. */
    private function track(OnlinePayment $order, string $status, string $fraud): void
    {
        DB::transaction(function () use ($order, $status, $fraud) {
            $order = OnlinePayment::whereKey($order->id)->lockForUpdate()->firstOrFail();
            if ($order->status === 'settlement') {
                return;
            }

            $next = match ($status) {
                'expire' => 'expired',
                'cancel' => 'cancelled',
                'deny', 'failure' => 'failed',
                'capture' => $fraud === 'challenge' ? 'pending' : 'failed',
                default => 'pending',
            };

            $order->forceFill(['status' => $next, 'gateway_status' => mb_substr($status, 0, 30) ?: null])->save();
        });
    }

    private function notifyGuardians(?Student $student, string $title, string $body): void
    {
        $users = $student?->guardians->pluck('user')->filter()->unique('id') ?? collect();

        if ($users->isNotEmpty()) {
            Notification::send($users, new FinanceNotice($title, $body, '/anak-saya/tagihan?anak='.$student->id));
        }
    }
}
