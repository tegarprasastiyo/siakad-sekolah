<?php

namespace App\Http\Controllers;

use App\Models\Invoice;
use App\Models\OnlinePayment;
use App\Services\ActivityLogger;
use App\Services\Payments\MidtransGateway;
use App\Support\GuardianScope;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

/**
 * KU-09: orang tua membayar sisa tagihan lewat Midtrans Snap (VA, QRIS, e-wallet).
 * Tagihan baru berubah setelah notifikasi settlement yang valid (MidtransNotificationController).
 */
class OnlinePaymentController extends Controller
{
    public function __construct(private MidtransGateway $gateway) {}

    public function store(Request $request, Invoice $invoice): Response
    {
        $user = $request->user();
        abort_if($user === null, 403);
        GuardianScope::assertStudent($user, (int) $invoice->student_id);
        abort_unless($this->gateway->enabled(), 404);

        /** @var OnlinePayment $order */
        $order = DB::transaction(function () use ($invoice, $user) {
            $invoice = Invoice::whereKey($invoice->id)->lockForUpdate()->firstOrFail();

            if (in_array($invoice->status, ['lunas', 'batal'], true)) {
                throw ValidationException::withMessages(['invoice' => 'Tagihan ini sudah '.($invoice->status === 'lunas' ? 'lunas' : 'dibatalkan').'.']);
            }

            $pendingTransfers = (int) $invoice->payments()->where('status', 'menunggu')->sum('amount');
            $amount = $invoice->remaining() - $pendingTransfers;

            if ($amount <= 0) {
                throw ValidationException::withMessages(['invoice' => 'Sisa tagihan sedang menunggu verifikasi bukti transfer.']);
            }

            $open = OnlinePayment::where('invoice_id', $invoice->id)
                ->where('status', 'pending')
                ->where('expires_at', '>', now())
                ->where('amount', $amount)
                ->whereNotNull('redirect_url')
                ->latest('id')
                ->first();

            if ($open !== null) {
                return $open;
            }

            $order = new OnlinePayment;
            $order->forceFill([
                'invoice_id' => $invoice->id,
                'order_id' => 'SIAKAD-'.$invoice->id.'-'.Str::upper(Str::random(10)),
                'amount' => $amount,
                'status' => 'pending',
                'requested_by' => $user->id,
                'expires_at' => now()->addHours(MidtransGateway::EXPIRY_HOURS),
            ])->save();

            return $order;
        });

        if ($order->redirect_url === null) {
            try {
                $snap = $this->gateway->createTransaction([
                    'transaction_details' => ['order_id' => $order->order_id, 'gross_amount' => $order->amount],
                    'item_details' => [[
                        'id' => 'INV-'.$invoice->id,
                        'price' => $order->amount,
                        'quantity' => 1,
                        'name' => mb_substr($invoice->title, 0, 50),
                    ]],
                    // Data pelanggan seminimal mungkin: nama saja, tanpa email/HP.
                    'customer_details' => ['first_name' => mb_substr($user->name, 0, 50)],
                    'enabled_payments' => MidtransGateway::ENABLED_PAYMENTS,
                    'expiry' => ['unit' => 'hour', 'duration' => MidtransGateway::EXPIRY_HOURS],
                    'callbacks' => ['finish' => url('/anak-saya/tagihan?anak='.$invoice->student_id)],
                ]);
            } catch (Throwable $e) {
                $order->forceFill(['status' => 'failed', 'gateway_status' => 'create_failed'])->save();
                Log::error('Gagal membuat transaksi Midtrans', ['order_id' => $order->order_id, 'error' => $e->getMessage()]);

                throw ValidationException::withMessages(['invoice' => 'Pembayaran online sedang tidak bisa dibuat. Coba lagi nanti atau kirim bukti transfer.']);
            }

            $order->forceFill(['snap_token' => $snap['token'], 'redirect_url' => $snap['redirect_url']])->save();
            ActivityLogger::log('create', "Membuat pembayaran online {$order->order_id} untuk {$invoice->number()} sebesar Rp {$order->amount}", $order, 'payments');
        }

        return Inertia::location($order->redirect_url);
    }
}
