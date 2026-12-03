<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Pesanan pembayaran online ke Midtrans. Semua kolom diisi lewat forceFill oleh
 * OnlinePaymentController/MidtransNotificationController, bukan dari input pengguna.
 */
class OnlinePayment extends Model
{
    protected $guarded = ['*'];

    protected $hidden = ['snap_token'];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'needs_review' => 'boolean',
            'expires_at' => 'datetime',
            'settled_at' => 'datetime',
        ];
    }

    public function invoice(): BelongsTo
    {
        return $this->belongsTo(Invoice::class);
    }

    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class);
    }

    public function isOpen(): bool
    {
        return $this->status === 'pending' && $this->expires_at->isFuture();
    }
}
