<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\FeeType;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Services\ActivityLogger;
use App\Services\InvoiceLedger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * KEU-02: tagihan per siswa, pembuatan massal per kelas, potongan, pembatalan.
 */
class InvoiceController extends Controller
{
    public function __construct(private InvoiceLedger $ledger) {}

    public function index(Request $request): Response
    {
        $filters = [
            'search' => trim((string) $request->query('search', '')),
            'kelas' => (string) $request->query('kelas', ''),
            'status' => (string) $request->query('status', ''),
            'jenis' => (string) $request->query('jenis', ''),
        ];

        $invoices = Invoice::query()
            ->with(['student:id,name,nis,class_id', 'student.schoolClass:id,name'])
            ->withCount(['payments as pending_count' => fn ($query) => $query->where('status', 'menunggu')])
            ->when($filters['search'] !== '', fn ($query) => $query->whereHas('student', fn ($student) => $student
                ->where(fn ($match) => $match
                    ->where('name', 'like', "%{$filters['search']}%")
                    ->orWhere('nis', 'like', "%{$filters['search']}%"))))
            ->when($filters['kelas'] !== '', fn ($query) => $query->whereHas('student', fn ($student) => $student->where('class_id', (int) $filters['kelas'])))
            ->when($filters['status'] === 'terlambat', fn ($query) => $query->open()->whereDate('due_date', '<', today()))
            ->when(in_array($filters['status'], Invoice::STATUSES, true), fn ($query) => $query->where('status', $filters['status']))
            ->when($filters['jenis'] !== '', fn ($query) => $query->where('fee_type_id', (int) $filters['jenis']))
            ->orderByRaw("CASE status WHEN 'batal' THEN 2 WHEN 'lunas' THEN 1 ELSE 0 END")
            ->orderBy('due_date')
            ->orderBy('id')
            ->paginate(25)
            ->withQueryString()
            ->through(fn (Invoice $invoice) => $this->row($invoice));

        $live = Invoice::where('status', '!=', 'batal');

        return Inertia::render('finance/invoices', [
            'invoices' => $invoices,
            'filters' => $filters,
            'summary' => [
                'billed' => (int) (clone $live)->sum('amount') - (int) (clone $live)->sum('discount'),
                'received' => (int) (clone $live)->sum('paid_amount'),
                'overdue' => Invoice::open()->whereDate('due_date', '<', today())->count(),
                'pending' => Payment::where('status', 'menunggu')->count(),
            ],
            'classOptions' => SchoolClass::orderBy('name')->get(['id', 'name'])
                ->map(fn (SchoolClass $class) => ['value' => (string) $class->id, 'label' => $class->name]),
            'feeTypes' => FeeType::orderBy('name')->get(['id', 'name', 'billing_cycle', 'amount', 'is_active'])
                ->map(fn (FeeType $fee) => [
                    'value' => (string) $fee->id,
                    'label' => $fee->name,
                    'cycle' => $fee->billing_cycle,
                    'amount' => $fee->amount,
                    'active' => $fee->is_active,
                ]),
        ]);
    }

