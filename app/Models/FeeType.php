<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string $name
 * @property string $billing_cycle
 * @property int $amount
 * @property string|null $description
 * @property bool $is_active
 */
class FeeType extends Model
{
    public const CYCLES = ['bulanan', 'semester', 'tahunan', 'sekali'];

    protected $fillable = ['name', 'billing_cycle', 'amount', 'description', 'is_active'];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }

    /** @param  Builder<FeeType>  $query */
    public function scopeActive(Builder $query): void
    {
        $query->where('is_active', true);
    }
}
