<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Support\Facades\Hash;

/**
 * Sandi awal acak per akun untuk kartu login (AUTH-02).
 * Alfabet tanpa karakter yang mudah tertukar (0/O, 1/l/I) supaya mudah diketik dari kertas.
 */
final class InitialPassword
{
    private const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

    private const LENGTH = 10;

    public static function generate(): string
    {
        $max = strlen(self::ALPHABET) - 1;
        $password = '';

        for ($i = 0; $i < self::LENGTH; $i++) {
            $password .= self::ALPHABET[random_int(0, $max)];
        }

        return $password;
    }

    /**
     * Pasang sandi awal baru pada akun: wajib diganti saat login berikutnya.
     */
    public static function assign(User $user): string
    {
        $plain = self::generate();

        $user->forceFill([
            'password' => Hash::make($plain),
            'must_change_password' => true,
            'initial_password' => $plain,
        ])->save();

        return $plain;
    }

    /**
     * Pemilik akun sudah menetapkan sandinya sendiri.
     */
    public static function clear(User $user): void
    {
        if (! $user->must_change_password && $user->initial_password === null) {
            return;
        }

        $user->forceFill([
            'must_change_password' => false,
            'initial_password' => null,
        ])->save();
    }
}
