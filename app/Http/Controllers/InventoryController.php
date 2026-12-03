<?php

namespace App\Http\Controllers;

use App\Models\Inventory;
use App\Models\Room;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Sarpras: inventaris barang per ruang, jumlah, kondisi, dan asal pengadaan.
 */
class InventoryController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $roomId = (int) $request->query('ruang', 0);
        $condition = (string) $request->query('kondisi', '');

        $items = Inventory::query()
            ->with('room:id,code,name')
            ->when($search !== '', fn ($query) => $query->where(fn ($inner) => $inner
                ->where('name', 'like', "%{$search}%")
                ->orWhere('code', 'like', "%{$search}%")))
            ->when($roomId > 0, fn ($query) => $query->where('room_id', $roomId))
            ->when(array_key_exists($condition, Room::CONDITIONS), fn ($query) => $query->where('condition', $condition))
            ->orderBy('category')
            ->orderBy('name')
            ->paginate(25)
            ->withQueryString();

        $totals = Inventory::query()
            ->select('condition')
            ->selectRaw('SUM(quantity) as total')
            ->groupBy('condition')
            ->pluck('total', 'condition');

        return Inertia::render('facilities/inventories', [
            'items' => $items,
            'filters' => ['search' => $search, 'ruang' => $roomId > 0 ? (string) $roomId : '', 'kondisi' => $condition],
            'rooms' => Room::orderBy('code')->get(['id', 'code', 'name'])
                ->map(fn (Room $room) => ['value' => (string) $room->id, 'label' => "{$room->code} · {$room->name}"]),
            'categories' => RoomController::options(Inventory::CATEGORIES),
            'conditions' => RoomController::options(Room::CONDITIONS),
            'totals' => collect(Room::CONDITIONS)->map(fn ($label, $key) => (int) ($totals[$key] ?? 0)),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $item = Inventory::create($this->validated($request));
        ActivityLogger::log('create', "Menambahkan inventaris {$item->code} {$item->name}", $item, 'facilities');

        return redirect()->back()->with('success', 'Inventaris ditambahkan.');
    }

    public function update(Request $request, Inventory $inventory): RedirectResponse
    {
        $inventory->update($this->validated($request, $inventory));
        ActivityLogger::log('update', "Memperbarui inventaris {$inventory->code} {$inventory->name}", $inventory, 'facilities');

        return redirect()->back()->with('success', 'Inventaris diperbarui.');
    }

    public function destroy(Inventory $inventory): RedirectResponse
    {
        $inventory->delete();
        ActivityLogger::log('delete', "Menghapus inventaris {$inventory->code} {$inventory->name}", null, 'facilities');

        return redirect()->back()->with('success', 'Inventaris dihapus. Riwayat laporan kerusakannya tetap tersimpan.');
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, ?Inventory $inventory = null): array
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:30', 'regex:/^[A-Za-z0-9.\-\/]+$/', Rule::unique('inventories', 'code')->ignore($inventory?->id)],
            'name' => ['required', 'string', 'max:150'],
            'category' => ['required', Rule::in(array_keys(Inventory::CATEGORIES))],
            'room_id' => ['nullable', 'integer', Rule::exists('rooms', 'id')],
            'quantity' => ['required', 'integer', 'min:0', 'max:60000'],
            'condition' => ['required', Rule::in(array_keys(Room::CONDITIONS))],
            'acquired_year' => ['nullable', 'integer', 'min:1950', 'max:'.(now()->year + 1)],
            'funding_source' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:500'],
        ], [
            'code.regex' => 'Kode hanya boleh huruf, angka, titik, strip, dan garis miring.',
        ]);

        $data['room_id'] = $data['room_id'] ?? null;

        return $data;
    }
}
