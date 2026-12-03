<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TeachingAssignment extends Model
{
    protected $fillable = [
        'study_group_id', 'subject_id', 'teacher_id', 'subject_code',
        'nuptk', 'ptk_induk', 'kepegawaian', 'jjm', 'student_count',
        'sk_date', 'sk_number', 'curriculum_status',
    ];

    protected function casts(): array
    {
        return [
            'sk_date' => 'date',
            'jjm' => 'integer',
            'student_count' => 'integer',
        ];
    }

    public function studyGroup(): BelongsTo
    {
        return $this->belongsTo(StudyGroup::class);
    }

    public function subject(): BelongsTo
    {
        return $this->belongsTo(Subject::class);
    }

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(Teacher::class);
    }
}
