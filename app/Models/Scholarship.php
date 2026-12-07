<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Scholarship extends Model
{
    public const PROGRAMS = [
        'pip' => 'PIP / KIP',
        'pemda' => 'Beasiswa Pemda',
        'yayasan' => 'Beasiswa Yayasan',
        'swasta' => 'Beasiswa Swasta/CSR',
        'lainnya' => 'Lainnya',
    ];

    public const STATUSES = [
        'diusulkan' => 'Diusulkan',
        'ditetapkan' => 'Ditetapkan',
        'dicairkan' => 'Dicairkan',
        'ditolak' => 'Ditolak',
    ];

    protected $fillable = [
        'student_id', 'academic_year_id', 'program', 'provider', 'amount', 'status',
        'decided_on', 'notes', 'created_by',
    ];

    protected function casts(): array
    {
        return ['amount' => 'decimal:2', 'decided_on' => 'date'];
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
