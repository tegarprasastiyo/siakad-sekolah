<?php

namespace App\Support;

use App\Models\AcademicYear;
use App\Models\Extracurricular;
use App\Models\Student;
use App\Models\User;

/**
 * Bantuan bersama modul kesiswaan (ekskul/OSIS, prestasi, beasiswa, rekap).
 */
final class StudentAffairs
{
    public static function activeYear(): ?AcademicYear
    {
        return AcademicYear::active()->orderByDesc('start_date')->first();
    }

    /** Tahun ajaran dari query ?tahun=, jatuh ke tahun aktif. */
    public static function selectedYear(mixed $yearId): ?AcademicYear
    {
        $id = (int) $yearId;

        return ($id > 0 ? AcademicYear::find($id) : null) ?? self::activeYear();
    }

    /** @return array<int, array{value: int, label: string}> */
    public static function yearOptions(): array
    {
        return AcademicYear::query()->orderByDesc('start_date')->get(['id', 'name', 'semester'])
            ->map(fn (AcademicYear $year) => ['value' => $year->id, 'label' => trim("{$year->name} {$year->semester}")])
            ->all();
    }

    /**
     * Pengelola kesiswaan (waka kesiswaan, operator) melihat semua ekskul;
     * guru hanya ekskul yang ia bina.
     */
    public static function canManage(User $user): bool
    {
        return $user->hasPermissionTo('student_affairs.manage');
    }

    public static function canAssess(User $user, Extracurricular $extracurricular): bool
    {
        if (self::canManage($user)) {
            return true;
        }

        $teacherId = $user->teacher?->id;

        return $user->hasPermissionTo('extracurriculars.assess')
            && $teacherId !== null
            && $extracurricular->coach_teacher_id === $teacherId;
    }

    public static function canView(User $user, Extracurricular $extracurricular): bool
    {
        if ($user->hasPermissionTo('student_affairs.view') || self::canManage($user)) {
            return true;
        }

        return self::canAssess($user, $extracurricular);
    }

    /** @return array<int, array{value: int, label: string}> */
    public static function studentOptions(): array
    {
        return Student::active()
            ->with('schoolClass:id,name')
            ->orderBy('name')
            ->get(['id', 'name', 'nis', 'class_id'])
            ->map(fn (Student $student) => [
                'value' => $student->id,
                'label' => trim("{$student->name} — ".($student->schoolClass?->name ?? 'tanpa kelas')." ({$student->nis})"),
            ])
            ->all();
    }

    /** @param  array<string, string>  $labels  @return array<int, array{value: string, label: string}> */
    public static function options(array $labels): array
    {
        return collect($labels)->map(fn ($label, $value) => ['value' => $value, 'label' => $label])->values()->all();
    }

    /** Mencegah CSV/formula injection saat berkas dibuka di spreadsheet. */
    public static function cell(?string $value): string
    {
        $value = (string) $value;

        return preg_match('/^[=+\-@\t\r]/', $value) === 1 ? "'".$value : $value;
    }
}
