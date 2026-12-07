<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Kode klasifikasi surat (mis. 400.3.5.02 — Surat Undangan) yang dipakai dalam nomor surat. */
class LetterCode extends Model
{
    protected $fillable = ['code', 'name', 'is_active'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }

    /** @return array<int, array{value: string, label: string}> */
    public static function options(): array
    {
        return self::query()->where('is_active', true)->get(['code', 'name'])
            ->sortBy('code', SORT_NATURAL)->values()
            ->map(fn (self $code) => ['value' => $code->code, 'label' => "{$code->code} — {$code->name}"])
            ->all();
    }
}
