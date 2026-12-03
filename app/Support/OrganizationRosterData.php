<?php

namespace App\Support;

use App\Models\Staff;
use App\Models\Teacher;

class OrganizationRosterData
{
    /** @return array<int, array{id: int, title: string, name: string, photo_path: ?string, photo_url: ?string}> */
    public static function teachers(array $structure): array
    {
        $photos = (array) data_get($structure, 'rosterPhotos.teachers', []);

        return Teacher::active()
            ->orderBy('name')
            ->get(['id', 'name', 'position'])
            ->map(fn (Teacher $teacher): array => self::person(
                $teacher->id,
                $teacher->position ?: 'Guru',
                $teacher->name,
                $photos[$teacher->id]['photo_path'] ?? null,
            ))
            ->all();
    }

    /** @return array<int, array{id: int, title: string, name: string, photo_path: ?string, photo_url: ?string}> */
    public static function supportStaff(array $structure): array
    {
        $photos = (array) data_get($structure, 'rosterPhotos.supportStaff', []);

        return Staff::query()
            ->where('status', 'aktif')
            ->orderBy('name')
            ->get(['id', 'name', 'position'])
            ->filter(fn (Staff $staff): bool => self::supportTitle($staff->position) !== null)
            ->map(fn (Staff $staff): array => self::person(
                $staff->id,
                self::supportTitle($staff->position) ?? 'Customer Service',
                $staff->name,
                $photos[$staff->id]['photo_path'] ?? null,
            ))
            ->all();
    }

    public static function supportTitle(?string $position): ?string
    {
        if (preg_match('/satpam|security/i', (string) $position) === 1) {
            return 'Satpam';
        }

        if (preg_match('/\bcs\b|customer service|layanan pelanggan|front office/i', (string) $position) === 1) {
            return 'Customer Service';
        }

        return null;
    }

    /** @return array{id: int, title: string, name: string, photo_path: ?string, photo_url: ?string} */
    private static function person(int $id, string $title, string $name, ?string $photoPath): array
    {
        return [
            'id' => $id,
            'title' => $title,
            'name' => $name,
            'photo_path' => $photoPath,
            'photo_url' => $photoPath
                ? '/organization-photo/'.rawurlencode(basename($photoPath))
                : null,
        ];
    }
}
