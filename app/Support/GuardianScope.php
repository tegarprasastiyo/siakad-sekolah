<?php

namespace App\Support;

use App\Models\Guardian;
use App\Models\Student;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;

/**
 * Batas data orang tua/wali: hanya siswa yang tertaut ke akunnya (pivot student_guardian).
 * Dipakai portal orang tua dan setiap fitur yang menampilkan data anak (SEC-02 / IDOR).
 */
final class GuardianScope
{
    public static function guardian(User $user): ?Guardian
    {
        return Guardian::where('user_id', $user->id)->first();
    }

    /** @return Collection<int, Student> */
    public static function children(User $user): Collection
    {
        $guardian = self::guardian($user);

        if ($guardian === null) {
            return new Collection;
        }

        return $guardian->students()
            ->with(['schoolClass.major', 'schoolClass.homeroomTeacher'])
            ->orderBy('name')
            ->get();
    }

    /** @return array<int, int> */
    public static function studentIds(User $user): array
    {
        $guardian = self::guardian($user);

        if ($guardian === null) {
            return [];
        }

        return $guardian->students()->pluck('students.id')->map(fn ($id) => (int) $id)->all();
    }

    public static function owns(User $user, int $studentId): bool
    {
        return in_array($studentId, self::studentIds($user), true);
    }

    public static function assertStudent(User $user, int $studentId): void
    {
        abort_unless(self::owns($user, $studentId), 403);
    }
}
