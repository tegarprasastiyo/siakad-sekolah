<?php

namespace App\Support;

use App\Models\Major;
use App\Models\Role;
use App\Models\Room;
use App\Models\Teacher;
use App\Models\User;

/**
 * Cakupan inventaris lab: kajur hanya lab (ruang lab/bengkel) jurusan yang ia pimpin;
 * waka, operator, dan kepala sekolah melihat semua lab.
 */
final class LabScope
{
    public const LAB_TYPES = ['lab', 'bengkel'];

    private const SCHOOL_WIDE_ROLES = ['waka', 'operator', 'kepala_sekolah'];

    /** @return array<int, int>|null null berarti semua lab */
    public static function roomIds(User $user): ?array
    {
        if ($user->hasAnyRole(self::SCHOOL_WIDE_ROLES)) {
            return null;
        }

        $majorIds = self::headedMajorIds($user);
        if ($majorIds === []) {
            return [];
        }

        return Room::query()->whereIn('type', self::LAB_TYPES)->whereIn('major_id', $majorIds)->pluck('id')->all();
    }

    /** @return array<int, int> */
    public static function headedMajorIds(User $user): array
    {
        $teacherId = $user->teacher?->id;

        return $teacherId === null ? [] : Major::query()->where('head_teacher_id', $teacherId)->pluck('id')->all();
    }

    public static function assert(User $user, int $roomId): void
    {
        $ids = self::roomIds($user);
        abort_unless($ids === null || in_array($roomId, $ids, true), 403, 'Lab ini bukan lab jurusan Anda.');
    }

    /**
     * Role kajur mengikuti penunjukan di data Jurusan: dipasang bila guru memimpin
     * minimal satu jurusan, dilepas bila tidak lagi.
     */
    public static function syncHeadRole(?Teacher $teacher): void
    {
        $user = $teacher?->user;
        $roleId = Role::query()->where('name', 'kajur')->value('id');
        if ($user === null || $roleId === null) {
            return;
        }

        if (Major::query()->where('head_teacher_id', $teacher->id)->exists()) {
            $user->roles()->syncWithoutDetaching([$roleId]);
        } else {
            $user->roles()->detach($roleId);
        }
    }
}
