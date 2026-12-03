<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * WK-02: catatan wali kelas tentang siswa (prestasi, perilaku, komunikasi dengan orang tua).
 *
 * @property int $id
 * @property int $student_id
 * @property int $academic_year_id
 * @property int|null $author_id
 * @property string $category
 * @property Carbon $noted_on
 * @property string $note
 */
class StudentNote extends Model
{
    public const CATEGORIES = ['prestasi', 'perilaku', 'komunikasi'];

    protected $fillable = ['student_id', 'academic_year_id', 'author_id', 'category', 'noted_on', 'note'];

    protected function casts(): array
    {
        return ['noted_on' => 'date'];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }
}
