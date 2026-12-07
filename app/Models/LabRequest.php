<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LabRequest extends Model
{
    public const STATUSES = [
        'diajukan' => 'Diajukan',
        'disetujui' => 'Disetujui',
        'ditolak' => 'Ditolak',
        'terpenuhi' => 'Terpenuhi',
    ];

    protected $fillable = [
        'room_id', 'lab_item_id', 'item_name', 'specification', 'quantity', 'unit',
        'estimated_price', 'reason', 'status', 'requested_by', 'decided_by', 'decision_note', 'decided_at',
    ];

    protected function casts(): array
    {
        return ['quantity' => 'integer', 'estimated_price' => 'integer', 'decided_at' => 'datetime'];
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }

    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by');
    }
}
