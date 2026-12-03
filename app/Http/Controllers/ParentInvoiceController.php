<?php

namespace App\Http\Controllers;

use App\Models\Invoice;
use App\Models\OnlinePayment;
use App\Models\Payment;
use App\Models\Student;
use App\Models\User;
use App\Notifications\FinanceNotice;
use App\Services\ActivityLogger;
use App\Services\InvoiceLedger;
use App\Services\Payments\MidtransGateway;
use App\Support\GuardianScope;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;
use Inertia\Inertia;
use Inertia\Response;

/**
 * OT-05 / KEU-04: orang tua melihat tagihan anak dan mengunggah bukti transfer.
 * Semua akses dibatasi GuardianScope; tagihan anak lain ditolak 403.
 */
class ParentInvoiceController extends Controller
{
    public function __construct(
        private InvoiceLedger $ledger,
        private MidtransGateway $gateway,
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_if($user === null, 403);

        $children = GuardianScope::children($user);
        $requested = $request->integer('anak');

        if ($requested > 0) {
            GuardianScope::assertStudent($user, $requested);
        }

        /** @var Student|null $child */
        $child = $requested > 0 ? $children->firstWhere('id', $requested) : $children->first();

        $invoices = $child === null ? collect() : Invoice::with([
            'payments' => fn ($query) => $query->orderByDesc('id'),
            'onlinePayments' => fn ($query) => $query->where('status', 'pending')->where('expires_at', '>', now())->whereNotNull('redirect_url')->latest('id'),
        ])
            ->where('student_id', $child->id)
            ->where('status', '!=', 'batal')
            ->orderByRaw("CASE status WHEN 'lunas' THEN 1 ELSE 0 END")
            ->orderBy('due_date')
            ->get();

        return Inertia::render('parent/invoices', [
            'children' => $children->map(fn (Student $student) => [
                'id' => $student->id,
                'name' => $student->name,
                'class_name' => $student->schoolClass?->name,
            ])->values(),
            'child' => $child ? ['id' => $child->id, 'name' => $child->name, 'class_name' => $child->schoolClass?->name] : null,
            'online_enabled' => $this->gateway->enabled(),
            'outstanding' => $invoices->sum(fn (Invoice $invoice) => $invoice->remaining()),
            'invoices' => $invoices->map(fn (Invoice $invoice) => [
                'id' => $invoice->id,
                'number' => $invoice->number(),
                'title' => $invoice->title,
                'amount' => $invoice->amount,
                'discount' => $invoice->discount,
                'paid' => $invoice->paid_amount,
                'remaining' => $invoice->remaining(),
                'pending' => (int) $invoice->payments->where('status', 'menunggu')->sum('amount'),
                'due_date' => $invoice->due_date->toDateString(),
                'status' => $invoice->status,
                'status_label' => $invoice->statusLabel(),
                'overdue' => $invoice->isOverdue(),
                'payments' => $invoice->payments->map(fn (Payment $payment) => PaymentController::present($payment))->values(),
                'online' => ($open = $invoice->onlinePayments->first()) instanceof OnlinePayment
                    ? ['amount' => $open->amount, 'expires_at' => $open->expires_at->toDateTimeString()]
                    : null,
            ])->values(),
        ]);
    }

    public function store(Request $request, Invoice $invoice): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 403);
        GuardianScope::assertStudent($user, (int) $invoice->student_id);

        $data = $request->validate([
            'amount' => ['required', 'integer', 'min:1', 'max:1000000000'],
            'paid_on' => ['required', 'date', 'before_or_equal:today'],
            'proof' => ['required', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:4096'],
            'payer_note' => ['nullable', 'string', 'max:255'],
        ]);

        $payment = $this->ledger->submitTransfer($invoice, (int) $data['amount'], $data['paid_on'], $request->file('proof'), $user, $data['payer_note'] ?? null);

        ActivityLogger::log('create', "Mengunggah bukti transfer untuk {$invoice->number()} sebesar Rp {$payment->amount}", $payment, 'payments');

        $treasurers = User::whereHas('roles', fn ($query) => $query->where('name', 'bendahara'))->get();
        if ($treasurers->isNotEmpty()) {
            Notification::send($treasurers, new FinanceNotice(
                'Bukti transfer menunggu verifikasi',
                'Ada bukti transfer Rp '.PaymentController::rupiah($payment->amount).' untuk '.$invoice->title.'.',
                '/keuangan/pembayaran',
                mail: false,
            ));
        }

        return redirect()->back()->with('success', 'Bukti transfer terkirim. Bendahara akan memverifikasinya.');
    }
}
