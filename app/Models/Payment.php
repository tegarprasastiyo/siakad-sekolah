<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Bukti transfer disimpan di disk privat; dibuka hanya lewat PaymentController::proof.
 *
 * @property int $id
 * @property int $invoice_id
 * @property int $amount
 * @property string $method
 * @property Carbon $paid_on
 * @property string $status
 * @property string|null $proof_path
 * @property string|null $payer_note
 * @property string|null $rejection_reason
 * @property int|null $submitted_by
 * @property int|null $verified_by
 * @property Carbon|null $verified_at
 */
class Payment extends Model
{
    public const PROOF_DISK = 'local';

    public const STATUS_LABELS = [
        'menunggu' => 'Menunggu verifikasi',
        'diterima' => 'Diterima',
        'ditolak' => 'Ditolak',
    ];

    protected $fillable = ['invoice_id', 'amount', 'method', 'paid_on', 'proof_path', 'payer_note', 'submitted_by'];

    protected $hidden = ['proof_path'];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'paid_on' => 'date',
            'verified_at' => 'datetime',
        ];
    }

    public function invoice(): BelongsTo
    {
        return $this->belongsTo(Invoice::class);
    }

    public function submitter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'submitted_by');
    }

    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    /** Nomor kwitansi hanya ada untuk pembayaran yang sudah diterima. */
    public function receiptNumber(): ?string
    {
        if ($this->status !== 'diterima') {
            return null;
        }

        return 'KW-'.$this->paid_on->format('Y').'-'.str_pad((string) $this->id, 6, '0', STR_PAD_LEFT);
    }
}
