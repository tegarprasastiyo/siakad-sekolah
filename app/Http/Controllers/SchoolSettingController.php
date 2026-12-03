<?php

namespace App\Http\Controllers;

use App\Models\SchoolSetting;
use App\Models\Major;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class SchoolSettingController extends Controller
{
    /**
     * Susun aturan validasi konten landing untuk prefix tertentu
     * (`landing` untuk Bahasa Indonesia, `landing_en` untuk Bahasa Inggris).
     *
     * @return array<string, array<int, string>>
     */
    private static function landingRules(string $prefix): array
    {
        $rules = [];

        foreach (self::LANDING_RULES as $key => $value) {
            $rules[$key === 'landing' ? $prefix : preg_replace('/^landing\./', $prefix.'.', $key)] = $value;
        }

        return $rules;
    }

    private const LANDING_RULES = [
        'landing' => ['nullable', 'array'],
        'landing.hero' => ['nullable', 'array'],
        'landing.hero.label' => ['nullable', 'string', 'max:120'],
        'landing.hero.title' => ['nullable', 'string', 'max:255'],
        'landing.hero.lede' => ['nullable', 'string', 'max:500'],
        'landing.programs' => ['nullable', 'array'],
        'landing.programs.eyebrow' => ['nullable', 'string', 'max:120'],
        'landing.programs.title' => ['nullable', 'string', 'max:255'],
        'landing.programs.areas' => ['nullable', 'array'],
        'landing.programs.areas.*.label' => ['nullable', 'string', 'max:160'],
        'landing.programs.areas.*.icon' => ['nullable', 'string', 'max:40'],
        'landing.levels' => ['nullable', 'array'],
        'landing.levels.eyebrow' => ['nullable', 'string', 'max:120'],
        'landing.levels.title' => ['nullable', 'string', 'max:255'],
        'landing.levels.items' => ['nullable', 'array'],
        'landing.levels.items.*.label' => ['nullable', 'string', 'max:160'],
        'landing.levels.items.*.icon' => ['nullable', 'string', 'max:40'],
        'landing.events' => ['nullable', 'array'],
        'landing.events.eyebrow' => ['nullable', 'string', 'max:120'],
        'landing.events.title' => ['nullable', 'string', 'max:255'],
        'landing.events.body' => ['nullable', 'string', 'max:1000'],
        'landing.events.link' => ['nullable', 'string', 'max:255'],
        'landing.academic' => ['nullable', 'array'],
        'landing.academic.title' => ['nullable', 'string', 'max:255'],
        'landing.academic.body' => ['nullable', 'string', 'max:1000'],
        'landing.academic.links' => ['nullable', 'array'],
        'landing.academic.links.*' => ['nullable', 'string', 'max:255'],
        'landing.profile' => ['nullable', 'array'],
        'landing.profile.title' => ['nullable', 'string', 'max:255'],
        'landing.profile.body' => ['nullable', 'string', 'max:1000'],
        'landing.profile.links' => ['nullable', 'array'],
        'landing.profile.links.*' => ['nullable', 'string', 'max:255'],
        'landing.profile.vision' => ['nullable', 'string', 'max:1000'],
        'landing.profile.missions' => ['nullable', 'array'],
        'landing.profile.missions.*' => ['nullable', 'string', 'max:255'],
        'landing.profile.history' => ['nullable', 'string', 'max:2000'],
        'landing.stats' => ['nullable', 'array'],
        'landing.stats.*.title' => ['nullable', 'string', 'max:160'],
        'landing.stats.*.description' => ['nullable', 'string', 'max:500'],
        'landing.stats.*.note' => ['nullable', 'string', 'max:160'],
        'landing.system' => ['nullable', 'array'],
        'landing.system.eyebrow' => ['nullable', 'string', 'max:120'],
        'landing.system.title' => ['nullable', 'string', 'max:255'],
        'landing.system.subtitle' => ['nullable', 'string', 'max:500'],
        'landing.system.cards' => ['nullable', 'array'],
        'landing.system.cards.*.title' => ['nullable', 'string', 'max:160'],
        'landing.system.cards.*.description' => ['nullable', 'string', 'max:500'],
        'landing.system.cards.*.icon' => ['nullable', 'string', 'max:40'],
        'landing.system.cards.*.tone' => ['nullable', 'in:ink,jacaranda,sandstone'],
        'landing.alumni' => ['nullable', 'array'],
        'landing.alumni.title' => ['nullable', 'string', 'max:255'],
        'landing.alumni.body' => ['nullable', 'string', 'max:1000'],
        'landing.alumni.links' => ['nullable', 'array'],
        'landing.alumni.links.*' => ['nullable', 'string', 'max:255'],
        'landing.industry' => ['nullable', 'array'],
        'landing.industry.title' => ['nullable', 'string', 'max:255'],
        'landing.industry.body' => ['nullable', 'string', 'max:1000'],
        'landing.industry.links' => ['nullable', 'array'],
        'landing.industry.links.*' => ['nullable', 'string', 'max:255'],
        'landing.news' => ['nullable', 'array'],
        'landing.news.eyebrow' => ['nullable', 'string', 'max:120'],
        'landing.news.title' => ['nullable', 'string', 'max:255'],
        'landing.news.items' => ['nullable', 'array'],
        'landing.news.items.*.title' => ['nullable', 'string', 'max:160'],
        'landing.news.items.*.description' => ['nullable', 'string', 'max:500'],
        'landing.news.items.*.icon' => ['nullable', 'string', 'max:40'],
        'landing.news.items.*.tone' => ['nullable', 'in:ink,jacaranda,sandstone'],
        'landing.contact' => ['nullable', 'array'],
        'landing.contact.heading' => ['nullable', 'string', 'max:255'],
        'landing.footer' => ['nullable', 'array'],
        'landing.footer.tagline' => ['nullable', 'string', 'max:500'],
        'landing.footer.socials' => ['nullable', 'array'],
        'landing.footer.socials.*.label' => ['nullable', 'string', 'max:80'],
        'landing.footer.socials.*.href' => ['nullable', 'string', 'url:https', 'max:2048'],
        'landing.footer.legal_links' => ['nullable', 'array'],
        'landing.footer.legal_links.*.label' => ['nullable', 'string', 'max:120'],
        'landing.footer.legal_links.*.href' => ['nullable', 'string', 'max:2048', 'regex:/^(https?:\/\/|\/|#)[^\s]*$/i'],
    ];

    /**
     * Slot gambar yang bisa dikelola di halaman Media Website.
     *
     * @var array<string, string>
     */
    private const LANDING_MEDIA_SLOTS = [
        'hero_slide_1' => 'Hero — Slide 1',
        'hero_slide_2' => 'Hero — Slide 2',
        'hero_slide_3' => 'Hero — Slide 3',
        'hero_slide_4' => 'Hero — Slide 4',
        'akademik' => 'Akademik',
        'profil' => 'Profil sekolah',
        'kegiatan' => 'Kegiatan',
        'alumni' => 'Alumni & dunia kerja',
        'industri' => 'Kemitraan industri',
        'sistem_1' => 'Sistem — Akademik',
        'sistem_2' => 'Sistem — Presensi & Jurnal',
        'sistem_3' => 'Sistem — Komunikasi',
        'berita_1' => 'Berita 1',
        'berita_2' => 'Berita 2',
        'berita_3' => 'Berita 3',
    ];

    public function edit(): Response
    {
        return Inertia::render('settings/school', [
            'setting' => SchoolSetting::current(),
        ]);
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'school_name' => ['required', 'string', 'max:255'],
            'npsn' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:500'],
            'letterhead_name' => ['nullable', 'string', 'max:255'],
            'letterhead_address' => ['nullable', 'string', 'max:500'],
            'letterhead_legal' => ['nullable', 'string', 'max:2000'],
            'city' => ['nullable', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'website' => ['nullable', 'string', 'max:255'],
            'headmaster' => ['nullable', 'string', 'max:255'],
        ]);

        SchoolSetting::current()->update($data);

        ActivityLogger::log('update', 'Memperbarui identitas sekolah', null, 'settings');

        return redirect()->back()->with('success', 'Identitas sekolah berhasil diperbarui.');
    }

    public function uploadLetterhead(Request $request)
    {
        $data = $request->validate([
            'letterhead_image' => ['required', 'image', 'mimes:jpeg,png,webp', 'max:5120'],
        ], [
            'letterhead_image.required' => 'Pilih gambar kop surat terlebih dahulu.',
            'letterhead_image.image' => 'File kop harus berupa gambar.',
            'letterhead_image.mimes' => 'Format kop harus JPG, PNG, atau WebP.',
            'letterhead_image.max' => 'Ukuran gambar kop maksimal 5 MB.',
        ]);

        $setting = SchoolSetting::current();
        $path = $data['letterhead_image']->store('letterheads', 'public');

        if ($setting->letterhead_image_path) {
            Storage::disk('public')->delete($setting->letterhead_image_path);
        }

        $setting->update(['letterhead_image_path' => $path]);
        ActivityLogger::log('update', 'Mengganti gambar kop surat', null, 'settings');

        return redirect()->back()->with('success', 'Gambar kop surat berhasil diperbarui.');
    }

    public function website(): Response
    {
        return Inertia::render('settings/website', [
            'setting' => SchoolSetting::current(),
        ]);
    }

    public function updateWebsite(Request $request)
    {
        $validated = $request->validate(array_merge(
            [
                'logo' => ['nullable', 'image', 'mimes:jpeg,png,webp,svg', 'max:3072'],
                'favicon' => ['nullable', 'file', 'mimes:jpeg,png,webp,ico,svg', 'max:2048'],
                'remove_favicon' => ['nullable', 'in:0,1'],
                'hero_photo' => ['nullable', 'image', 'mimes:jpeg,png,webp', 'max:3072'],
                'logo_bg' => ['nullable', 'regex:/^$|^#[0-9a-fA-F]{3,8}$/'],
                'header_bg' => ['nullable', 'regex:/^$|^#[0-9a-fA-F]{3,8}$/'],
                'footer_bg' => ['nullable', 'regex:/^$|^#[0-9a-fA-F]{3,8}$/'],
            ],
            self::landingRules('landing'),
            self::landingRules('landing_en'),
        ));

        $setting = SchoolSetting::current();

        $setting->logo_bg = isset($validated['logo_bg']) && $validated['logo_bg'] !== ''
            ? $validated['logo_bg']
            : null;

        $setting->header_bg = isset($validated['header_bg']) && $validated['header_bg'] !== ''
            ? $validated['header_bg']
            : null;

        $setting->footer_bg = isset($validated['footer_bg']) && $validated['footer_bg'] !== ''
            ? $validated['footer_bg']
            : null;

        if ($request->hasFile('logo')) {
            $path = $request->file('logo')->store('landing', 'public');

            if ($setting->logo_path) {
                Storage::disk('public')->delete($setting->logo_path);
            }

            $setting->logo_path = $path;
        }

        if ($request->hasFile('favicon')) {
            $path = $request->file('favicon')->store('landing', 'public');

            if ($setting->favicon_path) {
                Storage::disk('public')->delete($setting->favicon_path);
            }

            $setting->favicon_path = $path;
        } elseif ($request->boolean('remove_favicon') && $setting->favicon_path) {
            Storage::disk('public')->delete($setting->favicon_path);
            $setting->favicon_path = null;
        }

        if ($request->hasFile('hero_photo')) {
            $path = $request->file('hero_photo')->store('landing', 'public');

            if ($setting->hero_photo) {
                Storage::disk('public')->delete($setting->hero_photo);
            }

            $setting->hero_photo = $path;
        }

        if ($request->has('landing')) {
            $setting->landing = $validated['landing'] ?? [];
        }

        if ($request->has('landing_en')) {
            $setting->landing_en = $validated['landing_en'] ?? [];
        }

        $setting->save();

        ActivityLogger::log('update', 'Memperbarui tampilan website/landing page', null, 'settings');

        return redirect()->back()->with('success', 'Tampilan website berhasil diperbarui.');
    }

    public function media(): Response
    {
        return Inertia::render('settings/website-media', [
            'setting' => SchoolSetting::current(),
        ]);
    }

    public function pmb(): Response
    {
        $setting = SchoolSetting::current();

        return Inertia::render('settings/pmb', [
            'setting' => $setting,
            'majors' => Major::query()
                ->orderBy('name')
                ->get(['id', 'code', 'name', 'pmb_image_path'])
                ->map(fn (Major $major): array => [
                    'id' => $major->id,
                    'code' => $major->code,
                    'name' => $major->name,
                    'pmb_image_url' => $major->pmb_image_path
                        ? Storage::disk('public')->url($major->pmb_image_path)
                        : null,
                ]),
            'brochureUrl' => $setting->pmb_brochure_path && Storage::disk('public')->exists($setting->pmb_brochure_path)
                ? route('pmb.brochure')
                : null,
        ]);
    }

    public function updatePmbMajorPhoto(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'major_id' => ['required', 'integer', 'exists:majors,id'],
            'photo' => ['required', 'image', 'mimes:jpeg,jpg,png,webp', 'max:5120'],
        ]);

        $major = Major::query()->findOrFail($data['major_id']);
        $oldPath = $major->pmb_image_path;
        $newPath = $data['photo']->store('pmb/majors', 'public');
        $major->update(['pmb_image_path' => $newPath]);

        if ($oldPath && $oldPath !== $newPath) {
            Storage::disk('public')->delete($oldPath);
        }

        ActivityLogger::log(
            'update',
            "Mengganti foto kartu PMB jurusan {$major->name}",
            $major,
            'pmb',
        );

        return redirect()->back()->with('success', "Foto kartu {$major->name} berhasil diperbarui.");
    }

    public function updatePmbBrochure(Request $request)
    {
        $data = $request->validate([
            'brochure' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:20480'],
        ]);

        $setting = SchoolSetting::current();
        $oldPath = $setting->pmb_brochure_path;
        $newPath = $data['brochure']->store('pmb/brochures', 'public');
        $setting->update(['pmb_brochure_path' => $newPath]);

        if ($oldPath && $oldPath !== $newPath) {
            Storage::disk('public')->delete($oldPath);
        }

        ActivityLogger::log('update', 'Mengunggah brosur PMB siap cetak', null, 'pmb');

        return redirect()->back()->with('success', 'File brosur PMB berhasil diperbarui.');
    }

    public function updatePmb(Request $request)
    {
        $data = $request->validate([
            'pmb_open_date' => ['nullable', 'date'],
            'pmb_close_date' => ['nullable', 'date', 'after_or_equal:pmb_open_date'],
            'pmb_quota' => ['nullable', 'integer', 'min:0', 'max:100000'],
            'pmb_fee' => ['nullable', 'integer', 'min:0', 'max:1000000000'],
            'pmb_requirements_text' => ['nullable', 'string', 'max:5000'],
            'pmb_contact_name' => ['nullable', 'string', 'max:255'],
            'pmb_contact_phone' => ['nullable', 'string', 'max:30'],
            'pmb_contact_email' => ['nullable', 'email', 'max:255'],
        ]);

        $requirements = collect(preg_split('/\\R/', $data['pmb_requirements_text'] ?? '') ?: [])
            ->map(fn (string $line) => trim($line))
            ->filter()
            ->values()
            ->all();

        unset($data['pmb_requirements_text']);
        $data['pmb_requirements'] = $requirements;

        SchoolSetting::current()->update($data);
        ActivityLogger::log('update', 'Memperbarui informasi PMB', null, 'pmb');

        return redirect()->back()->with('success', 'Informasi PMB berhasil diperbarui.');
    }

    public function updateMedia(Request $request)
    {
        $rules = [];
        $messages = [];

        foreach (self::LANDING_MEDIA_SLOTS as $slot => $label) {
            $maxKb = str_starts_with($slot, 'hero_slide_') ? 10240 : 3072;
            $rules[$slot] = ['nullable', 'image', 'mimes:jpeg,png,webp', 'max:'.$maxKb];
            $rules['remove_'.$slot] = ['nullable', 'in:0,1'];
            $messages[$slot.'.image'] = 'File untuk "'.$label.'" harus berupa gambar.';
            $messages[$slot.'.mimes'] = 'Gambar "'.$label.'" harus berformat JPEG, PNG, atau WebP.';
            $messages[$slot.'.max'] = 'Ukuran gambar "'.$label.'" maksimal '.($maxKb / 1024).' MB.';
        }

        $request->validate($rules, $messages);

        $setting = SchoolSetting::current();
        $media = $setting->landing_media ?? [];

        foreach (self::LANDING_MEDIA_SLOTS as $slot => $_label) {
            $removed = false;

            if ($request->boolean('remove_'.$slot) && isset($media[$slot])) {
                Storage::disk('public')->delete($media[$slot]);
                unset($media[$slot]);
                $removed = true;
            }

            if ($request->hasFile($slot)) {
                $path = $request->file($slot)->store('landing', 'public');

                if (! $removed && isset($media[$slot])) {
                    Storage::disk('public')->delete($media[$slot]);
                }

                $media[$slot] = $path;
            }
        }

        $setting->landing_media = $media;
        $setting->save();

        ActivityLogger::log('update', 'Memperbarui media landing page', null, 'settings');

        return redirect()->back()->with('success', 'Media landing page berhasil diperbarui.');
    }
}
