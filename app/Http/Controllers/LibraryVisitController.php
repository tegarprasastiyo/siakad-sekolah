<?php

namespace App\Http\Controllers;

use App\Models\LibraryVisit;
use App\Services\ActivityLogger;
use App\Support\LibraryMember;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Perpustakaan: absen digital (pindai/ketik nomor kartu) dan buku tamu pengunjung.
 */
class LibraryVisitController extends Controller
{
    /** Pindaian ulang anggota yang sama dalam rentang ini dianggap ganda. */
    private const DUPLICATE_MINUTES = 60;

    public function checkInPage(): Response
    {
        $today = today();

        return Inertia::render('library/check-in', [
            'recent' => LibraryVisit::query()->whereDate('visited_at', $today)->latest('visited_at')->latest('id')->limit(15)->get()
                ->map(fn (LibraryVisit $visit) => [
                    'id' => $visit->id,
                    'name' => $visit->name,
                    'detail' => $visit->detail,
                    'member_type' => $visit->member_type,
                    'purpose' => $visit->purpose,
                    'time' => $visit->visited_at->format('H:i'),
                ]),
            'today' => $this->countsByType(LibraryVisit::query()->whereDate('visited_at', $today)),
            'purposes' => RoomController::options(LibraryVisit::PURPOSES),
            'member_types' => LibraryVisit::MEMBER_TYPES,
        ]);
    }

