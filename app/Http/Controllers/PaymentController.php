<?php

namespace App\Http\Controllers;

use App\Models\Invoice;
use App\Models\Payment;
use App\Models\SchoolSetting;
use App\Models\User;
use App\Notifications\FinanceNotice;
use App\Services\ActivityLogger;
use App\Services\InvoiceLedger;
use App\Support\GuardianScope;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * KEU-03..05: pencatatan pembayaran tunai, verifikasi bukti transfer, kwitansi ber-QR.
 */
class PaymentController extends Controller
{
    public function __construct(private InvoiceLedger $ledger) {}

    public function index(Request $request): Response
    {
        $status = (string) $request->query('status', 'menunggu');
        $status = array_key_exists($status, Payment::STATUS_LABELS) ? $status : 'menunggu';

        $payments = Payment::query()
            ->with(['invoice:id,title,student_id', 'invoice.student:id,name,nis,class_id', 'invoice.student.schoolClass:id,name', 'submitter:id,name', 'verifier:id,name'])
            ->where('status', $status)
            ->orderBy($status === 'menunggu' ? 'created_at' : 'verified_at', $status === 'menunggu' ? 'asc' : 'desc')
            ->paginate(25)
            ->withQueryString()
            ->through(fn (Payment $payment) => [
                ...self::present($payment),
                'invoice' => [
                    'id' => $payment->invoice?->id,
                    'number' => $payment->invoice?->number(),
                    'title' => $payment->invoice?->title,
                ],
                'student' => $payment->invoice?->student?->only(['name', 'nis']),
                'class_name' => $payment->invoice?->student?->schoolClass?->name,
            ]);

        return Inertia::render('finance/payments', [
            'payments' => $payments,
            'status' => $status,
            'counts' => collect(Payment::STATUS_LABELS)->keys()
                ->mapWithKeys(fn (string $key) => [$key => Payment::where('status', $key)->count()]),
        ]);
    }

    public function store(Request $request, Invoice $invoice): RedirectResponse
    {
        $data = $request->validate([
            'amount' => ['required', 'integer', 'min:1', 'max:1000000000'],
            'method' => ['required', Rule::in(['tunai', 'transfer'])],
            'paid_on' => ['required', 'date', 'before_or_equal:today'],
            'payer_note' => ['nullable', 'string', 'max:255'],
        ]);

        $payment = $this->ledger->recordDirect($invoice, (int) $data['amount'], $data['method'], $data['paid_on'], $request->user(), $data['payer_note'] ?? null);

        ActivityLogger::log('create', "Mencatat pembayaran {$payment->receiptNumber()} untuk {$invoice->number()} sebesar Rp {$payment->amount}", $payment, 'payments');

        return redirect()->back()->with('success', 'Pembayaran dicatat. Kwitansi '.$payment->receiptNumber().' siap dicetak.');
    }

    public function accept(Request $request, Payment $payment): RedirectResponse
    {
        $this->ledger->accept($payment, $request->user());
        $payment->refresh();

        ActivityLogger::log('update', "Menerima bukti transfer {$payment->receiptNumber()} sebesar Rp {$payment->amount}", $payment, 'payments');
        $this->notifyGuardians($payment, 'Pembayaran diterima', 'Pembayaran Rp '.self::rupiah($payment->amount).' untuk '.$payment->invoice?->title.' sudah diverifikasi. Kwitansi bisa dicetak dari aplikasi.');

        return redirect()->back()->with('success', 'Pembayaran diterima.');
    }

    public function reject(Request $request, Payment $payment): RedirectResponse
    {
        $data = $request->validate(['reason' => ['required', 'string', 'max:255']]);

        $this->ledger->reject($payment, $request->user(), $data['reason']);

        ActivityLogger::log('update', "Menolak bukti transfer #{$payment->id}: {$data['reason']}", $payment, 'payments');
        $this->notifyGuardians($payment, 'Bukti transfer ditolak', 'Bukti transfer Rp '.self::rupiah($payment->amount).' untuk '.$payment->invoice?->title.' ditolak: '.$data['reason'].'. Silakan unggah ulang.');

        return redirect()->back()->with('success', 'Bukti transfer ditolak.');
    }

