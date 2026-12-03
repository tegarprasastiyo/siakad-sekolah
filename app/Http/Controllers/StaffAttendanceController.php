<?php

namespace App\Http\Controllers;

use App\Models\CalendarEvent;
use App\Models\StaffAttendance;
use App\Models\User;
use App\Services\ActivityLogger;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * AK-03: presensi mandiri GTK (masuk/pulang, jam dari server) dan rekap bulanan untuk kepegawaian.
 */
class StaffAttendanceController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $month = $this->month((string) $request->query('bulan', ''));
        $today = CarbonImmutable::today();

        $records = StaffAttendance::where('user_id', $user->id)
            ->whereDate('date', '>=', $month->toDateString())->whereDate('date', '<=', $month->endOfMonth()->toDateString())
            ->orderByDesc('date')
            ->get();
        $todayRecord = StaffAttendance::where('user_id', $user->id)->whereDate('date', $today)->first();

        return Inertia::render('staff-attendance/index', [
            'today' => [
                'date' => $today->toDateString(),
                'label' => $today->locale('id')->translatedFormat('l, d F Y'),
                'holiday' => $this->isDayOff($today),
                'record' => $todayRecord ? $this->present($todayRecord) : null,
            ],
            'month' => $this->monthProps($month),
            'records' => $records->map(fn (StaffAttendance $record) => $this->present($record))->values(),
            'summary' => $this->summarize($records),
            'lateAfter' => substr(StaffAttendance::LATE_AFTER, 0, 5),
        ]);
    }

    public function checkIn(Request $request): RedirectResponse
    {
        $user = $request->user();
        $today = CarbonImmutable::today();

        if ($this->isDayOff($today)) {
            return redirect()->back()->with('error', 'Hari ini bukan hari kerja menurut kalender sekolah.');
        }

        $record = $this->find($user->id, $today->toDateString());

        if ($record->exists) {
            return redirect()->back()->with('error', $record->status === 'hadir'
                ? 'Anda sudah absen masuk hari ini.'
                : 'Hari ini sudah tercatat '.$record->status.' oleh kepegawaian.');
        }

        $record->fill(['status' => 'hadir', 'source' => 'mandiri']);
        $record->forceFill(['check_in_at' => now()->format('H:i:s'), 'ip_address' => $request->ip(), 'recorded_by' => $user->id])->save();

        return redirect()->back()->with('success', 'Absen masuk tercatat pukul '.substr((string) $record->check_in_at, 0, 5).'.');
    }

    public function checkOut(Request $request): RedirectResponse
    {
        $record = StaffAttendance::where('user_id', $request->user()->id)->whereDate('date', CarbonImmutable::today())->first();

        if ($record === null || $record->status !== 'hadir' || $record->check_in_at === null) {
            return redirect()->back()->with('error', 'Absen masuk dulu sebelum absen pulang.');
        }

        if ($record->check_out_at !== null) {
            return redirect()->back()->with('error', 'Anda sudah absen pulang hari ini.');
        }

        $record->forceFill(['check_out_at' => now()->format('H:i:s')])->save();

        return redirect()->back()->with('success', 'Absen pulang tercatat pukul '.substr((string) $record->check_out_at, 0, 5).'.');
    }

    public function recap(Request $request): Response
    {
        $month = $this->month((string) $request->query('bulan', ''));
        [$people, $rows] = $this->recapRows($month);

        return Inertia::render('staff-attendance/recap', [
            'month' => $this->monthProps($month),
            'workingDays' => count($this->workingDays($month)),
            'rows' => $rows,
            'people' => $people->map(fn (User $user) => ['value' => (string) $user->id, 'label' => $user->name])->values(),
            'lateAfter' => substr(StaffAttendance::LATE_AFTER, 0, 5),
        ]);
    }

    /** Kepegawaian mencatat izin/sakit/dinas/alpa (atau koreksi hadir) untuk seorang GTK. */
    public function record(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'user_id' => ['required', 'integer', Rule::exists('users', 'id')],
            'date' => ['required', 'date', 'before_or_equal:today'],
            'status' => ['required', Rule::in(StaffAttendance::STATUSES)],
            'note' => ['nullable', 'required_unless:status,hadir', 'string', 'max:255'],
        ]);

        $target = User::findOrFail($data['user_id']);
        abort_unless($target->hasAnyRole(StaffAttendance::GTK_ROLES), 422, 'Pengguna ini bukan guru/tendik.');

        $record = $this->find($target->id, CarbonImmutable::parse($data['date'])->toDateString());
        $record->fill(['status' => $data['status'], 'note' => $data['note'] ?? null, 'source' => 'petugas']);
        $record->forceFill([
            'recorded_by' => $request->user()->id,
            // Status selain hadir tidak membawa jam masuk/pulang.
            'check_in_at' => $data['status'] === 'hadir' ? $record->check_in_at : null,
            'check_out_at' => $data['status'] === 'hadir' ? $record->check_out_at : null,
        ])->save();

        ActivityLogger::log('update', "Mencatat presensi GTK {$target->name} tanggal {$data['date']}: {$data['status']}", $record, 'staff_attendance');

        return redirect()->back()->with('success', "Presensi {$target->name} tercatat.");
    }

    public function export(Request $request): StreamedResponse
    {
        $month = $this->month((string) $request->query('bulan', ''));
        [, $rows] = $this->recapRows($month);

        ActivityLogger::log('export', 'Mengekspor rekap presensi GTK '.$month->format('Y-m'), null, 'staff_attendance');

        return response()->streamDownload(function () use ($rows) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['Nama', 'Peran', 'Hadir', 'Terlambat', 'Izin', 'Sakit', 'Dinas', 'Alpa', 'Tanpa Keterangan'], ';');

            foreach ($rows as $row) {
                fputcsv($out, [
                    preg_match('/^[=+\-@]/', $row['name']) === 1 ? "'".$row['name'] : $row['name'],
                    $row['roles'], $row['hadir'], $row['late'], $row['izin'], $row['sakit'], $row['dinas'], $row['alpha'], $row['missing'],
                ], ';');
            }

            fclose($out);
        }, 'presensi-gtk-'.$month->format('Y-m').'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** @return array{0: Collection<int, User>, 1: array<int, array<string, mixed>>} */
    private function recapRows(CarbonImmutable $month): array
    {
        $people = User::query()
            ->whereHas('roles', fn (Builder $query) => $query->whereIn('name', StaffAttendance::GTK_ROLES))
            ->with('roles:id,label')
            ->orderBy('name')
            ->get(['id', 'name']);

        $records = StaffAttendance::whereDate('date', '>=', $month->toDateString())->whereDate('date', '<=', $month->endOfMonth()->toDateString())
            ->whereIn('user_id', $people->pluck('id'))
            ->get()
            ->groupBy('user_id');

        $elapsed = array_filter($this->workingDays($month), fn (string $day) => $day <= CarbonImmutable::today()->toDateString());

        $rows = $people->map(function (User $user) use ($records, $elapsed) {
            $mine = $records->get($user->id, collect());
            $summary = $this->summarize($mine);
            $recorded = $mine->map(fn (StaffAttendance $record) => $record->date->toDateString())->all();

            return [
                'id' => $user->id,
                'name' => $user->name,
                'roles' => $user->roles->pluck('label')->implode(', '),
                ...$summary,
                'missing' => count(array_diff($elapsed, $recorded)),
            ];
        })->values()->all();

        return [$people, $rows];
    }

    /**
     * @param  Collection<int, StaffAttendance>  $records
     * @return array<string, int>
     */
    private function summarize(Collection $records): array
    {
        return [
            'hadir' => $records->where('status', 'hadir')->count(),
            'late' => $records->filter(fn (StaffAttendance $record) => $record->isLate())->count(),
            'izin' => $records->where('status', 'izin')->count(),
            'sakit' => $records->where('status', 'sakit')->count(),
            'dinas' => $records->where('status', 'dinas')->count(),
            'alpha' => $records->where('status', 'alpha')->count(),
        ];
    }

    /** @return array<int, string> */
    private function workingDays(CarbonImmutable $month): array
    {
        $holidays = array_flip(CalendarEvent::schoolHolidays($month->toDateString(), $month->endOfMonth()->toDateString()));
        $days = [];

        for ($day = $month; $day->lessThanOrEqualTo($month->endOfMonth()); $day = $day->addDay()) {
            if (in_array($day->isoWeekday(), StaffAttendance::WORKING_DAYS, true) && ! isset($holidays[$day->toDateString()])) {
                $days[] = $day->toDateString();
            }
        }

        return $days;
    }

    /** whereDate agar cocok di MySQL (DATE) maupun SQLite (teks bertanggal-jam). */
    private function find(int $userId, string $date): StaffAttendance
    {
        return StaffAttendance::where('user_id', $userId)->whereDate('date', $date)->first()
            ?? new StaffAttendance(['user_id' => $userId, 'date' => $date]);
    }

    private function isDayOff(CarbonImmutable $date): bool
    {
        return ! in_array($date->isoWeekday(), StaffAttendance::WORKING_DAYS, true)
            || CalendarEvent::schoolHolidays($date->toDateString(), $date->toDateString()) !== [];
    }

    /** @return array<string, mixed> */
    private function present(StaffAttendance $record): array
    {
        return [
            'id' => $record->id,
            'date' => $record->date->toDateString(),
            'check_in_at' => $record->check_in_at ? substr($record->check_in_at, 0, 5) : null,
            'check_out_at' => $record->check_out_at ? substr($record->check_out_at, 0, 5) : null,
            'status' => $record->status,
            'late' => $record->isLate(),
            'note' => $record->note,
            'source' => $record->source,
        ];
    }

    /** @return array<string, string> */
    private function monthProps(CarbonImmutable $month): array
    {
        return [
            'value' => $month->format('Y-m'),
            'label' => $month->locale('id')->translatedFormat('F Y'),
            'prev' => $month->subMonth()->format('Y-m'),
            'next' => $month->addMonth()->format('Y-m'),
        ];
    }

    private function month(string $value): CarbonImmutable
    {
        if (preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $value) === 1) {
            return CarbonImmutable::createFromFormat('!Y-m', $value)->startOfMonth();
        }

        return CarbonImmutable::now()->startOfMonth();
    }
}
