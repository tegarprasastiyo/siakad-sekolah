<?php

namespace App\Models;

use App\Enums\StudyGroupType;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StudyGroup extends Model
{
    protected $fillable = [
        'name', 'type', 'dapodik_jenis_rombel', 'tingkat', 'kurikulum',
        'program_keahlian', 'jumlah_siswa', 'prasarana', 'academic_year_id', 'teacher_id',
        'subject_id', 'description', 'is_active',
    ];

    protected function casts(): array
    {
        return [
            'type' => StudyGroupType::class,
            'is_active' => 'boolean',
            'jumlah_siswa' => 'integer',
        ];
    }

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(Teacher::class);
    }

    public function subject(): BelongsTo
    {
        return $this->belongsTo(Subject::class);
    }

    public function students(): BelongsToMany
    {
        return $this->belongsToMany(Student::class, 'study_group_student')->withTimestamps();
    }

    public function teachingAssignments(): HasMany
    {
        return $this->hasMany(TeachingAssignment::class);
    }

    public function scopeType($query, StudyGroupType $type)
    {
        return $query->where('type', $type->value);
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }
}
