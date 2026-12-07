<?php

namespace App\Http\Controllers;

use App\Models\ArrearsLetter;
use App\Models\ArrearsReminder;
use App\Models\FeeType;
use App\Models\Invoice;
use App\Models\SchoolClass;
use App\Models\SchoolSetting;
use App\Models\Student;
use App\Services\ActivityLogger;
use App\Services\ArrearsNotifier;
use Carbon\CarbonImmutable;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Tunggakan siswa: rekap per siswa, pengingat manual ke siswa & orang tua, dan surat tunggakan bernomor.
 * "Tunggakan" = sisa tagihan belum lunas yang sudah lewat jatuh tempo; cakupan "semua" ikut menampilkan
 * tagihan yang belum jatuh tempo, tetapi pengingat dan surat selalu hanya memuat yang sudah lewat.
 */
class ArrearsController extends Controller
{
    /** Jeda minimum antar pengingat manual untuk siswa yang sama, agar orang tua tidak dibanjiri pesan. */
    private const REMINDER_COOLDOWN_HOURS = 24;

    private const MAX_BATCH = 100;

    public function __construct(private ArrearsNotifier $notifier) {}

    public function index(Request $request): Response
    {
        $filters = $this->filters($request);
        $base = $this->aggregate($filters);

        $rows = (clone $base)
            ->orderByDesc('outstanding')
            ->orderBy('students.name')
            ->paginate(25)
            ->withQueryString();

        $ids = collect($rows->items())->pluck('id')->map(fn ($id) => (int) $id)->all();

        $lastReminders = ArrearsReminder::whereIn('student_id', $ids)
            ->groupBy('student_id')
            ->pluck(DB::raw('MAX(created_at)'), 'student_id');

        $lastLetters = ArrearsLetter::whereIn('student_id', $ids)
            ->orderByDesc('id')
            ->get(['id', 'student_id', 'number', 'issued_on'])
            ->unique('student_id')
            ->keyBy('student_id');

        $contacts = Student::whereIn('id', $ids)->with(['user:id', 'guardians.user:id'])->get()
            ->mapWithKeys(fn (Student $student) => [$student->id => $this->notifier->hasRecipients($student)]);

        $rows->through(function ($row) use ($lastReminders, $lastLetters, $contacts) {
            $letter = $lastLetters->get($row->id);
            $oldest = CarbonImmutable::parse($row->oldest_due);

            return [
                'id' => (int) $row->id,
                'name' => $row->name,
                'nis' => $row->nis,
                'class_name' => $row->class_name,
                'outstanding' => (int) $row->outstanding,
                'invoices' => (int) $row->invoices,
                'oldest_due' => $oldest->toDateString(),
                'days_late' => max(0, (int) $oldest->diffInDays(today(), false)),
                'has_contacts' => (bool) ($contacts[$row->id] ?? false),
                'last_reminded_at' => isset($lastReminders[$row->id])
                    ? CarbonImmutable::parse($lastReminders[$row->id])->toDateTimeString()
                    : null,
                'last_letter' => $letter ? [
                    'id' => $letter->id,
                    'number' => $letter->number,
                    'issued_on' => $letter->issued_on->toDateString(),
                ] : null,
            ];
        });

        $summary = DB::query()->fromSub($base, 'a')
            ->selectRaw('COUNT(*) as students, COALESCE(SUM(outstanding), 0) as outstanding, COALESCE(SUM(invoices), 0) as invoices')
            ->first();

        return Inertia::render('finance/arrears', [
            'rows' => $rows,
            'filters' => $filters,
            'summary' => [
                'students' => (int) $summary->students,
                'outstanding' => (int) $summary->outstanding,
                'invoices' => (int) $summary->invoices,
                'letters_this_month' => ArrearsLetter::where('issued_on', '>=', today()->startOfMonth())->count(),
            ],
            'classOptions' => SchoolClass::orderBy('name')->get(['id', 'name'])
                ->map(fn (SchoolClass $class) => ['value' => (string) $class->id, 'label' => $class->name]),
            'feeTypes' => FeeType::orderBy('name')->get(['id', 'name'])
                ->map(fn (FeeType $fee) => ['value' => (string) $fee->id, 'label' => $fee->name]),
            'defaultPayBy' => today()->addDays(14)->toDateString(),
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $filters = $this->filters($request);
        $query = $this->aggregate($filters)->orderBy('class_name')->orderBy('students.name');

        ActivityLogger::log('export', 'Mengekspor rekap tunggakan siswa', null, 'arrears');

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['NIS', 'Nama Siswa', 'Kelas', 'Jumlah Tagihan', 'Jatuh Tempo Tertua', 'Hari Terlambat', 'Total Tunggakan'], ';');

            foreach ($query->cursor() as $row) {
                $oldest = CarbonImmutable::parse($row->oldest_due);
                fputcsv($out, [
                    self::cell($row->nis),
                    self::cell($row->name),
                    self::cell($row->class_name ?? 'Tanpa kelas'),
                    (int) $row->invoices,
                    $oldest->toDateString(),
                    max(0, (int) $oldest->diffInDays(today(), false)),
                    (int) $row->outstanding,
                ], ';');
            }

            fclose($out);
        }, 'rekap-tunggakan-'.today()->toDateString().'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    public function remind(Request $request): RedirectResponse
    {
        $ids = $this->validatedStudentIds($request);

        $sent = 0;
        $skipped = ['cooldown' => 0, 'no_contact' => 0, 'clear' => 0];
        $since = now()->subHours(self::REMINDER_COOLDOWN_HOURS);

        foreach (Student::whereIn('id', $ids)->orderBy('name')->get() as $student) {
            if (ArrearsReminder::where('student_id', $student->id)->where('created_at', '>=', $since)->exists()) {
                $skipped['cooldown']++;

                continue;
            }

            $items = $this->overdueItems($student->id);
            $total = (int) $items->sum('remaining');

            if ($total === 0) {
                $skipped['clear']++;

                continue;
            }

            if (! $this->notifier->hasRecipients($student)) {
                $skipped['no_contact']++;

                continue;
            }

            $recipients = $this->notifier->send(
                $student,
                'Pemberitahuan tunggakan '.$student->name,
                "{$student->name} memiliki {$items->count()} tagihan lewat jatuh tempo dengan total Rp ".PaymentController::rupiah($total).'. Mohon segera dilunasi atau hubungi bendahara sekolah.',
            );

            ArrearsReminder::create([
                'student_id' => $student->id,
                'sent_by' => $request->user()->id,
                'total_outstanding' => $total,
                'recipients' => $recipients,
            ]);
            $sent++;
        }

        ActivityLogger::log('create', "Mengirim pengingat tunggakan ke {$sent} siswa", null, 'arrears');

        $notes = array_filter([
            $skipped['cooldown'] ? "{$skipped['cooldown']} sudah diingatkan dalam ".self::REMINDER_COOLDOWN_HOURS.' jam terakhir' : null,
            $skipped['no_contact'] ? "{$skipped['no_contact']} tanpa akun siswa/orang tua" : null,
            $skipped['clear'] ? "{$skipped['clear']} tidak lagi menunggak" : null,
        ]);

        $message = "Pengingat terkirim untuk {$sent} siswa.".($notes ? ' Dilewati: '.implode(', ', $notes).'.' : '');

        return redirect()->back()->with($sent > 0 ? 'success' : 'error', $message);
    }

    public function issue(Request $request): RedirectResponse
    {
        $ids = $this->validatedStudentIds($request);
        $data = $request->validate([
            'pay_by' => ['required', 'date', 'after_or_equal:today', 'before_or_equal:'.today()->addDays(90)->toDateString()],
            'notify' => ['boolean'],
        ]);

        $issuedOn = today();
        $letters = [];

        $alreadyToday = 0;

        foreach (Student::whereIn('id', $ids)->orderBy('name')->get() as $student) {
            $letter = DB::transaction(function () use ($student, $issuedOn, $data, $request, &$alreadyToday) {
                // Kunci tagihan siswa agar isi surat cocok dengan saldo pada saat terbit.
                Invoice::where('student_id', $student->id)->lockForUpdate()->get(['id']);

                // Kirim ulang formulir (klik ganda, muat ulang) tidak boleh menerbitkan surat kedua di hari yang sama.
                if (ArrearsLetter::where('student_id', $student->id)->whereDate('issued_on', $issuedOn)->exists()) {
                    $alreadyToday++;

                    return null;
                }
                $items = $this->overdueItems($student->id);
                $total = (int) $items->sum('remaining');

                if ($total === 0) {
                    return null;
                }

                $year = (int) $issuedOn->format('Y');
                $sequence = (int) ArrearsLetter::where('year', $year)->lockForUpdate()->max('sequence') + 1;

                return ArrearsLetter::create([
                    'student_id' => $student->id,
                    'year' => $year,
                    'sequence' => $sequence,
                    'number' => sprintf('%03d/KEU/%s/%d', $sequence, self::romanMonth((int) $issuedOn->format('n')), $year),
                    'issued_on' => $issuedOn->toDateString(),
                    'pay_by' => $data['pay_by'],
                    'total_outstanding' => $total,
                    'items' => $items->values()->all(),
                    'issued_by' => $request->user()->id,
                ]);
            });

            if ($letter === null) {
                continue;
            }

            $letters[] = $letter->id;

            if ($request->boolean('notify')) {
                $this->notifier->send(
                    $student,
                    'Surat pemberitahuan tunggakan '.$letter->number,
                    "Sekolah menerbitkan surat pemberitahuan tunggakan untuk {$student->name} sebesar Rp ".PaymentController::rupiah($letter->total_outstanding)
                        .'. Mohon dilunasi paling lambat '.$letter->pay_by->locale('id')->translatedFormat('j F Y').'.',
                );
            }
        }

        if ($letters === []) {
            return redirect()->back()->with('error', $alreadyToday > 0
                ? 'Tidak ada surat baru: siswa terpilih sudah mendapat surat hari ini atau tidak punya tagihan lewat jatuh tempo. Cetak ulang dari kolom Tindak lanjut.'
                : 'Tidak ada surat yang diterbitkan: siswa terpilih tidak punya tagihan lewat jatuh tempo.');
        }

        ActivityLogger::log('create', 'Menerbitkan '.count($letters).' surat tunggakan', null, 'arrears');

        return redirect()->to('/keuangan/tunggakan/surat?ids='.implode(',', $letters));
    }

    public function letters(Request $request): Response
    {
        $ids = collect(explode(',', (string) $request->query('ids', '')))
            ->filter(fn ($id) => ctype_digit($id))
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->take(self::MAX_BATCH)
            ->values();

        abort_if($ids->isEmpty(), 404);

        $letters = ArrearsLetter::whereIn('id', $ids)
            ->with(['student:id,name,nis,class_id', 'student.schoolClass:id,name', 'student.guardians:id,name', 'issuer:id,name'])
            ->orderBy('sequence')
            ->get();

        abort_if($letters->isEmpty(), 404);

        $setting = SchoolSetting::current();

        return Inertia::render('finance/arrears-letters', [
            'school' => [
                'name' => $setting->school_name,
                'city' => $setting->city,
                'headmaster' => $setting->headmaster,
                'logo_url' => $setting->logo_path ? '/storage/'.$setting->logo_path : null,
                'letterhead_image_url' => $setting->letterhead_image_url,
                'letterhead_name' => $setting->letterhead_name,
                'letterhead_address' => $setting->letterhead_address,
                'letterhead_legal' => $setting->letterhead_legal,
            ],
            'letters' => $letters->map(fn (ArrearsLetter $letter) => [
                'id' => $letter->id,
                'number' => $letter->number,
                'issued_on' => $letter->issued_on->toDateString(),
                'pay_by' => $letter->pay_by->toDateString(),
                'total' => $letter->total_outstanding,
                'items' => $letter->items,
                'treasurer' => $letter->issuer?->name,
                'student' => [
                    'name' => $letter->student?->name,
                    'nis' => $letter->student?->nis,
                    'class_name' => $letter->student?->schoolClass?->name,
                    'guardian' => $letter->student?->guardians->first()?->name,
                ],
            ])->values(),
        ]);
    }

    /**
     * Tagihan terbuka siswa yang sudah lewat jatuh tempo, dengan sisa > 0.
     *
     * @return Collection<int, array{number: string, title: string, due_date: string, remaining: int}>
     */
    private function overdueItems(int $studentId): Collection
    {
        return Invoice::open()
            ->where('student_id', $studentId)
            ->whereDate('due_date', '<', today())
            ->orderBy('due_date')
            ->orderBy('id')
            ->get()
            ->map(fn (Invoice $invoice) => [
                'number' => $invoice->number(),
                'title' => $invoice->title,
                'due_date' => $invoice->due_date->toDateString(),
                'remaining' => $invoice->remaining(),
            ])
            ->filter(fn (array $item) => $item['remaining'] > 0)
            ->values();
    }

    /** @param  array{search: string, kelas: string, jenis: string, cakupan: string}  $filters */
    private function aggregate(array $filters): Builder
    {
        return DB::table('invoices')
            ->join('students', 'students.id', '=', 'invoices.student_id')
            ->leftJoin('classes', 'classes.id', '=', 'students.class_id')
            ->whereIn('invoices.status', ['belum', 'sebagian'])
            ->whereRaw('invoices.amount - invoices.discount - invoices.paid_amount > 0')
            ->when($filters['cakupan'] === 'terlambat', fn ($query) => $query->whereDate('invoices.due_date', '<', today()))
            ->when($filters['kelas'] !== '', fn ($query) => $query->where('students.class_id', (int) $filters['kelas']))
            ->when($filters['jenis'] !== '', fn ($query) => $query->where('invoices.fee_type_id', (int) $filters['jenis']))
            ->when($filters['search'] !== '', function ($query) use ($filters) {
                $term = '%'.addcslashes($filters['search'], '%_\\').'%';
                $query->where(fn ($inner) => $inner->where('students.name', 'like', $term)->orWhere('students.nis', 'like', $term));
            })
            ->groupBy('students.id', 'students.name', 'students.nis', 'classes.name')
            ->select([
                'students.id',
                'students.name',
                'students.nis',
                DB::raw('classes.name as class_name'),
                DB::raw('SUM(invoices.amount - invoices.discount - invoices.paid_amount) as outstanding'),
                DB::raw('COUNT(*) as invoices'),
                DB::raw('MIN(invoices.due_date) as oldest_due'),
            ]);
    }

    /** @return array{search: string, kelas: string, jenis: string, cakupan: string} */
    private function filters(Request $request): array
    {
        $digits = fn (string $key) => ctype_digit((string) $request->query($key, '')) ? (string) $request->query($key) : '';

        return [
            'search' => mb_substr(trim((string) $request->query('search', '')), 0, 100),
            'kelas' => $digits('kelas'),
            'jenis' => $digits('jenis'),
            'cakupan' => $request->query('cakupan') === 'semua' ? 'semua' : 'terlambat',
        ];
    }

    /** @return array<int, int> */
    private function validatedStudentIds(Request $request): array
    {
        $data = $request->validate([
            'student_ids' => ['required', 'array', 'min:1', 'max:'.self::MAX_BATCH],
            'student_ids.*' => ['integer', 'distinct', Rule::exists('students', 'id')],
        ], [
            'student_ids.required' => 'Pilih minimal satu siswa.',
            'student_ids.max' => 'Paling banyak '.self::MAX_BATCH.' siswa sekali proses.',
        ]);

        return array_map('intval', $data['student_ids']);
    }

    private static function romanMonth(int $month): string
    {
        return [1 => 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][$month] ?? 'I';
    }

    /** Mencegah CSV/formula injection saat berkas dibuka di spreadsheet. */
    private static function cell(?string $value): string
    {
        $value = (string) $value;

        return preg_match('/^[=+\-@\t\r]/', $value) === 1 ? "'".$value : $value;
    }
}
