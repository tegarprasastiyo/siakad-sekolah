<?php

namespace App\Support;

use App\Models\Student;

/**
 * Bagian tambahan portal orang tua dari modul lain (kedisiplinan, rapor, tagihan).
 * Setiap modul menambahkan ringkasannya di sini agar halaman "Anak Saya" tetap satu pintu.
 */
final class ParentPortalSections
{
    /** @return array<string, mixed> */
    public static function for(Student $child): array
    {
        return [];
    }
}
