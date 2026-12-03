<?php

namespace App\Support;

use App\Models\Schedule;
use App\Models\StudyGroup;
use App\Models\Teacher;

final class TeacherScope
{
    /** @return array<int, int> */
    public static function classIds(Teacher $teacher): array
    {
        return $teacher->schedules()->pluck('class_id')
            ->merge($teacher->homeroomClasses()->pluck('classes.id'))
            ->filter()
            ->unique()
            ->values()
            ->all();
    }

    /** @return array<int, int> */
    public static function subjectIds(Teacher $teacher, ?int $classId = null): array
    {
        $classIds = array_map('intval', self::classIds($teacher));

        return collect(self::teachingPairs($teacher))
            ->filter(fn (array $pair) => in_array($pair['class_id'], $classIds, true))
            ->when($classId !== null, fn ($pairs) => $pairs->where('class_id', $classId))
            ->pluck('subject_id')
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();
    }

    public static function hasClass(Teacher $teacher, int $classId): bool
    {
        return in_array($classId, array_map('intval', self::classIds($teacher)), true);
    }

    public static function teachesSubject(Teacher $teacher, int $classId, int $subjectId): bool
    {
        return collect(self::teachingPairs($teacher))
            ->contains(fn (array $pair) => $pair['class_id'] === $classId && $pair['subject_id'] === $subjectId);
    }

    /** @return array<int, array{class_id: int, subject_id: int}> */
    public static function teachingPairs(Teacher $teacher): array
    {
        $pairs = Schedule::query()
            ->where('teacher_id', $teacher->id)
            ->whereNotNull('class_id')
            ->whereNotNull('subject_id')
            ->get(['class_id', 'subject_id'])
            ->map(fn (Schedule $schedule) => [
                'class_id' => (int) $schedule->class_id,
                'subject_id' => (int) $schedule->subject_id,
            ]);

        $groups = self::assignedStudyGroups($teacher)
            ->with([
                'students:id,class_id',
                'teachingAssignments' => fn ($query) => $query
                    ->where('teacher_id', $teacher->id)
                    ->whereNotNull('subject_id'),
            ])
            ->get();

        foreach ($groups as $group) {
            $subjectIds = $group->teachingAssignments->pluck('subject_id');
            if ((int) $group->teacher_id === (int) $teacher->id && $group->subject_id !== null) {
                $subjectIds->push($group->subject_id);
            }

            foreach ($group->students as $student) {
                if ($student->class_id === null) {
                    continue;
                }

                foreach ($subjectIds as $subjectId) {
                    $pairs->push([
                        'class_id' => (int) $student->class_id,
                        'subject_id' => (int) $subjectId,
                    ]);
                }
            }
        }

        return $pairs
            ->unique(fn (array $pair) => "{$pair['class_id']}:{$pair['subject_id']}")
            ->values()
            ->all();
    }

    public static function constrainToTeachingPairs($query, Teacher $teacher)
    {
        $classIds = array_map('intval', self::classIds($teacher));
        $pairs = array_values(array_filter(
            self::teachingPairs($teacher),
            fn (array $pair) => in_array($pair['class_id'], $classIds, true),
        ));

        if ($pairs === []) {
            return $query->whereRaw('1 = 0');
        }

        return $query->where(function ($records) use ($pairs) {
            foreach ($pairs as $pair) {
                $records->orWhere(fn ($record) => $record
                    ->where('class_id', $pair['class_id'])
                    ->where('subject_id', $pair['subject_id']));
            }
        });
    }

    public static function assertClass(Teacher $teacher, int $classId): void
    {
        abort_unless(self::hasClass($teacher, $classId), 403);
    }

    public static function assertTeaching(Teacher $teacher, int $classId, ?int $subjectId = null): void
    {
        self::assertClass($teacher, $classId);

        if ($subjectId !== null) {
            abort_unless(self::teachesSubject($teacher, $classId, $subjectId), 403);
        }
    }

    private static function assignedStudyGroups(Teacher $teacher)
    {
        return StudyGroup::query()->where(fn ($query) => $query
            ->where('teacher_id', $teacher->id)
            ->orWhereHas('teachingAssignments', fn ($assignments) => $assignments->where('teacher_id', $teacher->id)));
    }
}
