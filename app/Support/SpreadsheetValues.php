<?php

namespace App\Support;

use DateTime;

/**
 * Normalisasi nilai sel spreadsheet Dapodik (teks, angka, tanggal, enum)
 * yang dipakai bersama oleh importer Dapodik.
 */
final class SpreadsheetValues
{
    public static function normalizeLabel(mixed $value): string
    {
        return strtolower((string) preg_replace('/[^a-z0-9]/i', '', (string) $value));
    }

    public static function text(mixed $value): string
    {
        return trim((string) $value);
    }

    public static function intOrNull(mixed $value): ?int
    {
        $value = self::text($value);

        if ($value === '' || ! is_numeric($value)) {
            return null;
        }

        return (int) round((float) $value);
    }

    public static function dateOrNull(mixed $value): ?string
    {
        $value = self::text($value);

        if ($value === '') {
            return null;
        }

        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
            return $value;
        }

        if (preg_match('#^\d{1,2}[/-]\d{1,2}[/-]\d{4}$#', $value)) {
            $date = DateTime::createFromFormat('d/m/Y', str_replace('-', '/', $value));

            return $date ? $date->format('Y-m-d') : null;
        }

        if (is_numeric($value)) {
            $serial = (int) $value;

            if ($serial > 20000 && $serial < 80000) {
                return (new DateTime('1899-12-30'))->modify("+{$serial} days")->format('Y-m-d');
            }
        }

        return null;
    }

    public static function gender(mixed $value, string $default = 'L'): string
    {
        $normalized = strtoupper(self::text($value));

        if ($normalized === '') {
            return $default;
        }

        if ($normalized[0] === 'L') {
            return 'L';
        }

        if ($normalized[0] === 'P') {
            return 'P';
        }

        return $default;
    }

    public static function employmentStatus(mixed $value): string
    {
        $normalized = self::normalizeLabel($value);

        if (str_contains($normalized, 'pppk')) {
            return 'pppk';
        }

        if (str_contains($normalized, 'pns') || str_contains($normalized, 'negeri')) {
            return 'pns';
        }

        return 'honorer';
    }
}
