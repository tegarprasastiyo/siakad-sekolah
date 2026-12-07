<?php

namespace App\Http\Controllers;

use App\Models\SchoolSetting;
use App\Models\Staff;
use App\Models\Teacher;
use App\Services\ActivityLogger;
use App\Support\OrganizationRosterData;
use App\Support\OrganizationStructureData;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class OrganizationStructureController extends Controller
{
    public function index(): Response
    {
        $settings = SchoolSetting::current();
        $rawStructure = $settings->organization_structure ?: OrganizationStructureData::defaults();
        $structure = $rawStructure;
        $structure = OrganizationStructureData::withPhotoUrls($structure);

        return Inertia::render('organization/structure', [
            'structure' => $structure,
            'teachers' => OrganizationRosterData::teachers($rawStructure),
            'supportStaff' => OrganizationRosterData::supportStaff($rawStructure),
            'canEdit' => request()->user()?->hasPermissionTo('organization_structure.update') ?? false,
        ]);
    }

    public function showPhoto(string $filename)
    {
        $path = 'organization/'.$filename;
        abort_unless(Storage::disk('public')->exists($path), 404);

        return Storage::disk('public')->response($path, null, [
            'Cache-Control' => 'public, max-age=86400',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function update(Request $request)
    {
        $validated = $request->validate([
            'structure' => ['required', 'array'],
            'structure.leadership' => ['required', 'array', 'min:1'],
            'structure.leadership.*.title' => ['required', 'string', 'max:160'],
            'structure.leadership.*.name' => ['nullable', 'string', 'max:255'],
            'structure.leadership.*.photo_path' => ['nullable', 'string', 'max:255'],
            'structure.committee' => ['required', 'array'],
            'structure.committee.title' => ['required', 'string', 'max:160'],
            'structure.committee.name' => ['nullable', 'string', 'max:255'],
            'structure.committee.photo_path' => ['nullable', 'string', 'max:255'],
            'structure.vicePrincipals' => ['present', 'array'],
            'structure.vicePrincipals.*.title' => ['required', 'string', 'max:160'],
            'structure.vicePrincipals.*.name' => ['nullable', 'string', 'max:255'],
            'structure.vicePrincipals.*.photo_path' => ['nullable', 'string', 'max:255'],
            'structure.departments' => ['present', 'array'],
            'structure.departments.*.title' => ['required', 'string', 'max:160'],
            'structure.departments.*.items' => ['required', 'array'],
            'structure.departments.*.items.*.title' => ['required', 'string', 'max:160'],
            'structure.departments.*.items.*.name' => ['nullable', 'string', 'max:255'],
            'structure.departments.*.items.*.photo_path' => ['nullable', 'string', 'max:255'],
            'structure.rosterPhotos' => ['sometimes', 'array'],
            'structure.rosterPhotos.teachers' => ['sometimes', 'array'],
            'structure.rosterPhotos.teachers.*' => ['sometimes', 'array'],
            'structure.rosterPhotos.teachers.*.photo_path' => ['nullable', 'string', 'max:255'],
            'structure.rosterPhotos.supportStaff' => ['sometimes', 'array'],
            'structure.rosterPhotos.supportStaff.*' => ['sometimes', 'array'],
            'structure.rosterPhotos.supportStaff.*.photo_path' => ['nullable', 'string', 'max:255'],
        ]);

        $settings = SchoolSetting::current();
        $structure = $this->stripPhotoUrls($validated['structure']);
        $previousPaths = $this->photoPaths($settings->organization_structure ?? []);
        $nextPaths = $this->photoPaths($structure);

        foreach (array_diff($previousPaths, $nextPaths) as $path) {
            Storage::disk('public')->delete($path);
        }

        $settings->update(['organization_structure' => $structure]);
        ActivityLogger::log('update', 'Memperbarui struktur organisasi sekolah', null, 'settings');

        return back()->with('success', 'Struktur organisasi berhasil disimpan.');
    }

    public function updatePhoto(Request $request)
    {
        $request->validate([
            'path' => ['required', 'string', 'max:120', 'regex:/^(committee|leadership\.\d+|vicePrincipals\.\d+|departments\.\d+\.items\.\d+|rosterPhotos\.(teachers|supportStaff)\.\d+)$/'],
            'photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $settings = SchoolSetting::current();
        $structure = $settings->organization_structure ?: OrganizationStructureData::defaults();
        $path = $request->string('path')->toString();
        $isRosterPhoto = str_starts_with($path, 'rosterPhotos.');
        if ($isRosterPhoto) {
            abort_unless($this->activeRosterPerson($path), 404);
        }
        $person = Arr::get($structure, $path, []);

        abort_unless(is_array($person) && ($isRosterPhoto || array_key_exists('title', $person)), 404);

        if (! empty($person['photo_path'])) {
            Storage::disk('public')->delete($person['photo_path']);
        }

        $person['photo_path'] = $request->file('photo')->store('organization', 'public');
        Arr::set($structure, $path, $person);
        $settings->update(['organization_structure' => $structure]);

        return back()->with('success', 'Foto berhasil diperbarui.');
    }

    public function removePhoto(Request $request)
    {
        $validated = $request->validate([
            'path' => ['required', 'string', 'max:120', 'regex:/^(committee|leadership\.\d+|vicePrincipals\.\d+|departments\.\d+\.items\.\d+|rosterPhotos\.(teachers|supportStaff)\.\d+)$/'],
        ]);
        $settings = SchoolSetting::current();
        $structure = $settings->organization_structure ?: OrganizationStructureData::defaults();
        $path = $validated['path'];
        $person = Arr::get($structure, $path);
        $isRosterPhoto = str_starts_with($path, 'rosterPhotos.');

        if ($isRosterPhoto) {
            abort_unless($this->activeRosterPerson($path), 404);
        }

        abort_unless(is_array($person) && ($isRosterPhoto || array_key_exists('title', $person)), 404);

        if (! empty($person['photo_path'])) {
            Storage::disk('public')->delete($person['photo_path']);
            if ($isRosterPhoto) {
                Arr::forget($structure, $path);
            } else {
                unset($person['photo_path']);
                Arr::set($structure, $path, $person);
            }
            $settings->update(['organization_structure' => $structure]);
        }

        return back()->with('success', 'Foto berhasil dihapus.');
    }

    private function stripPhotoUrls(array $value): array
    {
        unset($value['photo_url']);

        foreach ($value as $key => $item) {
            if (is_array($item)) {
                $value[$key] = $this->stripPhotoUrls($item);
            }
        }

        return $value;
    }

    private function photoPaths(array $value): array
    {
        $paths = [];
        array_walk_recursive($value, function ($item, $key) use (&$paths) {
            if ($key === 'photo_path' && is_string($item) && $item !== '') {
                $paths[] = $item;
            }
        });

        return $paths;
    }

    private function activeRosterPerson(string $path): bool
    {
        if (preg_match('/^rosterPhotos\.teachers\.(\d+)$/', $path, $matches) === 1) {
            return Teacher::active()->whereKey((int) $matches[1])->exists();
        }

        if (preg_match('/^rosterPhotos\.supportStaff\.(\d+)$/', $path, $matches) === 1) {
            $staff = Staff::query()->where('status', 'aktif')->find((int) $matches[1]);

            return $staff !== null && OrganizationRosterData::supportTitle($staff->position) !== null;
        }

        return false;
    }
}
