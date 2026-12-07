<?php

namespace App\Http\Controllers;

use App\Models\Major;
use App\Models\Room;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Sarpras: data ruang sekolah dan kondisinya.
 */
class RoomController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));

        $rooms = Room::query()
            ->with('major:id,name')
            ->withCount(['inventories', 'damageReports as open_reports_count' => fn ($query) => $query->whereIn('status', ['dilaporkan', 'diproses'])])
            ->when($search !== '', fn ($query) => $query->where(fn ($inner) => $inner
                ->where('name', 'like', "%{$search}%")
                ->orWhere('code', 'like', "%{$search}%")))
            ->orderBy('code')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('facilities/rooms', [
            'rooms' => $rooms,
            'filters' => ['search' => $search],
            'types' => self::options(Room::TYPES),
            'conditions' => self::options(Room::CONDITIONS),
            'majors' => Major::query()->orderBy('name')->get(['id', 'name'])
                ->map(fn (Major $major) => ['value' => (string) $major->id, 'label' => $major->name]),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $room = Room::create($this->validated($request));
        ActivityLogger::log('create', "Menambahkan ruang {$room->code} {$room->name}", $room, 'facilities');

        return redirect()->back()->with('success', 'Ruang ditambahkan.');
    }

    public function update(Request $request, Room $room): RedirectResponse
    {
        $room->update($this->validated($request, $room));
        ActivityLogger::log('update', "Memperbarui ruang {$room->code} {$room->name}", $room, 'facilities');

        return redirect()->back()->with('success', 'Ruang diperbarui.');
    }

    public function destroy(Room $room): RedirectResponse
    {
        if ($room->inventories()->exists()) {
            return redirect()->back()->with('error', 'Masih ada inventaris di ruang ini. Pindahkan dulu barangnya.');
        }

        $room->delete();
        ActivityLogger::log('delete', "Menghapus ruang {$room->code} {$room->name}", null, 'facilities');

        return redirect()->back()->with('success', 'Ruang dihapus.');
    }

    /**
     * @param  array<string, string>  $labels
     * @return array<int, array{value: string, label: string}>
     */
    public static function options(array $labels): array
    {
        return collect($labels)->map(fn ($label, $value) => ['value' => $value, 'label' => $label])->values()->all();
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, ?Room $room = null): array
    {
        return $request->validate([
            'code' => ['required', 'string', 'max:20', 'regex:/^[A-Za-z0-9.\-\/]+$/', Rule::unique('rooms', 'code')->ignore($room?->id)],
            'name' => ['required', 'string', 'max:100'],
            'type' => ['required', Rule::in(array_keys(Room::TYPES))],
            'major_id' => ['nullable', 'integer', 'exists:majors,id'],
            'building' => ['nullable', 'string', 'max:100'],
            'capacity' => ['nullable', 'integer', 'min:1', 'max:2000'],
            'condition' => ['required', Rule::in(array_keys(Room::CONDITIONS))],
            'notes' => ['nullable', 'string', 'max:500'],
        ], [
            'code.regex' => 'Kode hanya boleh huruf, angka, titik, strip, dan garis miring.',
        ]);
    }
}
