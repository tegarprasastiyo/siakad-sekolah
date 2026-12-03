<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\URL;

class PmbApplication extends Model
{
    public const DOCUMENT_DISK = 'local';

    /**
     * @var array<string, string>
     */
    public const DOCUMENT_COLUMNS = [
        'photo' => 'photo_path',
        'kk' => 'kk_path',
        'akta' => 'akta_path',
        'rapor' => 'rapor_path',
    ];

    protected $fillable = [
        'registration_number', 'major_id', 'academic_year_id', 'name', 'gender',
        'nisn', 'birth_place', 'birth_date', 'phone', 'address', 'previous_school',
        'guardian_name', 'guardian_phone', 'guardian_relation',
        'photo_path', 'kk_path', 'akta_path', 'rapor_path',
        'status', 'review_note', 'reviewed_by', 'reviewed_at', 'assigned_to', 'submitted_at',
    ];

    protected function casts(): array
    {
        return [
            'birth_date' => 'date',
            'reviewed_at' => 'datetime',
            'submitted_at' => 'datetime',
            'converted_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Major, $this>
     */
    public function major(): BelongsTo
    {
        return $this->belongsTo(Major::class);
    }

    /**
     * @return BelongsTo<AcademicYear, $this>
     */
    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    /**
     * @return BelongsTo<Student, $this>
     */
    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public static function generateRegistrationNumber(): string
    {
        $prefix = 'PMB-'.now()->year.'-';

        $last = self::where('registration_number', 'like', $prefix.'%')
            ->orderByDesc('registration_number')
            ->value('registration_number');

        $sequence = $last !== null
            ? ((int) substr($last, strlen($prefix))) + 1
            : 1;

        do {
            $number = $prefix.str_pad((string) $sequence, 4, '0', STR_PAD_LEFT);
            $sequence++;
        } while (self::where('registration_number', $number)->exists());

        return $number;
    }

    public function documentPath(string $type): ?string
    {
        $column = self::DOCUMENT_COLUMNS[$type] ?? null;

        if ($column === null) {
            return null;
        }

        $path = $this->{$column};

        return is_string($path) && $path !== '' ? $path : null;
    }

    /**
     * @return array<int, string>
     */
    public function documentPaths(): array
    {
        return array_values(array_filter([
            $this->photo_path,
            $this->kk_path,
            $this->akta_path,
            $this->rapor_path,
        ]));
    }

    /**
     * Absolute signed URL that proves and verifies this registration.
     */
    public function proofUrl(): string
    {
        return URL::signedRoute('pmb.verify', $this);
    }
}
