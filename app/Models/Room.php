<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Room extends Model
{
    public const TYPES = [
        'kelas' => 'Ruang kelas',
        'lab' => 'Laboratorium',
        'bengkel' => 'Bengkel/praktik',
        'kantor' => 'Kantor',
        'perpustakaan' => 'Perpustakaan',
        'aula' => 'Aula',
        'ibadah' => 'Tempat ibadah',
        'gudang' => 'Gudang',
        'lainnya' => 'Lainnya',
    ];

    public const CONDITIONS = [
        'baik' => 'Baik',
        'rusak_ringan' => 'Rusak ringan',
        'rusak_berat' => 'Rusak berat',
    ];

    protected $fillable = ['code', 'name', 'type', 'major_id', 'building', 'capacity', 'condition', 'notes'];

    public function major(): BelongsTo
    {
        return $this->belongsTo(Major::class);
    }

    public function labItems(): HasMany
    {
        return $this->hasMany(LabItem::class);
    }

    protected function casts(): array
    {
        return ['capacity' => 'integer'];
    }

    public function inventories(): HasMany
    {
        return $this->hasMany(Inventory::class);
    }

    public function damageReports(): HasMany
    {
        return $this->hasMany(DamageReport::class);
    }
}
