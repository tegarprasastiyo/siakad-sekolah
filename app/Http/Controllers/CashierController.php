<?php

namespace App\Http\Controllers;

use App\Models\Invoice;
use App\Models\Payment;
use App\Models\Student;
use App\Services\ActivityLogger;
use App\Services\InvoiceLedger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Kasir bendahara: cari siswa, bayar beberapa tagihan sekaligus, lalu cetak satu kwitansi gabungan.
 * Setiap tagihan tetap mendapat baris pembayaran sendiri lewat InvoiceLedger.
 */
class CashierController extends Controller
{
    public function __construct(private InvoiceLedger $ledger) {}

    public function index(Request $request): Response
    {
        $search = mb_substr(trim((string) $request->query('cari', '')), 0, 100);
        $studentId = ctype_digit((string) $request->query('siswa', '')) ? (int) $request->query('siswa') : null;

        $results = [];
        if ($search !== '' && $studentId === null) {
            $term = '%'.addcslashes($search, '%_\\').'%';
            $results = Student::query()
                ->with('schoolClass:id,name')
                ->where(fn ($query) => $query->where('name', 'like', $term)->orWhere('nis', 'like', $term)->orWhere('nisn', 'like', $term))
                ->withSum(['invoices as outstanding' => fn ($query) => $query->whereIn('status', ['belum', 'sebagian'])], DB::raw('amount - discount - paid_amount'))
                ->orderBy('name')
                ->limit(15)
                ->get()
                ->map(fn (Student $student) => [
                    'id' => $student->id,
                    'name' => $student->name,
                    'nis' => $student->nis,
                    'class_name' => $student->schoolClass?->name,
                    'status' => $student->status,
                    'outstanding' => (int) $student->outstanding,
                ])
                ->all();
        }

        $student = $studentId !== null ? Student::with('schoolClass:id,name')->find($studentId) : null;

        return Inertia::render('finance/cashier', [
            'search' => $search,
            'results' => $results,
            'student' => $student ? [
                'id' => $student->id,
                'name' => $student->name,
                'nis' => $student->nis,
                'class_name' => $student->schoolClass?->name,
                'status' => $student->status,
            ] : null,
            'invoices' => $student ? Invoice::open()
                ->where('student_id', $student->id)
                ->withSum(['payments as pending' => fn ($query) => $query->where('status', 'menunggu')], 'amount')
                ->orderBy('due_date')
                ->orderBy('id')
                ->get()
                ->map(fn (Invoice $invoice) => [
                    'id' => $invoice->id,
                    'number' => $invoice->number(),
                    'title' => $invoice->title,
                    'due_date' => $invoice->due_date->toDateString(),
                    'overdue' => $invoice->isOverdue(),
                    'remaining' => $invoice->remaining(),
                    'pending' => (int) $invoice->pending,
                ])
                ->filter(fn (array $row) => $row['remaining'] > 0)
                ->values() : [],
            'history' => $student ? Payment::query()
                ->whereHas('invoice', fn ($query) => $query->where('student_id', $student->id))
                ->where('status', 'diterima')
                ->with('invoice:id,title')
                ->orderByDesc('paid_on')
                ->orderByDesc('id')
                ->limit(10)
                ->get()
                ->map(fn (Payment $payment) => [
                    'id' => $payment->id,
                    'number' => $payment->receiptNumber(),
                    'title' => $payment->invoice?->title,
                    'amount' => $payment->amount,
                    'method' => $payment->method,
                    'paid_on' => $payment->paid_on->toDateString(),
                ]) : [],
        ]);
    }

    public function store(Request $request, Student $student): RedirectResponse
    {
        $data = $request->validate([
            'items' => ['required', 'array', 'min:1', 'max:30'],
            'items.*.invoice_id' => ['required', 'integer', 'distinct', Rule::exists('invoices', 'id')->where('student_id', $student->id)],
            'items.*.amount' => ['required', 'integer', 'min:1', 'max:1000000000'],
            'method' => ['required', Rule::in(['tunai', 'transfer'])],
            'paid_on' => ['required', 'date', 'before_or_equal:today'],
            'payer_note' => ['nullable', 'string', 'max:255'],
        ], [
            'items.required' => 'Pilih minimal satu tagihan.',
            'items.*.invoice_id.exists' => 'Tagihan tidak ditemukan untuk siswa ini.',
        ]);

        $payments = DB::transaction(function () use ($data, $request) {
            $created = [];

            foreach ($data['items'] as $index => $item) {
                try {
                    $created[] = $this->ledger->recordDirect(
                        Invoice::findOrFail($item['invoice_id']),
                        (int) $item['amount'],
                        $data['method'],
                        $data['paid_on'],
                        $request->user(),
                        $data['payer_note'] ?? null,
                    );
                } catch (ValidationException $exception) {
                    throw ValidationException::withMessages([
                        "items.{$index}.amount" => collect($exception->errors())->flatten()->first(),
                    ]);
                }
            }

            return $created;
        });

        $total = array_sum(array_map(fn (Payment $payment) => $payment->amount, $payments));
        $numbers = implode(', ', array_map(fn (Payment $payment) => $payment->receiptNumber(), $payments));
        ActivityLogger::log('create', "Kasir: mencatat {$numbers} untuk {$student->name} sebesar Rp {$total}", $student, 'payments');

        $ids = array_map(fn (Payment $payment) => $payment->id, $payments);

        return redirect()
            ->to(count($ids) === 1 ? '/kwitansi/'.$ids[0] : '/kwitansi/gabungan?ids='.implode(',', $ids))
            ->with('success', 'Pembayaran Rp '.PaymentController::rupiah($total).' dicatat.');
    }
}
