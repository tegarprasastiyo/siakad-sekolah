<?php

namespace App\Support;

use App\Models\Student;
use App\Models\User;

/**
 * Batas siswa untuk modul BK & kedisiplinan.
 * null  = tanpa batas (kepala sekolah, waka kesiswaan, atau peran lain yang diberi izin modul).
 * array = hanya siswa ini (bk: siswa binaan; wali kelas: siswa kelas perwaliannya).
 */
final class StudentCareScope
{
    /** @return array<int, int>|null */
    public static function counselingStudentIds(User $user): ?array
    {
        if ($user->hasRole('kepala_sekolah') || ! $user->hasRole('bk')) {
            return null;
        }

        $teacher = $user->teacher;

        return $teacher ? CounselingScope::studentIds($teacher) : [];
    }

    /** @return array<int, int>|null */
    public static function disciplineStudentIds(User $user): ?array
    {
        $isBk = $user->hasRole('bk');
        $isWaliKelas = $user->hasRole('wali_kelas');

        if ($user->hasAnyRole(['kepala_sekolah', 'waka_kesiswaan']) || (! $isBk && ! $isWaliKelas)) {
            return null;
        }

        $teacher = $user->teacher;

        if ($teacher === null) {
            return [];
        }

        $ids = [];

        if ($isBk) {
            $ids = CounselingScope::studentIds($teacher);
        }

        if ($isWaliKelas) {
            $classIds = HomeroomScope::classIds($teacher);
            $ids = array_merge($ids, Student::whereIn('class_id', $classIds)->pluck('id')->map(fn ($id) => (int) $id)->all());
        }

        return array_values(array_unique($ids));
    }

    /** @param  array<int, int>|null  $allowed */
    public static function assert(?array $allowed, int $studentId): void
    {
        abort_unless($allowed === null || in_array($studentId, $allowed, true), 403);
    }
}
