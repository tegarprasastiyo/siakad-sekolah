<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Inventory extends Model
{
    public const CATEGORIES = [
        'elektronik' => 'Elektronik',
        'mebel' => 'Mebel',
        'alat_praktik' => 'Alat praktik',
        'olahraga' => 'Olahraga',
        'buku' => 'Buku',
        'kendaraan' => 'Kendaraan',
        'lainnya' => 'Lainnya',
    ];

    protected $fillable = [
        'code', 'name', 'category', 'room_id', 'quantity', 'condition',
        'acquired_year', 'funding_source', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'acquired_year' => 'integer',
        ];
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }

    public function damageReports(): HasMany
    {
        return $this->hasMany(DamageReport::class);
    }
}
