<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LabItemUnit extends Model
{
    public const CONDITIONS = [
        'baik' => 'Baik',
        'rusak_ringan' => 'Rusak ringan',
        'rusak_berat' => 'Rusak berat',
        'hilang' => 'Hilang',
    ];

    protected $fillable = ['lab_item_id', 'sequence', 'code', 'condition', 'received_on', 'source', 'notes', 'recorded_by'];

    protected function casts(): array
    {
        return ['received_on' => 'date', 'sequence' => 'integer'];
    }

    public function item(): BelongsTo
    {
        return $this->belongsTo(LabItem::class, 'lab_item_id');
    }
}
