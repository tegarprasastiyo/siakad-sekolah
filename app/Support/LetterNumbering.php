<?php

namespace App\Support;

use App\Models\SchoolLetter;
use Illuminate\Support\Carbon;

/**
 * Nomor urut surat terpusat: satu urutan per jenis (masuk/keluar) per tahun surat,
 * dipakai bersama oleh surat digital dan surat yang dicatat manual.
 * Panggil di dalam transaksi agar baris terkunci sampai surat tersimpan.
 */
final class LetterNumbering
{
    private const ROMAN = [1 => 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

    public static function next(string $type, Carbon $date): int
    {
        return (int) SchoolLetter::query()
            ->where('type', $type)
            ->whereBetween('letter_date', [$date->copy()->startOfYear()->toDateString(), $date->copy()->endOfYear()->toDateString()])
            ->lockForUpdate()
            ->max('sequence_number') + 1;
    }

    /** Nomor urut terakhir per tahun, untuk pratinjau nomor di formulir. */
    public static function lastByYear(string $type): array
    {
        return SchoolLetter::query()
            ->where('type', $type)
            ->whereNotNull('sequence_number')
            ->get(['letter_date', 'sequence_number'])
            ->groupBy(fn (SchoolLetter $letter) => $letter->letter_date->format('Y'))
            ->map(fn ($letters) => (int) $letters->max('sequence_number'))
            ->all();
    }

    /** Contoh: 007 / 400.3.5.02 / SMK AS SYIFA / XII / 2026 */
    public static function format(int $sequence, string $code, string $unit, Carbon $date): string
    {
        return sprintf('%03d / %s / %s / %s / %s', $sequence, $code, trim($unit), self::ROMAN[(int) $date->format('n')], $date->format('Y'));
    }

    /** Nomor agenda surat masuk. Contoh: 012 / SM / 2026 */
    public static function agenda(int $sequence, Carbon $date): string
    {
        return sprintf('%03d / SM / %s', $sequence, $date->format('Y'));
    }
}