    public function generate(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'fee_type_id' => ['required', Rule::exists('fee_types', 'id')->where('is_active', true)],
            'class_ids' => ['required', 'array', 'min:1'],
            'class_ids.*' => ['integer', 'exists:classes,id'],
            'period' => ['nullable', 'string', 'max:20'],
            'due_date' => ['required', 'date'],
            'amount' => ['nullable', 'integer', 'min:1', 'max:1000000000'],
        ]);

        $fee = FeeType::findOrFail($data['fee_type_id']);
        $period = trim((string) ($data['period'] ?? ''));

        if ($fee->billing_cycle === 'bulanan' && preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $period) !== 1) {
            return redirect()->back()->withErrors(['period' => 'Periode tagihan bulanan harus berupa bulan (contoh 2026-07).']);
        }

        if ($fee->billing_cycle !== 'sekali' && $period === '') {
            return redirect()->back()->withErrors(['period' => 'Periode wajib diisi untuk biaya berulang (contoh: 2026/2027 atau Ganjil 2026).']);
        }

        $studentIds = Student::active()
            ->whereIn('class_id', $data['class_ids'])
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->all();

        if ($studentIds === []) {
            return redirect()->back()->withErrors(['class_ids' => 'Tidak ada siswa aktif di kelas yang dipilih.']);
        }

        $result = $this->ledger->generate(
            $fee,
            $studentIds,
            $period,
            $data['due_date'],
            (int) ($data['amount'] ?? $fee->amount),
            AcademicYear::active()->orderByDesc('start_date')->value('id'),
            $request->user()?->id,
        );

        ActivityLogger::log('create', "Membuat {$result['created']} tagihan {$fee->name} {$period}", null, 'invoices');

        $message = "{$result['created']} tagihan dibuat.";
        if ($result['skipped'] > 0) {
            $message .= " {$result['skipped']} siswa dilewati karena sudah punya tagihan periode ini.";
        }

        return redirect()->back()->with('success', $message);
    }

    public function show(Invoice $invoice): Response
    {
        $invoice->load(['student:id,name,nis,class_id', 'student.schoolClass:id,name', 'feeType:id,name', 'payments.submitter:id,name', 'payments.verifier:id,name']);

        return Inertia::render('finance/invoice-show', [
            'invoice' => [
                ...$this->row($invoice),
                'discount_reason' => $invoice->discount_reason,
                'cancelled_reason' => $invoice->cancelled_reason,
                'fee_type' => $invoice->feeType?->name,
            ],
            'payments' => $invoice->payments->sortByDesc('id')->values()->map(fn (Payment $payment) => PaymentController::present($payment)),
        ]);
    }

    public function update(Request $request, Invoice $invoice): RedirectResponse
    {
        $data = $request->validate([
            'discount' => ['required', 'integer', 'min:0', 'max:1000000000'],
            'discount_reason' => ['nullable', 'required_unless:discount,0', 'string', 'max:255'],
            'due_date' => ['required', 'date'],
        ]);

        $this->ledger->setDiscount($invoice, (int) $data['discount'], $data['discount_reason'] ?? null);
        $invoice->forceFill(['due_date' => $data['due_date']])->save();

        ActivityLogger::log('update', "Mengubah tagihan {$invoice->number()}: potongan Rp {$data['discount']}", $invoice, 'invoices');

        return redirect()->back()->with('success', 'Tagihan diperbarui.');
    }

    public function cancel(Request $request, Invoice $invoice): RedirectResponse
    {
        $data = $request->validate(['reason' => ['required', 'string', 'max:255']]);

        $this->ledger->cancel($invoice, $data['reason']);

        ActivityLogger::log('update', "Membatalkan tagihan {$invoice->number()}: {$data['reason']}", $invoice, 'invoices');

        return redirect()->back()->with('success', 'Tagihan dibatalkan.');
    }

    /** @return array<string, mixed> */
    private function row(Invoice $invoice): array
    {
        return [
            'id' => $invoice->id,
            'number' => $invoice->number(),
            'title' => $invoice->title,
            'student' => $invoice->student?->only(['id', 'name', 'nis']),
            'class_name' => $invoice->student?->schoolClass?->name,
            'amount' => $invoice->amount,
            'discount' => $invoice->discount,
            'paid' => $invoice->paid_amount,
            'remaining' => $invoice->remaining(),
            'due_date' => $invoice->due_date->toDateString(),
            'status' => $invoice->status,
            'status_label' => $invoice->statusLabel(),
            'overdue' => $invoice->isOverdue(),
            'pending_count' => (int) ($invoice->pending_count ?? $invoice->payments()->where('status', 'menunggu')->count()),
        ];
    }
}