    public function checkIn(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:50'],
            'purpose' => ['required', Rule::in(array_keys(LibraryVisit::PURPOSES))],
        ], [
            'code.required' => 'Pindai kartu atau ketik NIS/NIP.',
        ]);

        $member = LibraryMember::resolve($data['code']);
        if ($member === null) {
            throw ValidationException::withMessages(['code' => 'Nomor tidak dikenali. Gunakan NIS/NISN siswa aktif atau NIP/NUPTK guru dan tendik; tamu dicatat di Buku Tamu.']);
        }

        $previous = LibraryVisit::query()
            ->where('member_type', $member['member_type'])
            ->where('student_id', $member['student_id'])
            ->where('teacher_id', $member['teacher_id'])
            ->where('staff_id', $member['staff_id'])
            ->where('visited_at', '>=', now()->subMinutes(self::DUPLICATE_MINUTES))
            ->latest('visited_at')
            ->first();
        if ($previous !== null) {
            throw ValidationException::withMessages(['code' => "{$member['name']} sudah tercatat pukul {$previous->visited_at->format('H:i')}."]);
        }

        LibraryVisit::create([
            ...$member,
            'purpose' => $data['purpose'],
            'method' => 'digital',
            'visited_at' => now(),
            'recorded_by' => $request->user()->id,
        ]);

        return redirect()->back()->with('success', "Selamat datang, {$member['name']}!");
    }

    public function index(Request $request): Response
    {
        [$month, $start] = $this->month($request);
        $type = (string) $request->query('jenis', '');
        $search = trim((string) $request->query('search', ''));

        $visits = $this->filtered($start, $type, $search)
            ->latest('visited_at')
            ->latest('id')
            ->paginate(30)
            ->withQueryString()
            ->through(fn (LibraryVisit $visit) => [
                'id' => $visit->id,
                'name' => $visit->name,
                'detail' => $visit->detail,
                'member_type' => $visit->member_type,
                'purpose' => $visit->purpose,
                'method' => $visit->method,
                'visited_at' => $visit->visited_at->format('Y-m-d H:i'),
            ]);

        return Inertia::render('library/visits', [
            'visits' => $visits,
            'filters' => ['bulan' => $month, 'jenis' => $type, 'search' => $search],
            'month_counts' => $this->countsByType(LibraryVisit::query()->whereBetween('visited_at', [$start, $start->endOfMonth()])),
            'today_total' => LibraryVisit::query()->whereDate('visited_at', today())->count(),
            'member_types' => RoomController::options(LibraryVisit::MEMBER_TYPES),
            'purposes' => RoomController::options(LibraryVisit::PURPOSES),
        ]);
    }

    /** Buku tamu: pengunjung dari luar sekolah atau anggota yang tidak membawa kartu. */
    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'detail' => ['nullable', 'string', 'max:150'],
            'purpose' => ['required', Rule::in(array_keys(LibraryVisit::PURPOSES))],
        ]);

        $visit = LibraryVisit::create([
            'member_type' => 'tamu',
            'name' => trim($data['name']),
            'detail' => isset($data['detail']) ? trim($data['detail']) : null,
            'purpose' => $data['purpose'],
            'method' => 'manual',
            'visited_at' => now(),
            'recorded_by' => $request->user()->id,
        ]);
        ActivityLogger::log('create', "Mencatat tamu perpustakaan {$visit->name}", $visit, 'library');

        return redirect()->back()->with('success', 'Tamu dicatat di buku tamu.');
    }

    public function destroy(LibraryVisit $visit): RedirectResponse
    {
        $visit->delete();
        ActivityLogger::log('delete', "Menghapus catatan kunjungan {$visit->name} ({$visit->visited_at->format('d/m/Y H:i')})", null, 'library');

        return redirect()->back()->with('success', 'Catatan kunjungan dihapus.');
    }

    public function export(Request $request): StreamedResponse
    {
        [$month, $start] = $this->month($request);
        $query = $this->filtered($start, (string) $request->query('jenis', ''), trim((string) $request->query('search', '')))
            ->orderBy('visited_at');

        ActivityLogger::log('export', "Mengekspor daftar pengunjung perpustakaan {$month}", null, 'library');

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['Tanggal', 'Jam', 'Nama', 'Jenis', 'Kelas/Jabatan/Instansi', 'Keperluan', 'Cara Absen'], ';');

            foreach ($query->cursor() as $visit) {
                fputcsv($out, [
                    $visit->visited_at->toDateString(),
                    $visit->visited_at->format('H:i'),
                    self::cell($visit->name),
                    LibraryVisit::MEMBER_TYPES[$visit->member_type] ?? $visit->member_type,
                    self::cell($visit->detail),
                    self::cell($visit->purpose),
                    $visit->method === 'digital' ? 'Absen digital' : 'Buku tamu',
                ], ';');
            }

            fclose($out);
        }, "pengunjung-perpustakaan-{$month}.csv", ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** @return array{0: string, 1: CarbonImmutable} */
    private function month(Request $request): array
    {
        $month = (string) $request->query('bulan', '');
        if (preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $month) !== 1) {
            $month = now()->format('Y-m');
        }

        return [$month, CarbonImmutable::createFromFormat('Y-m-d', "{$month}-01")->startOfDay()];
    }

    private function filtered(CarbonImmutable $start, string $type, string $search): Builder
    {
        return LibraryVisit::query()
            ->whereBetween('visited_at', [$start, $start->endOfMonth()])
            ->when(array_key_exists($type, LibraryVisit::MEMBER_TYPES), fn ($query) => $query->where('member_type', $type))
            ->when($search !== '', fn ($query) => $query->where(fn ($inner) => $inner
                ->where('name', 'like', "%{$search}%")
                ->orWhere('detail', 'like', "%{$search}%")));
    }

    /** @return array<string, int> */
    private function countsByType(Builder $query): array
    {
        $counts = $query->select('member_type')->selectRaw('COUNT(*) as total')->groupBy('member_type')->pluck('total', 'member_type');

        return collect(LibraryVisit::MEMBER_TYPES)->map(fn ($label, $key) => (int) ($counts[$key] ?? 0))->all();
    }

    /** Mencegah CSV/formula injection saat berkas dibuka di spreadsheet. */
    private static function cell(?string $value): string
    {
        $value = (string) $value;

        return preg_match('/^[=+\-@\t\r]/', $value) === 1 ? "'".$value : $value;
    }
}
