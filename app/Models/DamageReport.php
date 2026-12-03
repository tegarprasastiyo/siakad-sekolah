<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DamageReport extends Model
{
    public const SEVERITIES = [
        'ringan' => 'Ringan',
        'sedang' => 'Sedang',
        'berat' => 'Berat',
    ];

    public const STATUSES = [
        'dilaporkan' => 'Dilaporkan',
        'diproses' => 'Diproses',
        'selesai' => 'Selesai',
        'ditolak' => 'Ditolak',
    ];

    /** Status akhir: laporan ditutup dan tidak bisa diubah lagi. */
    public const CLOSED = ['selesai', 'ditolak'];

    /** Pelapor, status, dan penanganan hanya diisi lewat forceFill di controller. */
    protected $fillable = ['room_id', 'inventory_id', 'description', 'severity'];

    protected function casts(): array
    {
        return [
            'resolved_at' => 'datetime',
            'reported_by' => 'integer',
        ];
    }

    public function reporter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reported_by');
    }

    public function handler(): BelongsTo
    {
        return $this->belongsTo(User::class, 'handled_by');
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }

    public function inventory(): BelongsTo
    {
        return $this->belongsTo(Inventory::class);
    }

    public function isClosed(): bool
    {
        return in_array($this->status, self::CLOSED, true);
    }
}
