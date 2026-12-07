<?php

namespace App\Support;

use App\Models\AcademicYear;
use App\Models\PmbApplication;
use App\Models\SchoolLetter;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

final class TataUsahaScope
{
    /** @return Builder<PmbApplication> */
    public static function pmbApplications(Builder $query, User $user): Builder
    {
        if (! $user->hasRole('tata_usaha')) {
            return $query;
        }

        $activeYearId = AcademicYear::active()->orderByDesc('start_date')->value('id');
        if ($activeYearId === null) {
            return $query->whereRaw('1 = 0');
        }

        return $query
            ->where('academic_year_id', $activeYearId)
            ->where('assigned_to', $user->id)
            ->where(fn (Builder $applications) => $applications
                ->whereNull('reviewed_by')
                ->orWhere('reviewed_by', $user->id));
    }

    public static function assertPmbApplication(User $user, PmbApplication $application): void
    {
        abort_unless(
            self::pmbApplications(PmbApplication::query(), $user)->whereKey($application->id)->exists(),
            404,
        );
    }

    /** @return Builder<SchoolLetter> */
    public static function letters(Builder $query, User $user): Builder
    {
        // Guru BK (surat panggilan orang tua, BK-04) hanya melihat surat buatannya sendiri.
        // Tata usaha mengelola pusat surat sekolah, jadi melihat semua surat.
        $ownLettersOnly = $user->hasRole('bk')
            && ! $user->hasRole('tata_usaha')
            && ! $user->hasRole('operator')
            && ! $user->hasRole('kepala_sekolah');

        return $ownLettersOnly
            ? $query->where('created_by', $user->id)
            : $query;
    }

    public static function assertLetter(User $user, SchoolLetter $letter): void
    {
        abort_unless(
            self::letters(SchoolLetter::query(), $user)->whereKey($letter->id)->exists(),
            404,
        );
    }
}
