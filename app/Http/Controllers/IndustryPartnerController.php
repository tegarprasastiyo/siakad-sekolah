<?php

namespace App\Http\Controllers;

use App\Models\IndustryPartner;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * BKK: mitra industri (DU/DI) tempat PKL dan penyerapan lulusan.
 */
class IndustryPartnerController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));

        $partners = IndustryPartner::query()
            ->withCount(['internships', 'alumni'])
            ->when($search !== '', fn ($query) => $query->where(fn ($inner) => $inner
                ->where('name', 'like', "%{$search}%")
                ->orWhere('sector', 'like', "%{$search}%")))
            ->orderByDesc('is_active')
            ->orderBy('name')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('bkk/partners', [
            'partners' => $partners,
            'filters' => ['search' => $search],
            'today' => now()->toDateString(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $partner = IndustryPartner::create($this->validated($request));
        ActivityLogger::log('create', "Menambahkan mitra industri {$partner->name}", $partner, 'bkk');

        return redirect()->back()->with('success', 'Mitra industri ditambahkan.');
    }

    public function update(Request $request, IndustryPartner $partner): RedirectResponse
    {
        $partner->update($this->validated($request, $partner));
        ActivityLogger::log('update', "Memperbarui mitra industri {$partner->name}", $partner, 'bkk');

        return redirect()->back()->with('success', 'Mitra industri diperbarui.');
    }

    public function destroy(IndustryPartner $partner): RedirectResponse
    {
        if ($partner->internships()->exists()) {
            return redirect()->back()->with('error', 'Mitra ini punya riwayat PKL. Nonaktifkan saja agar riwayatnya tetap utuh.');
        }

        $partner->delete();
        ActivityLogger::log('delete', "Menghapus mitra industri {$partner->name}", null, 'bkk');

        return redirect()->back()->with('success', 'Mitra industri dihapus.');
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, ?IndustryPartner $partner = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150', Rule::unique('industry_partners', 'name')->ignore($partner?->id)],
            'sector' => ['nullable', 'string', 'max:100'],
            'address' => ['nullable', 'string', 'max:500'],
            'contact_person' => ['nullable', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+\-\s()]+$/'],
            'email' => ['nullable', 'email', 'max:150'],
            'mou_number' => ['nullable', 'string', 'max:100'],
            'mou_until' => ['nullable', 'date'],
            'is_active' => ['required', 'boolean'],
            'notes' => ['nullable', 'string', 'max:500'],
        ], [
            'phone.regex' => 'Nomor telepon hanya boleh angka, spasi, +, -, dan tanda kurung.',
        ]);

        $data['is_active'] = (bool) $data['is_active'];

        return $data;
    }
}
