<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string $name
 * @property string $category
 * @property int $points
 * @property string|null $description
 * @property bool $is_active
 */
class ViolationType extends Model
{
    public const CATEGORIES = ['ringan', 'sedang', 'berat'];

    protected $fillable = ['name', 'category', 'points', 'description', 'is_active'];

    protected function casts(): array
    {
        return [
            'points' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function records(): HasMany
    {
        return $this->hasMany(DisciplinaryRecord::class);
    }

    /** @param  Builder<ViolationType>  $query */
    public function scopeActive(Builder $query): void
    {
        $query->where('is_active', true);
    }
}
