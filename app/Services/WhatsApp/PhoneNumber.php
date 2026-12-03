<?php

namespace App\Services\WhatsApp;

/** Normalisasi nomor HP Indonesia ke format 62xxxxxxxxxx. */
class PhoneNumber
{
    public static function normalize(?string $raw): ?string
    {
        $digits = preg_replace('/\D+/', '', (string) $raw) ?? '';

        if (str_starts_with($digits, '0')) {
            $digits = '62'.substr($digits, 1);
        } elseif (str_starts_with($digits, '8')) {
            $digits = '62'.$digits;
        }

        // Nomor seluler Indonesia: 62 8xx, total 11–15 digit.
        return preg_match('/^628\d{8,12}$/', $digits) === 1 ? $digits : null;
    }

    public static function mask(string $phone): string
    {
        return strlen($phone) <= 6 ? '***' : substr($phone, 0, 4).str_repeat('*', strlen($phone) - 7).substr($phone, -3);
    }
}
