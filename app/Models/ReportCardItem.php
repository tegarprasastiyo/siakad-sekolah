<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $report_card_id
 * @property int $subject_id
 * @property string $final_score
 * @property int $kkm
 * @property string $predicate
 * @property string $description
 */
class ReportCardItem extends Model
{
    protected $fillable = ['report_card_id', 'subject_id', 'final_score', 'kkm', 'predicate', 'description'];

    protected function casts(): array
    {
        return [
            'final_score' => 'decimal:2',
            'kkm' => 'integer',
        ];
    }

    public function reportCard(): BelongsTo
    {
        return $this->belongsTo(ReportCard::class);
    }

    public function subject(): BelongsTo
    {
        return $this->belongsTo(Subject::class);
    }
}
