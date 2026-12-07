<?php

namespace App\Http\Controllers;

use App\Models\LabItem;
use App\Models\LabRequest;
use App\Services\ActivityLogger;
use App\Support\LabScope;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Pengajuan kebutuhan lab: kajur mengajukan alat yang kurang/rusak,
 * waka atau kepala sekolah menyetujui, lalu ditandai terpenuhi saat barang datang.
 */
class LabRequestController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $scope = LabScope::roomIds($user);
        $status = (string) $request->query('status', '');
        $labId = (int) $request->query('lab', 0);

        $requests = $this->filtered($scope, $status, $labId)
            ->with(['room:id,name', 'requester:id,name'])
            ->orderByRaw("CASE status WHEN 'diajukan' THEN 0 WHEN 'disetujui' THEN 1 ELSE 2 END")
            ->latest()
            ->paginate(20)
            ->withQueryString()
            ->through(fn (LabRequest $item) => [
                ...$item->only(['id', 'room_id', 'lab_item_id', 'item_name', 'specification', 'quantity', 'unit', 'estimated_price', 'reason', 'status', 'decision_note']),
                'lab' => $item->room?->name,
                'requester' => $item->requester?->name,
                'created_at' => $item->created_at->toDateString(),
                'total_price' => $item->estimated_price !== null ? $item->estimated_price * $item->quantity : null,
            ]);

        $counts = $this->filtered($scope, '', $labId)->select('status')->selectRaw('COUNT(*) as total')->groupBy('status')->pluck('total', 'status');
        $openBudget = (int) $this->filtered($scope, '', $labId)->whereIn('status', ['diajukan', 'disetujui'])
            ->selectRaw('COALESCE(SUM(estimated_price * quantity), 0) as total')->value('total');

        // Alat yang unit layak pakainya di bawah standar dan belum punya pengajuan terbuka.
        $shortages = LabItem::query()
            ->with('room:id,name')
            ->withCount(['units as good_count' => fn ($units) => $units->where('condition', 'baik')])
            ->when($scope !== null, fn ($query) => $query->whereIn('room_id', $scope))
            ->when($labId > 0, fn ($query) => $query->where('room_id', $labId))
            ->where('required_quantity', '>', 0)
            ->whereDoesntHave('requests', fn ($query) => $query->whereIn('status', ['diajukan', 'disetujui']))
            ->orderBy('name')
            ->get()
            ->filter(fn (LabItem $item) => $item->good_count < $item->required_quantity)
            ->take(50)
            ->map(fn (LabItem $item) => [
                'id' => $item->id,
                'room_id' => $item->room_id,
                'name' => $item->name,
                'specification' => $item->specification,
                'unit' => $item->unit,
                'lab' => $item->room?->name,
                'good_count' => (int) $item->good_count,
                'required_quantity' => $item->required_quantity,
                'shortage' => $item->required_quantity - (int) $item->good_count,
            ])->values();

        return Inertia::render('lab/requests', [
            'requests' => $requests,
            'filters' => ['status' => $status, 'lab' => $labId > 0 ? (string) $labId : ''],
            'counts' => collect(LabRequest::STATUSES)->map(fn ($label, $key) => (int) ($counts[$key] ?? 0)),
            'open_budget' => $openBudget,
            'shortages' => $shortages,
            'labs' => LabItemController::labOptions($scope),
            'statuses' => RoomController::options(LabRequest::STATUSES),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'room_id' => ['required', 'integer', Rule::exists('rooms', 'id')->whereIn('type', LabScope::LAB_TYPES)],
            'lab_item_id' => ['nullable', 'integer', Rule::exists('lab_items', 'id')->where('room_id', (int) $request->input('room_id'))],
            'item_name' => ['required', 'string', 'max:150'],
            'specification' => ['nullable', 'string', 'max:255'],
            'quantity' => ['required', 'integer', 'between:1,9999'],
            'unit' => ['required', 'string', 'max:30'],
            'estimated_price' => ['nullable', 'integer', 'min:0', 'max:1000000000'],
            'reason' => ['required', 'string', 'max:1000'],
        ], [
            'lab_item_id.exists' => 'Alat tersebut tidak ada di lab yang dipilih.',
        ]);
        LabScope::assert($request->user(), (int) $data['room_id']);

        $item = LabRequest::create([...$data, 'status' => 'diajukan', 'requested_by' => $request->user()->id]);
        ActivityLogger::log('create', "Mengajukan kebutuhan lab: {$item->quantity} {$item->unit} {$item->item_name}", $item, 'lab_inventory');

        return redirect()->back()->with('success', 'Pengajuan dikirim dan menunggu persetujuan.');
    }

    /** Setujui/tolak (waka, kepala sekolah) atau tandai terpenuhi saat barang sudah diterima lab. */
    public function decide(Request $request, LabRequest $labRequest): RedirectResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'status' => ['required', Rule::in(['disetujui', 'ditolak', 'terpenuhi'])],
            'decision_note' => ['nullable', 'string', 'max:500'],
        ]);

        $allowed = match ($data['status']) {
            'disetujui', 'ditolak' => $labRequest->status === 'diajukan' && $user->hasPermissionTo('lab_requests.decide'),
            'terpenuhi' => $labRequest->status === 'disetujui' && ($user->hasPermissionTo('lab_requests.decide') || $user->hasPermissionTo('lab_inventory.manage')),
        };
        abort_unless($allowed, 403, 'Perubahan status ini tidak diizinkan.');
        if ($data['status'] === 'terpenuhi' && ! $user->hasPermissionTo('lab_requests.decide')) {
            LabScope::assert($user, $labRequest->room_id);
        }
        if ($data['status'] === 'ditolak' && trim((string) ($data['decision_note'] ?? '')) === '') {
            throw ValidationException::withMessages(['decision_note' => 'Tuliskan alasan penolakan.']);
        }

        $labRequest->update([
            'status' => $data['status'],
            'decision_note' => $data['decision_note'] ?? $labRequest->decision_note,
            'decided_by' => $user->id,
            'decided_at' => now(),
        ]);
        ActivityLogger::log('update', "Pengajuan lab {$labRequest->item_name}: ".LabRequest::STATUSES[$data['status']], $labRequest, 'lab_inventory');

        return redirect()->back()->with('success', 'Status pengajuan: '.LabRequest::STATUSES[$data['status']].'.');
    }

    public function destroy(Request $request, LabRequest $labRequest): RedirectResponse
    {
        LabScope::assert($request->user(), $labRequest->room_id);
        if ($labRequest->status !== 'diajukan') {
            return redirect()->back()->with('error', 'Pengajuan yang sudah diputuskan tidak bisa dihapus.');
        }

        $labRequest->delete();
        ActivityLogger::log('delete', "Membatalkan pengajuan lab {$labRequest->item_name}", null, 'lab_inventory');

        return redirect()->back()->with('success', 'Pengajuan dibatalkan.');
    }

    public function export(Request $request): StreamedResponse
    {
        $scope = LabScope::roomIds($request->user());
        $query = $this->filtered($scope, (string) $request->query('status', ''), (int) $request->query('lab', 0))
            ->with('room:id,name')->orderBy('room_id')->orderBy('created_at');

        ActivityLogger::log('export', 'Mengekspor pengajuan kebutuhan lab', null, 'lab_inventory');

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['Tanggal', 'Lab', 'Nama Barang', 'Spesifikasi', 'Jumlah', 'Satuan', 'Perkiraan Harga Satuan', 'Perkiraan Total', 'Alasan', 'Status', 'Catatan'], ';');
            foreach ($query->cursor() as $item) {
                fputcsv($out, [
                    $item->created_at->toDateString(),
                    self::cell($item->room?->name),
                    self::cell($item->item_name),
                    self::cell($item->specification),
                    $item->quantity,
                    self::cell($item->unit),
                    $item->estimated_price,
                    $item->estimated_price !== null ? $item->estimated_price * $item->quantity : null,
                    self::cell($item->reason),
                    LabRequest::STATUSES[$item->status],
                    self::cell($item->decision_note),
                ], ';');
            }
            fclose($out);
        }, 'pengajuan-kebutuhan-lab-'.today()->toDateString().'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function filtered(?array $scope, string $status, int $labId)
    {
        return LabRequest::query()
            ->when($scope !== null, fn ($query) => $query->whereIn('room_id', $scope))
            ->when($labId > 0, fn ($query) => $query->where('room_id', $labId))
            ->when(array_key_exists($status, LabRequest::STATUSES), fn ($query) => $query->where('status', $status));
    }

    /** Mencegah CSV/formula injection saat berkas dibuka di spreadsheet. */
    private static function cell(?string $value): string
    {
        $value = (string) $value;

        return preg_match('/^[=+\-@\t\r]/', $value) === 1 ? "'".$value : $value;
    }
}
