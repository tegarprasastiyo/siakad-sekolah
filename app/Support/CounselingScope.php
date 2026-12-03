<?php

namespace App\Support;

use App\Enums\StudyGroupType;
use App\Models\Student;
use App\Models\Teacher;
use Illuminate\Database\Eloquent\Builder;

final class CounselingScope
{
    /** @return Builder<Student> */
    public static function students(Teacher $teacher): Builder
    {
        return Student::query()
            ->active()
            ->whereHas('studyGroups', fn (Builder $groups) => $groups
                ->active()
                ->whereHas('academicYear', fn (Builder $years) => $years->active())
                ->where('type', StudyGroupType::Wali->value)
                ->whereRaw('LOWER(TRIM(dapodik_jenis_rombel)) = ?', ['bimbingan konseling'])
                ->where('teacher_id', $teacher->id));
    }

    /** @return array<int, int> */
    public static function studentIds(Teacher $teacher): array
    {
        return self::students($teacher)
            ->pluck('students.id')
            ->map(fn ($id) => (int) $id)
            ->all();
    }

    /** @return array<int, int> */
    public static function classIds(Teacher $teacher): array
    {
        return self::students($teacher)
            ->whereNotNull('class_id')
            ->distinct()
            ->pluck('class_id')
            ->map(fn ($id) => (int) $id)
            ->all();
    }
}
