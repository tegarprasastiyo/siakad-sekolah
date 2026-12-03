<?php

namespace App\Http\Controllers;

use App\Models\FeeType;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * KEU-01: master jenis biaya (SPP, daftar ulang, kegiatan) dan nominal bakunya.
 */
class FeeTypeController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));

        $types = FeeType::query()
            ->withCount('invoices')
            ->when($search !== '', fn ($query) => $query->where('name', 'like', "%{$search}%"))
            ->orderByDesc('is_active')
            ->orderBy('name')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('finance/fee-types', [
            'types' => $types,
            'filters' => ['search' => $search],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $type = FeeType::create($this->validated($request));

        ActivityLogger::log('create', "Menambahkan jenis biaya {$type->name}", $type, 'fee_types');

        return redirect()->back()->with('success', 'Jenis biaya ditambahkan.');
    }

    public function update(Request $request, FeeType $feeType): RedirectResponse
    {
        $feeType->update($this->validated($request, $feeType));

        ActivityLogger::log('update', "Memperbarui jenis biaya {$feeType->name}", $feeType, 'fee_types');

        return redirect()->back()->with('success', 'Jenis biaya diperbarui. Tagihan yang sudah dibuat tidak berubah.');
    }

    public function destroy(FeeType $feeType): RedirectResponse
    {
        if ($feeType->invoices()->exists()) {
            return redirect()->back()->with('error', 'Jenis biaya sudah dipakai pada tagihan. Nonaktifkan saja agar riwayat tetap utuh.');
        }

        $feeType->delete();

        ActivityLogger::log('delete', "Menghapus jenis biaya {$feeType->name}", null, 'fee_types');

        return redirect()->back()->with('success', 'Jenis biaya dihapus.');
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, ?FeeType $type = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120', Rule::unique('fee_types', 'name')->ignore($type?->id)],
            'billing_cycle' => ['required', Rule::in(FeeType::CYCLES)],
            'amount' => ['required', 'integer', 'min:1', 'max:1000000000'],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['required', 'boolean'],
        ]);

        $data['is_active'] = (bool) $data['is_active'];

        return $data;
    }
}
