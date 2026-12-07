<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ExtracurricularMember extends Model
{
    /** Predikat rapor ekstrakurikuler. */
    public const PREDICATES = [
        'SB' => 'Sangat Baik',
        'B' => 'Baik',
        'C' => 'Cukup',
        'K' => 'Kurang',
    ];

    protected $fillable = ['extracurricular_id', 'student_id', 'academic_year_id', 'position', 'predicate', 'description'];

    public function extracurricular(): BelongsTo
    {
        return $this->belongsTo(Extracurricular::class);
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }
}
