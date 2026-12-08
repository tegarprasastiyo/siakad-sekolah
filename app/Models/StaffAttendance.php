<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property Carbon $date
 * @property string|null $check_in_at
 * @property string|null $check_out_at
 * @property string $status
 * @property string|null $note
 * @property string $source
 */
class StaffAttendance extends Model
{
    public const STATUSES = ['hadir', 'izin', 'sakit', 'dinas', 'alpha'];

    /** Masuk setelah jam ini dihitung terlambat. */
    public const LATE_AFTER = '07:15:00';

    /** Hari kerja (ISO: 1 = Senin). Sabtu dan Minggu tidak dihitung. */
    public const WORKING_DAYS = [1, 2, 3, 4, 5];

    public const GTK_ROLES = [
        'kepala_sekolah', 'operator', 'guru', 'wali_kelas', 'bk', 'bendahara',
        'tata_usaha', 'kepegawaian', 'bkk', 'waka', 'pustakawan',
        'penjamin_mutu', 'waka_sarpras', 'koor_ekskul',
    ];

    protected $fillable = ['user_id', 'date', 'status', 'note', 'source'];

    protected function casts(): array
    {
        return [
            'date' => 'date',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function recorder(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }

    public function isLate(): bool
    {
        return $this->status === 'hadir' && $this->check_in_at !== null && $this->check_in_at > self::LATE_AFTER;
    }
}
