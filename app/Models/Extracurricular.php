<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Ekstrakurikuler (wajib: Pramuka; pilihan) dan organisasi siswa (OSIS/MPK).
 */
class Extracurricular extends Model
{
    public const CATEGORIES = ['wajib', 'pilihan', 'organisasi'];

    public const CATEGORY_LABELS = [
        'wajib' => 'Ekskul Wajib',
        'pilihan' => 'Ekskul Pilihan',
        'organisasi' => 'Organisasi Siswa',
    ];

    protected $fillable = ['name', 'category', 'coach_teacher_id', 'schedule', 'location', 'description', 'is_active'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }

    public function coach(): BelongsTo
    {
        return $this->belongsTo(Teacher::class, 'coach_teacher_id');
    }

    public function members(): HasMany
    {
        return $this->hasMany(ExtracurricularMember::class);
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }
}
