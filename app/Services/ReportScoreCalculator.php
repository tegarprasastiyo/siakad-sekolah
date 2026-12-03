<?php

namespace App\Services;

use App\Models\Grade;
use App\Models\GradeWeight;
use Illuminate\Support\Collection;

/**
 * AK-01: nilai akhir mapel = rata-rata tiap jenis nilai × bobotnya.
 * Komponen tanpa nilai tidak dihitung dan bobot sisanya dinormalkan,
 * sehingga nilai akhir tetap masuk akal di tengah semester.
 */
final class ReportScoreCalculator
{
    /**
     * @param  Collection<int, Grade>  $grades  nilai satu siswa untuk satu mapel
     * @param  array<string, int>  $weights
     */
    public static function finalScore(Collection $grades, array $weights): ?float
    {
        if ($grades->isEmpty()) {
            return null;
        }

        $averages = $grades->groupBy('type')->map(fn (Collection $rows) => (float) $rows->avg(fn (Grade $grade) => (float) $grade->score));

        $total = 0.0;
        $weightSum = 0;

        foreach ($weights as $type => $weight) {
            if ($weight <= 0 || ! $averages->has($type)) {
                continue;
            }

            $total += $averages[$type] * $weight;
            $weightSum += $weight;
        }

        if ($weightSum === 0) {
            return round((float) $grades->avg(fn (Grade $grade) => (float) $grade->score), 2);
        }

        return round($total / $weightSum, 2);
    }

    public static function predicate(float $score, int $kkm): string
    {
        return match (true) {
            $score >= 90 => 'A',
            $score >= 80 => 'B',
            $score >= $kkm => 'C',
            default => 'D',
        };
    }

    public static function description(string $subject, string $predicate): string
    {
        $level = match ($predicate) {
            'A' => 'sangat baik',
            'B' => 'baik',
            'C' => 'cukup',
            default => 'perlu bimbingan',
        };

        return "Menunjukkan penguasaan {$level} pada kompetensi {$subject}.";
    }

    /**
     * Bobot & KKM per mapel; mapel yang belum diatur memakai bawaan.
     *
     * @param  array<int, int>  $subjectIds
     * @return array<int, array{weights: array<string, int>, kkm: int, configured: bool}>
     */
    public static function settings(int $academicYearId, array $subjectIds): array
    {
        $rows = GradeWeight::where('academic_year_id', $academicYearId)
            ->whereIn('subject_id', $subjectIds)
            ->get()
            ->keyBy('subject_id');

        $settings = [];
        foreach ($subjectIds as $subjectId) {
            $row = $rows->get($subjectId);
            $settings[$subjectId] = [
                'weights' => $row?->weights() ?? GradeWeight::DEFAULT_WEIGHTS,
                'kkm' => $row?->kkm ?? GradeWeight::DEFAULT_KKM,
                'configured' => $row !== null,
            ];
        }

        return $settings;
    }

    /**
     * Nilai akhir per siswa per mapel pada satu tahun ajaran.
     *
     * @param  array<int, int>  $studentIds
     * @return array{scores: array<int, array<int, float>>, settings: array<int, array{weights: array<string, int>, kkm: int, configured: bool}>}
     */
    public static function forStudents(array $studentIds, int $academicYearId): array
    {
        $grades = Grade::whereIn('student_id', $studentIds)
            ->where('academic_year_id', $academicYearId)
            ->get(['id', 'student_id', 'subject_id', 'type', 'score']);

        $settings = self::settings($academicYearId, $grades->pluck('subject_id')->unique()->map(fn ($id) => (int) $id)->values()->all());

        $scores = [];
        foreach ($grades->groupBy('student_id') as $studentId => $studentGrades) {
            foreach ($studentGrades->groupBy('subject_id') as $subjectId => $subjectGrades) {
                $score = self::finalScore($subjectGrades, $settings[(int) $subjectId]['weights']);
                if ($score !== null) {
                    $scores[(int) $studentId][(int) $subjectId] = $score;
                }
            }
        }

        return ['scores' => $scores, 'settings' => $settings];
    }
}
