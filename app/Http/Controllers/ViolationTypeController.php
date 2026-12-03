<?php

namespace App\Http\Controllers;

use App\Models\ViolationType;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * BK-03: master jenis pelanggaran dan bobot poin (buku tata tertib).
 */
class ViolationTypeController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));

        $types = ViolationType::query()
            ->withCount('records')
            ->when($search !== '', fn ($query) => $query->where('name', 'like', "%{$search}%"))
            ->orderByRaw("CASE category WHEN 'berat' THEN 0 WHEN 'sedang' THEN 1 ELSE 2 END")
            ->orderBy('name')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('bk/violation-types', [
            'types' => $types,
            'filters' => ['search' => $search],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $type = ViolationType::create($this->validated($request));

        ActivityLogger::log('create', "Menambahkan jenis pelanggaran {$type->name} ({$type->points} poin)", $type, 'violation_types');

        return redirect()->back()->with('success', 'Jenis pelanggaran ditambahkan.');
    }

    public function update(Request $request, ViolationType $violationType): RedirectResponse
    {
        $violationType->update($this->validated($request, $violationType));

        ActivityLogger::log('update', "Memperbarui jenis pelanggaran {$violationType->name}", $violationType, 'violation_types');

        return redirect()->back()->with('success', 'Jenis pelanggaran diperbarui. Poin pada catatan lama tidak berubah.');
    }

    public function destroy(ViolationType $violationType): RedirectResponse
    {
        if ($violationType->records()->exists()) {
            return redirect()->back()->with('error', 'Jenis pelanggaran sudah dipakai pada catatan siswa. Nonaktifkan saja agar riwayat tetap utuh.');
        }

        $violationType->delete();

        ActivityLogger::log('delete', "Menghapus jenis pelanggaran {$violationType->name}", null, 'violation_types');

        return redirect()->back()->with('success', 'Jenis pelanggaran dihapus.');
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, ?ViolationType $type = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150', Rule::unique('violation_types', 'name')->ignore($type?->id)],
            'category' => ['required', Rule::in(ViolationType::CATEGORIES)],
            'points' => ['required', 'integer', 'min:1', 'max:1000'],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['required', 'boolean'],
        ]);

        $data['is_active'] = (bool) $data['is_active'];

        return $data;
    }
}
