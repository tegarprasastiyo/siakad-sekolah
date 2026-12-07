<?php

namespace App\Http\Controllers;

use App\Models\LabItem;
use App\Models\LabItemUnit;
use App\Models\Room;
use App\Models\SchoolSetting;
use App\Services\ActivityLogger;
use App\Support\LabScope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Inventaris alat lab: jenis alat per lab, unit fisik ber-kode QR, kondisi, dan standar kebutuhan.
 */
class LabItemController extends Controller
{
    /** Batas unit yang diterima dalam satu kali input (satu lembar label). */
    private const MAX_RECEIVE = 200;

    public function index(Request $request): Response
    {
        $user = $request->user();
        $scope = LabScope::roomIds($user);
        $search = trim((string) $request->query('search', ''));
        $labId = (int) $request->query('lab', 0);

        $items = $this->withCounts(LabItem::query())
            ->with('room:id,code,name')
            ->when($scope !== null, fn ($query) => $query->whereIn('room_id', $scope))
            ->when($labId > 0, fn ($query) => $query->where('room_id', $labId))
            ->when($search !== '', fn ($query) => $query->where(fn ($inner) => $inner
                ->where('name', 'like', "%{$search}%")
                ->orWhere('specification', 'like', "%{$search}%")))
            ->orderBy('room_id')
            ->orderBy('name')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (LabItem $item) => $this->row($item));

        $summaryQuery = LabItemUnit::query()
            ->whereHas('item', fn ($query) => $query
                ->when($scope !== null, fn ($inner) => $inner->whereIn('room_id', $scope))
                ->when($labId > 0, fn ($inner) => $inner->where('room_id', $labId)));
        $conditions = (clone $summaryQuery)->select('condition')->selectRaw('COUNT(*) as total')->groupBy('condition')->pluck('total', 'condition');

