<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Surat pemberitahuan tunggakan. Isi (items, total) dibekukan saat terbit.
 *
 * @property int $id
 * @property int $student_id
 * @property int $year
 * @property int $sequence
 * @property string $number
 * @property Carbon $issued_on
 * @property Carbon $pay_by
 * @property int $total_outstanding
 * @property array<int, array{number: string, title: string, due_date: string, remaining: int}> $items
 * @property int|null $issued_by
 */
class ArrearsLetter extends Model
{
    protected $fillable = [
        'student_id', 'year', 'sequence', 'number', 'issued_on', 'pay_by',
        'total_outstanding', 'items', 'issued_by',
    ];

    protected function casts(): array
    {
        return [
            'year' => 'integer',
            'sequence' => 'integer',
            'issued_on' => 'date',
            'pay_by' => 'date',
            'total_outstanding' => 'integer',
            'items' => 'array',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function issuer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'issued_by');
    }
}
