<?php

namespace App\Http\Controllers;

use App\Models\LetterCode;
use App\Models\LetterTemplate;
use App\Models\SchoolLetter;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/** Daftar kode & nama surat yang dipakai dalam penomoran surat keluar. */
class LetterCodeController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));

        return Inertia::render('letters/codes', [
            'codes' => LetterCode::query()
                ->when($search !== '', fn ($q) => $q->where(fn ($q) => $q->where('code', 'like', "%{$search}%")->orWhere('name', 'like', "%{$search}%")))
                ->orderBy('code')
                ->paginate(30)
                ->withQueryString()
                ->through(fn (LetterCode $code) => [
                    ...$code->only(['id', 'code', 'name', 'is_active']),
                    'letters_count' => SchoolLetter::query()->where('classification_code', $code->code)->count(),
                    'templates' => LetterTemplate::query()->where('classification_code', $code->code)->pluck('name'),
                ]),
            'filters' => ['search' => $search],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $code = LetterCode::create($this->validated($request));
        ActivityLogger::log('create', "Menambahkan kode surat {$code->code}", $code, 'letters');

        return back()->with('success', 'Kode surat ditambahkan.');
    }

    public function update(Request $request, LetterCode $code): RedirectResponse
    {
        $data = $this->validated($request, $code);
        if ($data['code'] !== $code->code && $this->inUse($code)) {
            return back()->with('error', 'Kode yang sudah dipakai surat atau format tidak bisa diganti. Nonaktifkan lalu buat kode baru.');
        }
        $code->update($data);
        ActivityLogger::log('update', "Memperbarui kode surat {$code->code}", $code, 'letters');

        return back()->with('success', 'Kode surat diperbarui.');
    }

    public function destroy(LetterCode $code): RedirectResponse
    {
        if ($this->inUse($code)) {
            return back()->with('error', 'Kode ini sudah dipakai surat atau format. Nonaktifkan saja agar tidak muncul lagi.');
        }
        $code->delete();
        ActivityLogger::log('delete', "Menghapus kode surat {$code->code}", null, 'letters');

        return back()->with('success', 'Kode surat dihapus.');
    }

    private function inUse(LetterCode $code): bool
    {
        return SchoolLetter::query()->where('classification_code', $code->code)->exists()
            || LetterTemplate::query()->where('classification_code', $code->code)->exists();
    }

    private function validated(Request $request, ?LetterCode $code = null): array
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:40', 'regex:/^[0-9A-Za-z.\-]+$/', Rule::unique('letter_codes', 'code')->ignore($code?->id)],
            'name' => ['required', 'string', 'max:150'],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'code.regex' => 'Kode hanya berisi angka, huruf, titik, atau tanda hubung. Contoh: 400.3.5.02',
        ]);
        $data['is_active'] = (bool) ($data['is_active'] ?? true);

        return $data;
    }
}
