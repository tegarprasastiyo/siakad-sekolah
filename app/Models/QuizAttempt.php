<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $quiz_id
 * @property int $student_id
 * @property Carbon $started_at
 * @property Carbon $deadline_at
 * @property Carbon|null $submitted_at
 * @property int|null $earned_points
 * @property int|null $max_points
 * @property string|null $score
 * @property bool $needs_review
 */
class QuizAttempt extends Model
{
    /** Toleransi jaringan saat mengumpulkan tepat di batas waktu. */
    public const GRACE_SECONDS = 30;

    protected $guarded = ['*'];

    protected function casts(): array
    {
        return [
            'started_at' => 'datetime',
            'deadline_at' => 'datetime',
            'submitted_at' => 'datetime',
            'needs_review' => 'boolean',
            'score' => 'decimal:2',
        ];
    }

    public function quiz(): BelongsTo
    {
        return $this->belongsTo(Quiz::class);
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function answers(): HasMany
    {
        return $this->hasMany(QuizAnswer::class);
    }

    public function isSubmitted(): bool
    {
        return $this->submitted_at !== null;
    }

    public function acceptsAnswers(?Carbon $at = null): bool
    {
        $at ??= now();

        return ! $this->isSubmitted() && $at->lte($this->deadline_at->copy()->addSeconds(self::GRACE_SECONDS));
    }
}