    /** Bukti transfer dari disk privat: hanya bendahara/kepala sekolah dan orang tua siswa terkait. */
    public function proof(Request $request, Payment $payment): StreamedResponse
    {
        $this->authorizeView($request->user(), $payment);
        abort_if($payment->proof_path === null || ! Storage::disk(Payment::PROOF_DISK)->exists($payment->proof_path), 404);

        return Storage::disk(Payment::PROOF_DISK)->response($payment->proof_path, null, [
            'X-Content-Type-Options' => 'nosniff',
            'Content-Security-Policy' => "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
            'Cache-Control' => 'private, no-store',
        ]);
    }

    public function receipt(Request $request, Payment $payment): Response
    {
        $this->authorizeView($request->user(), $payment);
        abort_unless($payment->status === 'diterima', 404);

        $payment->load(['invoice.student.schoolClass:id,name', 'invoice.feeType:id,name', 'verifier:id,name']);
        $setting = SchoolSetting::current();
        $verifyUrl = URL::signedRoute('receipts.verify', ['payment' => $payment->id]);
        $canManage = $request->user()?->hasPermissionTo('payments.view') ?? false;

        return Inertia::render('finance/receipt', [
            'backUrl' => $canManage
                ? '/keuangan/tagihan/'.$payment->invoice_id
                : '/anak-saya/tagihan?anak='.$payment->invoice?->student_id,
            'school' => [
                'name' => $setting->school_name,
                'address' => $setting->address,
                'city' => $setting->city,
                'logo_url' => $setting->logo_path ? '/storage/'.$setting->logo_path : null,
                'letterhead_image_url' => $setting->letterhead_image_url,
                'letterhead_name' => $setting->letterhead_name,
                'letterhead_address' => $setting->letterhead_address,
                'letterhead_legal' => $setting->letterhead_legal,
            ],
            'receipt' => [
                'number' => $payment->receiptNumber(),
                'amount' => $payment->amount,
                'method' => $payment->method,
                'paid_on' => $payment->paid_on->toDateString(),
                'verified_at' => $payment->verified_at?->toDateString(),
                'treasurer' => $payment->verifier?->name,
                'invoice_number' => $payment->invoice?->number(),
                'invoice_title' => $payment->invoice?->title,
                'student' => $payment->invoice?->student?->only(['name', 'nis']),
                'class_name' => $payment->invoice?->student?->schoolClass?->name,
                'remaining' => $payment->invoice?->remaining() ?? 0,
                'verify_url' => $verifyUrl,
            ],
        ]);
    }

    /** Kwitansi gabungan dari kasir: beberapa pembayaran diterima untuk satu siswa. */
    public function combined(Request $request): Response
    {
        $payments = $this->batch((string) $request->query('ids', ''));
        abort_if($payments->contains(fn (Payment $payment) => $payment->status !== 'diterima'), 404);

        $studentIds = $payments->map(fn (Payment $payment) => $payment->invoice?->student_id)->unique();
        abort_unless($studentIds->count() === 1, 404);
        $this->authorizeView($request->user(), $payments->first());

        $student = $payments->first()->invoice->student;
        $setting = SchoolSetting::current();
        $ids = $payments->pluck('id')->implode(',');

        return Inertia::render('finance/receipt-combined', [
            'backUrl' => $request->user()?->hasPermissionTo('payments.create')
                ? '/keuangan/kasir?siswa='.$student->id
                : '/anak-saya/tagihan?anak='.$student->id,
            'school' => [
                'name' => $setting->school_name,
                'city' => $setting->city,
                'logo_url' => $setting->logo_path ? '/storage/'.$setting->logo_path : null,
                'letterhead_image_url' => $setting->letterhead_image_url,
                'letterhead_name' => $setting->letterhead_name,
                'letterhead_address' => $setting->letterhead_address,
                'letterhead_legal' => $setting->letterhead_legal,
            ],
            'receipt' => [
                'student' => $student->only(['name', 'nis']),
                'class_name' => $student->schoolClass?->name,
                'method' => $payments->first()->method,
                'paid_on' => $payments->first()->paid_on->toDateString(),
                'treasurer' => $payments->first()->verifier?->name,
                'total' => (int) $payments->sum('amount'),
                'verify_url' => URL::signedRoute('receipts.verify-batch', ['ids' => $ids]),
                'lines' => $payments->map(fn (Payment $payment) => [
                    'number' => $payment->receiptNumber(),
                    'invoice_number' => $payment->invoice?->number(),
                    'title' => $payment->invoice?->title,
                    'amount' => $payment->amount,
                    'remaining' => $payment->invoice?->remaining() ?? 0,
                ])->values(),
            ],
        ]);
    }

