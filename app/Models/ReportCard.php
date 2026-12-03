<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $student_id
 * @property int $academic_year_id
 * @property int|null $class_id
 * @property string $status
 * @property string|null $homeroom_note
 * @property int $sakit
 * @property int $izin
 * @property int $alpha
 * @property int|null $finalized_by
 * @property Carbon|null $finalized_at
 */
class ReportCard extends Model
{
    protected $fillable = [
        'student_id', 'academic_year_id', 'class_id', 'status', 'homeroom_note',
        'sakit', 'izin', 'alpha', 'finalized_by', 'finalized_at',
    ];

    protected function casts(): array
    {
        return [
            'sakit' => 'integer',
            'izin' => 'integer',
            'alpha' => 'integer',
            'finalized_at' => 'datetime',
        ];
    }

    public function isFinal(): bool
    {
        return $this->status === 'final';
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    public function schoolClass(): BelongsTo
    {
        return $this->belongsTo(SchoolClass::class, 'class_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(ReportCardItem::class);
    }

    public function finalizer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'finalized_by');
    }
}
