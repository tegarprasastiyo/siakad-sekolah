<?php

namespace App\Support;

use App\Models\Guardian;
use App\Models\Staff;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;

/**
 * AUTH-05: login boleh memakai email, NIS/NISN (murid), NIP/NUPTK (GTK),
 * atau nomor HP (orang tua/wali). Hanya dipakai bila cocok dengan tepat satu akun.
 */
final class LoginIdentifier
{
    public static function resolve(string $input): ?User
    {
        $value = trim($input);

        if ($value === '') {
            return null;
        }

        if (str_contains($value, '@')) {
            return User::where('email', mb_strtolower($value))->first();
        }

        $userIds = collect()
            ->merge(Student::where('nis', $value)->orWhere('nisn', $value)->whereNotNull('user_id')->pluck('user_id'))
            ->merge(Teacher::where('nip', $value)->orWhere('nuptk', $value)->whereNotNull('user_id')->pluck('user_id'))
            ->merge(Staff::where('nip', $value)->whereNotNull('user_id')->pluck('user_id'));

        $phone = self::normalizePhone($value);
        if ($phone !== null) {
            $userIds = $userIds->merge(
                Guardian::whereNotNull('user_id')
                    ->whereNotNull('phone')
                    ->get(['user_id', 'phone'])
                    ->filter(fn (Guardian $guardian) => self::normalizePhone((string) $guardian->phone) === $phone)
                    ->pluck('user_id'),
            );
        }

        $userIds = $userIds->filter()->unique()->values();

        return $userIds->count() === 1 ? User::find($userIds->first()) : null;
    }

    /** 08xx / +628xx / 628xx → 628xx; selain nomor HP → null. */
    public static function normalizePhone(string $value): ?string
    {
        $digits = preg_replace('/\D+/', '', $value) ?? '';

        if (str_starts_with($digits, '0')) {
            $digits = '62'.substr($digits, 1);
        }

        return preg_match('/^628\d{7,12}$/', $digits) === 1 ? $digits : null;
    }
}
