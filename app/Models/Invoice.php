<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Saldo (paid_amount, status) hanya diubah lewat App\Services\InvoiceLedger.
 *
 * @property int $id
 * @property int $student_id
 * @property int $fee_type_id
 * @property int|null $academic_year_id
 * @property string $title
 * @property string $period
 * @property int $amount
 * @property int $discount
 * @property string|null $discount_reason
 * @property int $paid_amount
 * @property Carbon $due_date
 * @property string $status
 * @property string|null $cancelled_reason
 */
class Invoice extends Model
{
    public const STATUSES = ['belum', 'sebagian', 'lunas', 'batal'];

    public const STATUS_LABELS = [
        'belum' => 'Belum dibayar',
        'sebagian' => 'Dibayar sebagian',
        'lunas' => 'Lunas',
        'batal' => 'Dibatalkan',
    ];

    protected $fillable = [
        'student_id', 'fee_type_id', 'academic_year_id', 'title', 'period',
        'amount', 'discount', 'discount_reason', 'due_date', 'created_by',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'discount' => 'integer',
            'paid_amount' => 'integer',
            'due_date' => 'date',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function feeType(): BelongsTo
    {
        return $this->belongsTo(FeeType::class);
    }

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    public function onlinePayments(): HasMany
    {
        return $this->hasMany(OnlinePayment::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    /** @param  Builder<Invoice>  $query */
    public function scopeOpen(Builder $query): void
    {
        $query->whereIn('status', ['belum', 'sebagian']);
    }

    public function number(): string
    {
        return 'INV-'.str_pad((string) $this->id, 6, '0', STR_PAD_LEFT);
    }

    /** Jumlah yang harus dibayar setelah potongan. */
    public function netAmount(): int
    {
        return max(0, $this->amount - $this->discount);
    }

    public function remaining(): int
    {
        return $this->status === 'batal' ? 0 : max(0, $this->netAmount() - $this->paid_amount);
    }

    public function isOverdue(): bool
    {
        return in_array($this->status, ['belum', 'sebagian'], true) && $this->due_date->isBefore(today());
    }

    public function statusLabel(): string
    {
        return self::STATUS_LABELS[$this->status] ?? $this->status;
    }
}
