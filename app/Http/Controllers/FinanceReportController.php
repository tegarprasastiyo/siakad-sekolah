<?php

namespace App\Http\Controllers;

use App\Models\Invoice;
use App\Models\Payment;
use App\Services\ActivityLogger;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * KEU-06: penerimaan per periode, tunggakan per kelas, dan daftar penunggak terbesar.
 */
class FinanceReportController extends Controller
{
    public function index(Request $request): Response
    {
        [$from, $to] = $this->range($request);

        $received = Payment::query()
            ->join('invoices', 'invoices.id', '=', 'payments.invoice_id')
            ->join('fee_types', 'fee_types.id', '=', 'invoices.fee_type_id')
            ->where('payments.status', 'diterima')
            ->whereBetween('payments.paid_on', [$from, $to]);

        $byFee = (clone $received)
            ->groupBy('fee_types.id', 'fee_types.name')
            ->orderBy('fee_types.name')
            ->get([DB::raw('fee_types.name as name'), DB::raw('SUM(payments.amount) as total'), DB::raw('COUNT(*) as count')])
            ->map(fn ($row) => ['name' => $row->name, 'total' => (int) $row->total, 'count' => (int) $row->count]);

        $byMethod = (clone $received)
            ->groupBy('payments.method')
            ->get([DB::raw('payments.method as method'), DB::raw('SUM(payments.amount) as total')])
            ->mapWithKeys(fn ($row) => [$row->method => (int) $row->total]);

        $arrearsByClass = Invoice::query()
            ->join('students', 'students.id', '=', 'invoices.student_id')
            ->leftJoin('classes', 'classes.id', '=', 'students.class_id')
            ->whereIn('invoices.status', ['belum', 'sebagian'])
            ->groupBy('classes.id', 'classes.name')
            ->orderBy('classes.name')
            ->get([
                DB::raw('classes.name as class_name'),
                DB::raw('SUM(invoices.amount - invoices.discount - invoices.paid_amount) as outstanding'),
                DB::raw('COUNT(DISTINCT invoices.student_id) as students'),
                DB::raw('SUM(CASE WHEN invoices.due_date < CURRENT_DATE THEN 1 ELSE 0 END) as overdue'),
            ])
            ->map(fn ($row) => [
                'class_name' => $row->class_name ?? 'Tanpa kelas',
                'outstanding' => (int) $row->outstanding,
                'students' => (int) $row->students,
                'overdue' => (int) $row->overdue,
            ]);

        $topArrears = Invoice::query()
            ->join('students', 'students.id', '=', 'invoices.student_id')
            ->leftJoin('classes', 'classes.id', '=', 'students.class_id')
            ->whereIn('invoices.status', ['belum', 'sebagian'])
            ->groupBy('students.id', 'students.name', 'students.nis', 'classes.name')
            ->orderByDesc(DB::raw('SUM(invoices.amount - invoices.discount - invoices.paid_amount)'))
            ->limit(20)
            ->get([
                DB::raw('students.name as name'),
                DB::raw('students.nis as nis'),
                DB::raw('classes.name as class_name'),
                DB::raw('SUM(invoices.amount - invoices.discount - invoices.paid_amount) as outstanding'),
                DB::raw('MIN(invoices.due_date) as oldest_due'),
            ])
            ->map(fn ($row) => [
                'name' => $row->name,
                'nis' => $row->nis,
                'class_name' => $row->class_name,
                'outstanding' => (int) $row->outstanding,
                'oldest_due' => $row->oldest_due ? CarbonImmutable::parse($row->oldest_due)->toDateString() : null,
            ]);

        return Inertia::render('finance/reports', [
            'range' => ['dari' => $from, 'sampai' => $to],
            'received' => [
                'total' => (int) $byFee->sum('total'),
                'count' => (int) $byFee->sum('count'),
                'tunai' => (int) ($byMethod['tunai'] ?? 0),
                'transfer' => (int) ($byMethod['transfer'] ?? 0),
                'online' => (int) ($byMethod['online'] ?? 0),
                'by_fee' => $byFee->values(),
            ],
            'arrears' => [
                'total' => (int) $arrearsByClass->sum('outstanding'),
                'by_class' => $arrearsByClass->values(),
                'top' => $topArrears->values(),
            ],
        ]);
    }

    /** Ekspor penerimaan (pembayaran diterima) dalam rentang tanggal ke CSV. */
    public function export(Request $request): StreamedResponse
    {
        [$from, $to] = $this->range($request);

        ActivityLogger::log('export', "Mengekspor penerimaan {$from} s.d. {$to}", null, 'finance_reports');

        $rows = Payment::with(['invoice:id,title,student_id', 'invoice.student:id,name,nis,class_id', 'invoice.student.schoolClass:id,name'])
            ->where('status', 'diterima')
            ->whereBetween('paid_on', [$from, $to])
            ->orderBy('paid_on')
            ->orderBy('id');

        return response()->streamDownload(function () use ($rows) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['Tanggal', 'No. Kwitansi', 'NIS', 'Nama Siswa', 'Kelas', 'Tagihan', 'Metode', 'Jumlah'], ';');

            $rows->chunk(500, function ($payments) use ($out) {
                foreach ($payments as $payment) {
                    fputcsv($out, [
                        $payment->paid_on->toDateString(),
                        $payment->receiptNumber(),
                        self::cell($payment->invoice?->student?->nis),
                        self::cell($payment->invoice?->student?->name),
                        self::cell($payment->invoice?->student?->schoolClass?->name),
                        self::cell($payment->invoice?->title),
                        $payment->method,
                        $payment->amount,
                    ], ';');
                }
            });

            fclose($out);
        }, "penerimaan-{$from}-{$to}.csv", ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** Mencegah CSV/formula injection saat berkas dibuka di spreadsheet. */
    private static function cell(?string $value): string
    {
        $value = (string) $value;

        return preg_match('/^[=+\-@\t\r]/', $value) === 1 ? "'".$value : $value;
    }

    /** @return array{0: string, 1: string} */
    private function range(Request $request): array
    {
        $parse = function (string $value, CarbonImmutable $fallback): CarbonImmutable {
            if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $value) === 1) {
                try {
                    return CarbonImmutable::createFromFormat('!Y-m-d', $value);
                } catch (\Throwable) {
                    return $fallback;
                }
            }

            return $fallback;
        };

        $from = $parse((string) $request->query('dari', ''), CarbonImmutable::now()->startOfMonth());
        $to = $parse((string) $request->query('sampai', ''), CarbonImmutable::now());

        if ($to->lessThan($from)) {
            [$from, $to] = [$to, $from];
        }

        return [$from->toDateString(), $to->toDateString()];
    }
}
