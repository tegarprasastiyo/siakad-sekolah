<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $quiz_id
 * @property int $position
 * @property string $type
 * @property string $prompt
 * @property array<int, string>|null $options
 * @property int|null $correct_option
 * @property array<int, string>|null $accepted_answers
 * @property int $points
 */
class QuizQuestion extends Model
{
    public const TYPES = ['pg' => 'Pilihan ganda', 'isian' => 'Isian singkat'];

    public const MAX_OPTIONS = 5;

    protected $fillable = ['position', 'type', 'prompt', 'options', 'correct_option', 'accepted_answers', 'points'];

    /** Kunci jawaban tidak pernah ikut terserialisasi ke halaman murid. */
    protected $hidden = ['correct_option', 'accepted_answers'];

    protected function casts(): array
    {
        return [
            'options' => 'array',
            'accepted_answers' => 'array',
            'correct_option' => 'integer',
            'points' => 'integer',
            'position' => 'integer',
        ];
    }

    public function quiz(): BelongsTo
    {
        return $this->belongsTo(Quiz::class);
    }

    public static function normalize(string $text): string
    {
        return mb_strtolower(trim((string) preg_replace('/\s+/u', ' ', $text)));
    }
}
