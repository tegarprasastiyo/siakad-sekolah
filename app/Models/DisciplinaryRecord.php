<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $student_id
 * @property int $academic_year_id
 * @property int $violation_type_id
 * @property int $points
 * @property Carbon $occurred_on
 * @property string|null $description
 * @property string|null $action_taken
 * @property int|null $created_by
 */
class DisciplinaryRecord extends Model
{
    protected $fillable = [
        'student_id', 'academic_year_id', 'violation_type_id', 'points',
        'occurred_on', 'description', 'action_taken', 'created_by',
    ];

    protected function casts(): array
    {
        return [
            'occurred_on' => 'date',
            'points' => 'integer',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    public function violationType(): BelongsTo
    {
        return $this->belongsTo(ViolationType::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
