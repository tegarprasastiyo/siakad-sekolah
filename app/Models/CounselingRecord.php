<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Catatan konseling bersifat rahasia (BK-05): hanya bk & kepala_sekolah.
 * Uraian dan tindak lanjut terenkripsi saat disimpan.
 *
 * @property int $id
 * @property int $student_id
 * @property int $academic_year_id
 * @property int|null $counselor_id
 * @property Carbon $session_date
 * @property string $category
 * @property string $status
 * @property string $summary
 * @property string|null $follow_up
 */
class CounselingRecord extends Model
{
    public const CATEGORIES = ['pribadi', 'sosial', 'belajar', 'karier'];

    public const STATUSES = ['terbuka', 'dipantau', 'selesai'];

    protected $fillable = [
        'student_id', 'academic_year_id', 'counselor_id', 'session_date',
        'category', 'status', 'summary', 'follow_up',
    ];

    protected $hidden = ['summary', 'follow_up'];

    protected function casts(): array
    {
        return [
            'session_date' => 'date',
            'summary' => 'encrypted',
            'follow_up' => 'encrypted',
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

    public function counselor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'counselor_id');
    }
}
