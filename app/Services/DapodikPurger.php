<?php

namespace App\Services;

use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;

/**
 * Menghapus data guru / murid untuk persiapan impor ulang dari Dapodik.
 * Relasi bergantung sudah diatur (cascade / nullOnDelete) pada skema.
 */
class DapodikPurger
{
    /**
     * @return array{teachers: int, users: int}
     */
    public function teachers(bool $withUsers = false): array
    {
        $userIds = Teacher::whereNotNull('user_id')->pluck('user_id');

        $deleted = Teacher::query()->delete();
        $users = 0;

        if ($withUsers && $userIds->isNotEmpty()) {
            $users = User::whereIn('id', $userIds->all())->delete();
        }

        return ['teachers' => $deleted, 'users' => $users];
    }

    /**
     * @return array{students: int, users: int}
     */
    public function students(bool $withUsers = false): array
    {
        $userIds = Student::whereNotNull('user_id')->pluck('user_id');

        $deleted = Student::query()->delete();
        $users = 0;

        if ($withUsers && $userIds->isNotEmpty()) {
            $users = User::whereIn('id', $userIds->all())->delete();
        }

        return ['students' => $deleted, 'users' => $users];
    }
}
