<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $teacher_id
 * @property int $class_id
 * @property int $subject_id
 * @property int $academic_year_id
 * @property string $title
 * @property string|null $instructions
 * @property Carbon $opens_at
 * @property Carbon $closes_at
 * @property int $duration_minutes
 * @property bool $show_score
 * @property Carbon|null $published_at
 * @property string|null $grade_type
 * @property Carbon|null $grades_pushed_at
 */
class Quiz extends Model
{
    protected $fillable = [
        'class_id', 'subject_id', 'title', 'instructions', 'opens_at', 'closes_at', 'duration_minutes', 'show_score',
    ];

    protected function casts(): array
    {
        return [
            'opens_at' => 'datetime',
            'closes_at' => 'datetime',
            'published_at' => 'datetime',
            'grades_pushed_at' => 'datetime',
            'show_score' => 'boolean',
            'duration_minutes' => 'integer',
        ];
    }

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(Teacher::class);
    }

    public function schoolClass(): BelongsTo
    {
        return $this->belongsTo(SchoolClass::class, 'class_id');
    }

    public function subject(): BelongsTo
    {
        return $this->belongsTo(Subject::class);
    }

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    public function questions(): HasMany
    {
        return $this->hasMany(QuizQuestion::class)->orderBy('position')->orderBy('id');
    }

    public function attempts(): HasMany
    {
        return $this->hasMany(QuizAttempt::class);
    }

    public function isPublished(): bool
    {
        return $this->published_at !== null;
    }

    public function isOpen(?Carbon $at = null): bool
    {
        $at ??= now();

        return $this->isPublished() && $at->gte($this->opens_at) && $at->lt($this->closes_at);
    }

    /** Soal terkunci setelah ada siswa yang mulai mengerjakan. */
    public function isLocked(): bool
    {
        return $this->attempts()->exists();
    }

    public function maxPoints(): int
    {
        return (int) $this->questions()->sum('points');
    }
}
