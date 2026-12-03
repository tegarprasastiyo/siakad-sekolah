<?php

namespace App\Services;

use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\ReportCard;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\Subject;
use Illuminate\Support\Facades\DB;

/**
 * Menyusun draf rapor satu kelas dari nilai berbobot (AK-01). Rapor final tidak disentuh.
 * Deskripsi yang sudah diedit wali kelas dipertahankan selama predikatnya tidak berubah.
 */
final class ReportCardBuilder
{
    /** @return array{built: int, skipped: int} */
    public static function buildForClass(SchoolClass $class, AcademicYear $year): array
    {
        $students = Student::active()->where('class_id', $class->id)->get(['id']);
        $studentIds = $students->pluck('id')->map(fn ($id) => (int) $id)->all();

        $result = ReportScoreCalculator::forStudents($studentIds, $year->id);
        $subjects = Subject::whereIn('id', array_keys($result['settings']))->pluck('name', 'id');
        $attendance = self::attendance($studentIds, $year);

        $built = 0;
        $skipped = 0;

        DB::transaction(function () use ($students, $class, $year, $result, $subjects, $attendance, &$built, &$skipped) {
            foreach ($students as $student) {
                $card = ReportCard::firstOrCreate(
                    ['student_id' => $student->id, 'academic_year_id' => $year->id],
                    ['class_id' => $class->id, 'status' => 'draft'],
                );

                if ($card->isFinal()) {
                    $skipped++;

                    continue;
                }

                $counts = $attendance[$student->id] ?? [];
                $card->update([
                    'class_id' => $class->id,
                    'sakit' => (int) ($counts['sakit'] ?? 0),
                    'izin' => (int) ($counts['izin'] ?? 0),
                    'alpha' => (int) ($counts['alpha'] ?? 0),
                ]);

                $existing = $card->items()->get()->keyBy('subject_id');
                $scores = $result['scores'][$student->id] ?? [];

                foreach ($scores as $subjectId => $score) {
                    $kkm = $result['settings'][$subjectId]['kkm'];
                    $predicate = ReportScoreCalculator::predicate($score, $kkm);
                    $previous = $existing->get($subjectId);

                    $card->items()->updateOrCreate(['subject_id' => $subjectId], [
                        'final_score' => $score,
                        'kkm' => $kkm,
                        'predicate' => $predicate,
                        'description' => $previous !== null && $previous->predicate === $predicate
                            ? $previous->description
                            : ReportScoreCalculator::description($subjects[$subjectId] ?? 'mapel ini', $predicate),
                    ]);
                }

                $card->items()->whereNotIn('subject_id', array_keys($scores))->delete();
                $built++;
            }
        });

        return ['built' => $built, 'skipped' => $skipped];
    }

    /**
     * Rekap sakit/izin/alpa selama rentang tahun ajaran (bila diisi).
     *
     * @param  array<int, int>  $studentIds
     * @return array<int, array<string, int>>
     */
    private static function attendance(array $studentIds, AcademicYear $year): array
    {
        $rows = Attendance::whereIn('student_id', $studentIds)
            ->whereIn('status', ['sakit', 'izin', 'alpha'])
            ->when($year->start_date, fn ($query) => $query->where('date', '>=', $year->start_date))
            ->when($year->end_date, fn ($query) => $query->where('date', '<=', $year->end_date))
            ->selectRaw('student_id, status, COUNT(*) as total')
            ->groupBy('student_id', 'status')
            ->get();

        $counts = [];
        foreach ($rows as $row) {
            $counts[(int) $row->student_id][$row->status] = (int) $row->total;
        }

        return $counts;
    }
}
