<?php

namespace App\Support;

use App\Models\Teacher;

final class HomeroomScope
{
    /** @return array<int, int> */
    public static function classIds(Teacher $teacher): array
    {
        return $teacher->homeroomClasses()
            ->orderBy('classes.id')
            ->pluck('classes.id')
            ->map(fn ($id) => (int) $id)
            ->values()
            ->all();
    }

    public static function hasClass(Teacher $teacher, int $classId): bool
    {
        return in_array($classId, self::classIds($teacher), true);
    }

    public static function assertClass(Teacher $teacher, int $classId): void
    {
        abort_unless(self::hasClass($teacher, $classId), 403);
    }
}
