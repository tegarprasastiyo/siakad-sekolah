<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $title
 * @property string|null $description
 * @property string $category
 * @property Carbon $start_date
 * @property Carbon $end_date
 * @property string $audience_type
 * @property int|null $role_id
 * @property int|null $class_id
 */
class CalendarEvent extends Model
{
    public const CATEGORIES = ['libur', 'ujian', 'rapat', 'kegiatan', 'lainnya'];

    protected $fillable = [
        'title', 'description', 'category', 'start_date', 'end_date',
        'audience_type', 'role_id', 'class_id', 'created_by',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'end_date' => 'date',
        ];
    }

    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }

    public function schoolClass(): BelongsTo
    {
        return $this->belongsTo(SchoolClass::class, 'class_id');
    }

    /** @param  Builder<CalendarEvent>  $query */
    public function scopeOverlapping(Builder $query, string $from, string $to): void
    {
        // whereDate: cocok untuk kolom DATE di MySQL maupun teks tanggal-jam di SQLite.
        $query->whereDate('start_date', '<=', $to)->whereDate('end_date', '>=', $from);
    }

    /** KAL-03: tanggal ini libur bagi seluruh sekolah atau bagi kelas tersebut. */
    public static function isHolidayFor(int $classId, string $date): bool
    {
        return self::query()
            ->where('category', 'libur')
            ->overlapping($date, $date)
            ->where(fn (Builder $query) => $query
                ->where('audience_type', 'all')
                ->orWhere(fn (Builder $inner) => $inner->where('audience_type', 'class')->where('class_id', $classId)))
            ->exists();
    }

    /**
     * Tanggal libur seluruh sekolah dalam rentang (untuk hari kerja GTK).
     *
     * @return array<int, string>
     */
    public static function schoolHolidays(string $from, string $to): array
    {
        $dates = [];

        self::query()
            ->where('category', 'libur')
            ->where('audience_type', 'all')
            ->overlapping($from, $to)
            ->get(['start_date', 'end_date'])
            ->each(function (CalendarEvent $event) use (&$dates, $from, $to) {
                $day = max($event->start_date->toDateString(), $from);
                $last = min($event->end_date->toDateString(), $to);

                while ($day <= $last) {
                    $dates[$day] = true;
                    $day = date('Y-m-d', strtotime($day.' +1 day'));
                }
            });

        return array_keys($dates);
    }
}
