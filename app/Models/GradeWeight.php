<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * AK-01: bobot komponen nilai (persen per grades.type) dan KKM per mapel per tahun ajaran.
 *
 * @property int $id
 * @property int $subject_id
 * @property int $academic_year_id
 * @property int $harian
 * @property int $tugas
 * @property int $uts
 * @property int $uas
 * @property int $praktek
 * @property int $kkm
 */
class GradeWeight extends Model
{
    public const COMPONENTS = ['harian', 'tugas', 'uts', 'uas', 'praktek'];

    public const DEFAULT_KKM = 75;

    /** Bobot bawaan bila mapel belum diatur. */
    public const DEFAULT_WEIGHTS = ['harian' => 30, 'tugas' => 20, 'uts' => 20, 'uas' => 30, 'praktek' => 0];

    protected $fillable = [
        'subject_id', 'academic_year_id', 'harian', 'tugas', 'uts', 'uas', 'praktek', 'kkm',
        'created_by', 'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'harian' => 'integer',
            'tugas' => 'integer',
            'uts' => 'integer',
            'uas' => 'integer',
            'praktek' => 'integer',
            'kkm' => 'integer',
        ];
    }

    public function subject(): BelongsTo
    {
        return $this->belongsTo(Subject::class);
    }

    /** @return array<string, int> */
    public function weights(): array
    {
        return collect(self::COMPONENTS)->mapWithKeys(fn (string $component) => [$component => (int) $this->{$component}])->all();
    }
}
