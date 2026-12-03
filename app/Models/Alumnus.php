<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Alumnus extends Model
{
    protected $table = 'alumni';

    public const ACTIVITIES = [
        'belum_terdata' => 'Belum terdata',
        'bekerja' => 'Bekerja',
        'kuliah' => 'Kuliah',
        'wirausaha' => 'Wirausaha',
        'mencari_kerja' => 'Mencari kerja',
        'lainnya' => 'Lainnya',
    ];

    /** Kegiatan yang dihitung sebagai "terserap" (BKK: bekerja, melanjutkan, wirausaha). */
    public const ABSORBED = ['bekerja', 'kuliah', 'wirausaha'];

    protected $fillable = [
        'name', 'nis', 'major_id', 'graduation_year', 'phone', 'activity', 'institution',
        'position', 'industry_partner_id', 'is_linear', 'traced_at', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'graduation_year' => 'integer',
            'is_linear' => 'boolean',
            'traced_at' => 'date:Y-m-d',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function major(): BelongsTo
    {
        return $this->belongsTo(Major::class);
    }

    public function partner(): BelongsTo
    {
        return $this->belongsTo(IndustryPartner::class, 'industry_partner_id');
    }

    /**
     * Catat siswa yang baru diluluskan sebagai alumni (idempoten per siswa).
     *
     * @param  iterable<Student>  $students
     */
    public static function recordGraduates(iterable $students, int $year, ?int $majorId = null): int
    {
        $rows = [];
        $now = now();
        foreach ($students as $student) {
            $rows[] = [
                'student_id' => $student->id,
                'name' => $student->name,
                'nis' => $student->nis,
                'major_id' => $majorId ?? $student->schoolClass?->major_id,
                'graduation_year' => $year,
                'phone' => $student->phone,
                'activity' => 'belum_terdata',
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        return $rows === [] ? 0 : static::query()->insertOrIgnore($rows);
    }
}
