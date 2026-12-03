<?php

namespace App\Http\Controllers;

use App\Models\DamageReport;
use App\Models\Inventory;
use App\Models\Room;
use App\Models\User;
use App\Notifications\PortalNotice;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Sarpras: GTK melaporkan kerusakan ruang/barang; pengelola sarpras memproses sampai selesai.
 */
class DamageReportController extends Controller
{
    /** Status yang boleh dituju dari status sekarang. */
    private const TRANSITIONS = [
        'dilaporkan' => ['diproses', 'selesai', 'ditolak'],
        'diproses' => ['selesai', 'ditolak'],
    ];

    public function index(Request $request): Response
    {
        $user = $request->user();
        $seesAll = $user->hasPermissionTo('facilities.view');
        $status = (string) $request->query('status', $seesAll ? 'terbuka' : '');

        $base = DamageReport::query()->when(! $seesAll, fn ($query) => $query->where('reported_by', $user->id));

        $reports = (clone $base)
            ->with(['reporter:id,name', 'handler:id,name', 'room:id,code,name', 'inventory:id,code,name'])
            ->when($status === 'terbuka', fn ($query) => $query->whereIn('status', ['dilaporkan', 'diproses']))
            ->when(array_key_exists($status, DamageReport::STATUSES), fn ($query) => $query->where('status', $status))
            ->orderByRaw("CASE status WHEN 'dilaporkan' THEN 0 WHEN 'diproses' THEN 1 ELSE 2 END")
            ->orderByRaw("CASE severity WHEN 'berat' THEN 0 WHEN 'sedang' THEN 1 ELSE 2 END")
            ->latest()
            ->paginate(20)
            ->withQueryString()
            ->through(fn (DamageReport $report) => [
                'id' => $report->id,
                'description' => $report->description,
                'severity' => $report->severity,
                'status' => $report->status,
                'target' => $this->targetLabel($report),
                'reporter' => $report->reporter?->name,
                'handler' => $report->handler?->name,
                'resolution_note' => $report->resolution_note,
                'created_at' => $report->created_at?->toDateTimeString(),
                'resolved_at' => $report->resolved_at?->toDateTimeString(),
                'can_cancel' => $report->reported_by === $user->id && $report->status === 'dilaporkan',
            ]);

        $counts = (clone $base)->select('status')->selectRaw('COUNT(*) as total')->groupBy('status')->pluck('total', 'status');

        return Inertia::render('facilities/damage-reports', [
            'reports' => $reports,
            'filters' => ['status' => $status],
            'counts' => collect(DamageReport::STATUSES)->map(fn ($label, $key) => (int) ($counts[$key] ?? 0)),
            'statuses' => RoomController::options(DamageReport::STATUSES),
            'severities' => RoomController::options(DamageReport::SEVERITIES),
            'rooms' => Room::orderBy('code')->get(['id', 'code', 'name'])
                ->map(fn (Room $room) => ['value' => (string) $room->id, 'label' => "{$room->code} · {$room->name}"]),
            'inventories' => Inventory::with('room:id,code')->orderBy('name')->get(['id', 'code', 'name', 'room_id'])
                ->map(fn (Inventory $item) => [
                    'value' => (string) $item->id,
                    'label' => "{$item->name} ({$item->code})".($item->room ? " · {$item->room->code}" : ''),
                    'room_id' => $item->room_id ? (string) $item->room_id : null,
                ]),
            'sees_all' => $seesAll,
            'can_manage' => $user->hasPermissionTo('facilities.manage'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'room_id' => ['nullable', 'integer', Rule::exists('rooms', 'id'), 'required_without:inventory_id'],
            'inventory_id' => ['nullable', 'integer', Rule::exists('inventories', 'id')],
            'description' => ['required', 'string', 'min:10', 'max:1000'],
            'severity' => ['required', Rule::in(array_keys(DamageReport::SEVERITIES))],
        ], [
            'room_id.required_without' => 'Pilih ruang atau barang yang rusak.',
        ]);

        if (! empty($data['inventory_id']) && empty($data['room_id'])) {
            $data['room_id'] = Inventory::whereKey($data['inventory_id'])->value('room_id');
        }

        $report = new DamageReport($data);
        $report->forceFill(['reported_by' => $request->user()->id, 'status' => 'dilaporkan'])->save();
        $report->load(['room', 'inventory']);

        ActivityLogger::log('create', 'Melaporkan kerusakan: '.$this->targetLabel($report), $report, 'facilities');

        $managers = User::whereHas('roles.permissions', fn ($query) => $query->where('name', 'facilities.manage'))
            ->whereKeyNot($request->user()->id)
            ->get();
        if ($managers->isNotEmpty()) {
            Notification::send($managers, new PortalNotice(
                'Laporan kerusakan baru',
                DamageReport::SEVERITIES[$report->severity].': '.$this->targetLabel($report).'.',
                '/sarpras/kerusakan',
                mail: $report->severity === 'berat',
                category: 'sarpras',
            ));
        }

        return redirect()->back()->with('success', 'Laporan terkirim ke pengelola sarpras.');
    }

    public function update(Request $request, DamageReport $damageReport): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(array_keys(DamageReport::STATUSES))],
            'resolution_note' => [
                Rule::requiredIf(in_array($request->input('status'), DamageReport::CLOSED, true)),
                'nullable', 'string', 'max:1000',
            ],
        ], [
            'resolution_note.required' => 'Tulis tindakan perbaikan atau alasan penolakan.',
        ]);

        DB::transaction(function () use ($damageReport, $data, $request) {
            $report = DamageReport::whereKey($damageReport->id)->lockForUpdate()->firstOrFail();
            $allowed = self::TRANSITIONS[$report->status] ?? [];

            if (! in_array($data['status'], $allowed, true)) {
                throw ValidationException::withMessages([
                    'status' => $report->isClosed()
                        ? 'Laporan ini sudah ditutup.'
                        : 'Status tidak bisa diubah ke '.DamageReport::STATUSES[$data['status']].'.',
                ]);
            }

            $closing = in_array($data['status'], DamageReport::CLOSED, true);
            $report->forceFill([
                'status' => $data['status'],
                'resolution_note' => $data['resolution_note'] ?? $report->resolution_note,
                'handled_by' => $request->user()->id,
                'resolved_at' => $closing ? now() : null,
            ])->save();

            $damageReport->setRawAttributes($report->getAttributes(), true);
        });

        $damageReport->load(['room', 'inventory', 'reporter']);
        $label = $this->targetLabel($damageReport);
        ActivityLogger::log('update', 'Laporan kerusakan '.$label.' → '.DamageReport::STATUSES[$damageReport->status], $damageReport, 'facilities');

        if ($damageReport->reporter && $damageReport->reporter->id !== $request->user()->id) {
            $damageReport->reporter->notify(new PortalNotice(
                'Laporan kerusakan '.strtolower(DamageReport::STATUSES[$damageReport->status]),
                $label.($damageReport->resolution_note ? ': '.$damageReport->resolution_note : '.'),
                '/sarpras/kerusakan',
                mail: false,
                category: 'sarpras',
            ));
        }

        return redirect()->back()->with('success', 'Status laporan diperbarui.');
    }

    public function destroy(Request $request, DamageReport $damageReport): RedirectResponse
    {
        abort_unless($damageReport->reported_by === $request->user()->id, 403);

        if ($damageReport->status !== 'dilaporkan') {
            return redirect()->back()->with('error', 'Laporan sudah diproses dan tidak bisa dibatalkan.');
        }

        $damageReport->delete();
        ActivityLogger::log('delete', 'Membatalkan laporan kerusakan', null, 'facilities');

        return redirect()->back()->with('success', 'Laporan dibatalkan.');
    }

    private function targetLabel(DamageReport $report): string
    {
        $parts = array_filter([
            $report->inventory ? "{$report->inventory->name} ({$report->inventory->code})" : null,
            $report->room ? "{$report->room->code} {$report->room->name}" : null,
        ]);

        return $parts === [] ? 'Ruang/barang sudah dihapus' : implode(' di ', $parts);
    }
}