    /** Verifikasi publik kwitansi gabungan; data minimum seperti verifikasi kwitansi satuan. */
    public function verifyBatch(Request $request): Response
    {
        $payments = $this->batch((string) $request->query('ids', ''));
        $valid = $payments->every(fn (Payment $payment) => $payment->status === 'diterima');

        return Inertia::render('finance/receipt-verify', [
            'school' => SchoolSetting::current()->school_name,
            'valid' => $valid,
            'receipt' => $valid ? [
                'number' => $payments->map(fn (Payment $payment) => $payment->receiptNumber())->implode(', '),
                'amount' => (int) $payments->sum('amount'),
                'paid_on' => $payments->first()->paid_on->toDateString(),
                'invoice_title' => $payments->map(fn (Payment $payment) => $payment->invoice?->title)->filter()->implode(', '),
                'student' => self::maskName($payments->first()->invoice?->student?->name),
            ] : null,
        ]);
    }

    /** @return Collection<int, Payment> */
    private function batch(string $raw)
    {
        $ids = collect(explode(',', $raw))->filter(fn ($id) => ctype_digit($id))->map(fn ($id) => (int) $id)->unique()->take(30);
        abort_if($ids->isEmpty(), 404);

        $payments = Payment::whereIn('id', $ids)
            ->with(['invoice.student.schoolClass:id,name', 'verifier:id,name'])
            ->orderBy('id')
            ->get();
        abort_unless($payments->count() === $ids->count(), 404);

        return $payments;
    }

    /** Halaman publik dari QR kwitansi (tautan bertanda tangan): hanya data minimum untuk mencocokkan. */
    public function verify(Payment $payment): Response
    {
        $payment->load(['invoice.student:id,name']);

        return Inertia::render('finance/receipt-verify', [
            'school' => SchoolSetting::current()->school_name,
            'valid' => $payment->status === 'diterima',
            'receipt' => $payment->status === 'diterima' ? [
                'number' => $payment->receiptNumber(),
                'amount' => $payment->amount,
                'paid_on' => $payment->paid_on->toDateString(),
                'invoice_title' => $payment->invoice?->title,
                'student' => self::maskName($payment->invoice?->student?->name),
            ] : null,
        ]);
    }

    /** @return array<string, mixed> */
    public static function present(Payment $payment): array
    {
        return [
            'id' => $payment->id,
            'amount' => $payment->amount,
            'method' => $payment->method,
            'paid_on' => $payment->paid_on->toDateString(),
            'status' => $payment->status,
            'status_label' => Payment::STATUS_LABELS[$payment->status] ?? $payment->status,
            'receipt_number' => $payment->receiptNumber(),
            'payer_note' => $payment->payer_note,
            'rejection_reason' => $payment->rejection_reason,
            'submitted_by' => $payment->submitter?->name,
            'verified_by' => $payment->verifier?->name,
            'verified_at' => $payment->verified_at?->toDateTimeString(),
            'created_at' => $payment->created_at?->toDateTimeString(),
            'proof_url' => $payment->proof_path ? '/keuangan/pembayaran/'.$payment->id.'/bukti' : null,
            'receipt_url' => $payment->status === 'diterima' ? '/kwitansi/'.$payment->id : null,
        ];
    }

    public static function rupiah(int $value): string
    {
        return number_format($value, 0, ',', '.');
    }

    private static function maskName(?string $name): string
    {
        if ($name === null || $name === '') {
            return '—';
        }

        $parts = preg_split('/\s+/', trim($name)) ?: [];

        return collect($parts)->map(fn (string $part, int $index) => $index === 0 ? $part : mb_substr($part, 0, 1).'.')->implode(' ');
    }

    private function authorizeView(?User $user, Payment $payment): void
    {
        abort_if($user === null, 403);

        if ($user->hasPermissionTo('payments.view')) {
            return;
        }

        $studentId = (int) $payment->invoice()->value('student_id');
        GuardianScope::assertStudent($user, $studentId);
    }

    private function notifyGuardians(Payment $payment, string $title, string $body): void
    {
        $student = $payment->invoice()->with('student.guardians.user')->first()?->student;
        $users = $student?->guardians->pluck('user')->filter()->unique('id');

        if ($student !== null && $users !== null && $users->isNotEmpty()) {
            Notification::send($users, new FinanceNotice($title, $body, '/anak-saya/tagihan?anak='.$student->id));
        }
    }
}
