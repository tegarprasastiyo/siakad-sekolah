<?php

namespace App\Http\Controllers;

use App\Models\SchoolSetting;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Pengaturan surat: identitas sekolah pada nomor surat, serta gambar TTD dan stempel digital.
 * Gambar disimpan di disk privat. Berkas lama tidak dihapus karena surat yang sudah dibuat
 * masih merujuk ke gambar saat surat itu dibuat.
 */
class LetterSettingController extends Controller
{
    private const KINDS = ['ttd' => 'signature_image_path', 'stempel' => 'stamp_image_path'];

    public function edit(): Response
    {
        $setting = SchoolSetting::current();

        return Inertia::render('letters/settings', [
            'setting' => [
                'headmaster' => $setting->headmaster,
                'signature_signer' => $setting->signature_signer ?: $setting->headmaster,
                'letter_unit_code' => $setting->letter_unit_code ?: 'SMK AS SYIFA',
                'signature_url' => $setting->signature_image_path ? route('letters.settings.asset', ['kind' => 'ttd', 'v' => md5($setting->signature_image_path)]) : null,
                'stamp_url' => $setting->stamp_image_path ? route('letters.settings.asset', ['kind' => 'stempel', 'v' => md5($setting->stamp_image_path)]) : null,
                'letterhead_name' => $setting->letterhead_name,
                'letterhead_address' => $setting->letterhead_address,
                'letterhead_legal' => $setting->letterhead_legal,
                'letterhead_image_url' => $setting->letterhead_image_url,
                'logo_url' => $setting->logo_url,
                'school_name' => $setting->school_name,
            ],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'signature_signer' => ['nullable', 'string', 'max:255'],
            'letter_unit_code' => ['required', 'string', 'max:80'],
            'letterhead_name' => ['nullable', 'string', 'max:255'],
            'letterhead_address' => ['nullable', 'string', 'max:500'],
            'letterhead_legal' => ['nullable', 'string', 'max:2000'],
        ]);
        SchoolSetting::current()->update($data);
        ActivityLogger::log('update', 'Memperbarui pengaturan surat', null, 'letters');

        return back()->with('success', 'Pengaturan surat disimpan.');
    }

    public function upload(Request $request, string $kind): RedirectResponse
    {
        abort_unless(isset(self::KINDS[$kind]), 404);
        $request->validate([
            'image' => ['required', 'image', 'mimes:png,webp', 'max:2048', 'dimensions:min_width=150,min_height=60,max_width=3000,max_height=3000'],
        ], [
            'image.mimes' => 'Gunakan gambar PNG atau WebP berlatar transparan.',
            'image.dimensions' => 'Ukuran gambar minimal 150×60 piksel dan maksimal 3000 piksel.',
        ]);

        $path = $request->file('image')->store('letter-signatures', 'local');
        SchoolSetting::current()->update([self::KINDS[$kind] => $path]);
        ActivityLogger::log('update', $kind === 'ttd' ? 'Mengganti TTD digital surat' : 'Mengganti stempel digital surat', null, 'letters');

        return back()->with('success', $kind === 'ttd' ? 'TTD digital diperbarui.' : 'Stempel digital diperbarui.');
    }

    /** Gambar kop surat (menggantikan kop teks), dipakai juga oleh Pengaturan Sekolah. */
    public function uploadLetterhead(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'letterhead_image' => ['required', 'image', 'mimes:jpeg,png,webp', 'max:5120'],
        ], [
            'letterhead_image.mimes' => 'Format kop harus JPG, PNG, atau WebP.',
            'letterhead_image.max' => 'Ukuran gambar kop maksimal 5 MB.',
        ]);
        $setting = SchoolSetting::current();
        $path = $data['letterhead_image']->store('letterheads', 'public');
        if ($setting->letterhead_image_path) {
            Storage::disk('public')->delete($setting->letterhead_image_path);
        }
        $setting->update(['letterhead_image_path' => $path]);
        ActivityLogger::log('update', 'Mengganti gambar kop surat', null, 'letters');

        return back()->with('success', 'Gambar kop surat diperbarui.');
    }

    public function removeLetterhead(): RedirectResponse
    {
        $setting = SchoolSetting::current();
        if ($setting->letterhead_image_path) {
            Storage::disk('public')->delete($setting->letterhead_image_path);
        }
        $setting->update(['letterhead_image_path' => null]);
        ActivityLogger::log('update', 'Menghapus gambar kop surat', null, 'letters');

        return back()->with('success', 'Gambar kop dihapus; surat memakai kop teks.');
    }

    public function remove(string $kind): RedirectResponse
    {
        abort_unless(isset(self::KINDS[$kind]), 404);
        SchoolSetting::current()->update([self::KINDS[$kind] => null]);
        ActivityLogger::log('update', $kind === 'ttd' ? 'Menonaktifkan TTD digital surat' : 'Menonaktifkan stempel digital surat', null, 'letters');

        return back()->with('success', $kind === 'ttd' ? 'TTD digital dinonaktifkan untuk surat baru.' : 'Stempel digital dinonaktifkan untuk surat baru.');
    }

    public function asset(string $kind): StreamedResponse
    {
        abort_unless(isset(self::KINDS[$kind]), 404);
        $path = SchoolSetting::current()->{self::KINDS[$kind]};
        abort_if($path === null || ! Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->response($path, null, ['Cache-Control' => 'private, max-age=3600']);
    }
}