        return Inertia::render('lab/items', [
            'items' => $items,
            'filters' => ['search' => $search, 'lab' => $labId > 0 ? (string) $labId : ''],
            'labs' => $this->labOptions($scope),
            'summary' => [
                'units' => (int) $conditions->sum(),
                'baik' => (int) ($conditions['baik'] ?? 0),
                'rusak' => (int) (($conditions['rusak_ringan'] ?? 0) + ($conditions['rusak_berat'] ?? 0)),
                'hilang' => (int) ($conditions['hilang'] ?? 0),
            ],
            'no_lab_hint' => $scope === [],
        ]);
    }

    public function show(Request $request, LabItem $item): Response
    {
        LabScope::assert($request->user(), $item->room_id);
        $item = $this->withCounts(LabItem::query())->with('room:id,code,name')->findOrFail($item->id);

        return Inertia::render('lab/item', [
            'item' => $this->row($item),
            'units' => $item->units()->orderBy('sequence')->get()->map(fn (LabItemUnit $unit) => [
                'id' => $unit->id,
                'code' => $unit->code,
                'condition' => $unit->condition,
                'received_on' => $unit->received_on->toDateString(),
                'source' => $unit->source,
                'notes' => $unit->notes,
            ]),
            'highlight' => (string) $request->query('unit', ''),
            'new_unit_ids' => collect(explode(',', (string) $request->query('baru', '')))
                ->filter(fn ($id) => ctype_digit($id))->map(fn ($id) => (int) $id)->take(self::MAX_RECEIVE)->values(),
            'conditions' => RoomController::options(LabItemUnit::CONDITIONS),
            'today' => today()->toDateString(),
        ]);
    }

    /** Tujuan QR di label: membuka halaman alat dengan unit yang dipindai disorot. */
    public function scan(Request $request, string $code): RedirectResponse
    {
        $unit = LabItemUnit::query()->with('item:id,room_id')->where('code', strtoupper($code))->firstOrFail();
        LabScope::assert($request->user(), $unit->item->room_id);

        return redirect()->route('lab.items.show', ['item' => $unit->lab_item_id, 'unit' => $unit->code]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        $item = LabItem::create($data);
        ActivityLogger::log('create', "Menambahkan alat lab {$item->name}", $item, 'lab_inventory');

        return redirect()->route('lab.items.show', $item)->with('success', 'Alat ditambahkan. Catat unit yang masuk lewat tombol Terima Alat.');
    }

    public function update(Request $request, LabItem $item): RedirectResponse
    {
        LabScope::assert($request->user(), $item->room_id);
        $item->update($this->validated($request, $item));
        ActivityLogger::log('update', "Memperbarui alat lab {$item->name}", $item, 'lab_inventory');

        return redirect()->back()->with('success', 'Data alat diperbarui.');
    }

    public function destroy(Request $request, LabItem $item): RedirectResponse
    {
        LabScope::assert($request->user(), $item->room_id);
        if ($item->units()->exists()) {
            return redirect()->back()->with('error', 'Alat ini masih punya unit tercatat. Hapus atau pindahkan unitnya dulu.');
        }

        $item->delete();
        ActivityLogger::log('delete', "Menghapus alat lab {$item->name}", null, 'lab_inventory');

        return redirect()->route('lab.items.index')->with('success', 'Alat dihapus.');
    }

    /** Alat masuk: membuat unit baru, masing-masing dengan kode untuk label QR. */
    public function receive(Request $request, LabItem $item): RedirectResponse
    {
        LabScope::assert($request->user(), $item->room_id);
        $data = $request->validate([
            'quantity' => ['required', 'integer', 'between:1,'.self::MAX_RECEIVE],
            'received_on' => ['required', 'date', 'before_or_equal:today'],
            'condition' => ['required', Rule::in(array_keys(LabItemUnit::CONDITIONS))],
            'source' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:500'],
        ], [
            'received_on.before_or_equal' => 'Tanggal terima tidak boleh di masa depan.',
        ]);

        $created = DB::transaction(function () use ($item, $data, $request) {
            // Kunci baris alat agar nomor urut unit tidak bentrok saat dua orang menginput bersamaan.
            LabItem::query()->lockForUpdate()->findOrFail($item->id);
            $next = (int) $item->units()->max('sequence') + 1;
            $ids = [];
            for ($i = 0; $i < $data['quantity']; $i++) {
                $sequence = $next + $i;
                $ids[] = LabItemUnit::create([
                    'lab_item_id' => $item->id,
                    'sequence' => $sequence,
                    'code' => sprintf('AL-%04d-%03d', $item->id, $sequence),
                    'condition' => $data['condition'],
                    'received_on' => $data['received_on'],
                    'source' => $data['source'] ?? null,
                    'notes' => $data['notes'] ?? null,
                    'recorded_by' => $request->user()->id,
                ])->id;
            }

            return $ids;
        });

        ActivityLogger::log('create', 'Menerima '.count($created)." unit {$item->name}", $item, 'lab_inventory');

        // Unit baru dibawa lewat URL agar tombol "Cetak label unit baru" langsung tersedia.
        return redirect()->route('lab.items.show', ['item' => $item, 'baru' => implode(',', $created)])
            ->with('success', count($created).' unit dicatat. Cetak labelnya lalu tempel di alat.');
    }

    public function updateUnit(Request $request, LabItemUnit $unit): RedirectResponse
    {
        $unit->loadMissing('item:id,room_id,name');
        LabScope::assert($request->user(), $unit->item->room_id);
        $data = $request->validate([
            'condition' => ['required', Rule::in(array_keys(LabItemUnit::CONDITIONS))],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $unit->update($data);
        ActivityLogger::log('update', "Kondisi {$unit->code} ({$unit->item->name}) menjadi ".LabItemUnit::CONDITIONS[$unit->condition], $unit, 'lab_inventory');

        return redirect()->back()->with('success', "Kondisi {$unit->code} diperbarui.");
    }

    public function destroyUnit(Request $request, LabItemUnit $unit): RedirectResponse
    {
        $unit->loadMissing('item:id,room_id,name');
        LabScope::assert($request->user(), $unit->item->room_id);
        $unit->delete();
        ActivityLogger::log('delete', "Menghapus unit {$unit->code} ({$unit->item->name})", null, 'lab_inventory');

        return redirect()->back()->with('success', "Unit {$unit->code} dihapus.");
    }

    /** Lembar label QR siap cetak: semua unit alat, atau unit tertentu (?unit=1,2,3). */
    public function labels(Request $request, LabItem $item): Response
    {
        LabScope::assert($request->user(), $item->room_id);
        $ids = collect(explode(',', (string) $request->query('unit', '')))
            ->filter(fn ($id) => ctype_digit($id))->map(fn ($id) => (int) $id)->take(500)->all();
        $item->loadMissing('room:id,code,name');
        $setting = SchoolSetting::current();

        return Inertia::render('lab/labels', [
            'item' => ['id' => $item->id, 'name' => $item->name, 'lab' => $item->room?->name],
            'school' => $setting->school_name,
            'labels' => $item->units()
                ->when($ids !== [], fn ($query) => $query->whereIn('id', $ids))
                ->orderBy('sequence')
                ->get()
                ->map(fn (LabItemUnit $unit) => [
                    'id' => $unit->id,
                    'code' => $unit->code,
                    'url' => route('lab.units.scan', $unit->code),
                    'received_year' => $unit->received_on->format('Y'),
                ]),
        ]);
    }

    private function withCounts(Builder $query): Builder
    {
        return $query->withCount([
            'units',
            'units as good_count' => fn ($units) => $units->where('condition', 'baik'),
            'units as damaged_count' => fn ($units) => $units->whereIn('condition', ['rusak_ringan', 'rusak_berat']),
            'units as lost_count' => fn ($units) => $units->where('condition', 'hilang'),
        ]);
    }

    /** @return array<string, mixed> */
    private function row(LabItem $item): array
    {
        return [
            ...$item->only(['id', 'room_id', 'name', 'specification', 'unit', 'required_quantity', 'notes']),
            'lab' => $item->room ? ['code' => $item->room->code, 'name' => $item->room->name] : null,
            'units_count' => (int) $item->units_count,
            'good_count' => (int) $item->good_count,
            'damaged_count' => (int) $item->damaged_count,
            'lost_count' => (int) $item->lost_count,
            'shortage' => max(0, $item->required_quantity - (int) $item->good_count),
        ];
    }

    /** @return array<int, array{value: string, label: string}> */
    public static function labOptions(?array $scope): array
    {
        return Room::query()->whereIn('type', LabScope::LAB_TYPES)
            ->when($scope !== null, fn ($query) => $query->whereIn('id', $scope))
            ->with('major:id,name')
            ->orderBy('name')
            ->get(['id', 'code', 'name', 'major_id'])
            ->map(fn (Room $room) => [
                'value' => (string) $room->id,
                'label' => $room->name.($room->major ? " — {$room->major->name}" : ''),
            ])->all();
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, ?LabItem $item = null): array
    {
        $user = $request->user();
        $roomId = (int) $request->input('room_id');
        $data = $request->validate([
            'room_id' => ['required', 'integer', Rule::exists('rooms', 'id')->whereIn('type', LabScope::LAB_TYPES)],
            'name' => ['required', 'string', 'max:150', Rule::unique('lab_items', 'name')->where('room_id', $roomId)->ignore($item?->id)],
            'specification' => ['nullable', 'string', 'max:255'],
            'unit' => ['required', 'string', 'max:30'],
            'required_quantity' => ['required', 'integer', 'between:0,9999'],
            'notes' => ['nullable', 'string', 'max:500'],
        ], [
            'room_id.exists' => 'Pilih ruang berjenis Laboratorium atau Bengkel.',
            'name.unique' => 'Alat dengan nama ini sudah ada di lab tersebut.',
        ]);
        LabScope::assert($user, (int) $data['room_id']);

        return $data;
    }
}
