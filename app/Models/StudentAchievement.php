<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudentAchievement extends Model
{
    public const FIELDS = ['akademik' => 'Akademik', 'non_akademik' => 'Non-Akademik'];

    public const LEVELS = [
        'sekolah' => 'Sekolah',
        'kecamatan' => 'Kecamatan',
        'kabupaten' => 'Kabupaten/Kota',
        'provinsi' => 'Provinsi',
        'nasional' => 'Nasional',
        'internasional' => 'Internasional',
    ];

    protected $fillable = [
        'student_id', 'academic_year_id', 'extracurricular_id', 'title', 'field', 'level',
        'rank', 'organizer', 'achieved_on', 'notes', 'created_by',
    ];

    protected function casts(): array
    {
        return ['achieved_on' => 'date'];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function extracurricular(): BelongsTo
    {
        return $this->belongsTo(Extracurricular::class);
    }

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }
}
