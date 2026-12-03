<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\GradeWeight;
use App\Models\Subject;
use App\Services\ActivityLogger;
use App\Support\TeacherScope;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * AK-01: bobot komponen nilai (total 100%) dan KKM per mapel per semester.
 * Guru menetapkan satu kali untuk mapel yang diajarnya; perubahan setelahnya oleh Waka Kurikulum.
 */
class GradeWeightController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $year = AcademicYear::active()->orderByDesc('start_date')->first();
        $subjectIds = $this->subjectIds($request);

        $weights = $year
            ? GradeWeight::where('academic_year_id', $year->id)->get()->keyBy('subject_id')
            : collect();

        $subjects = Subject::query()
            ->when($subjectIds !== null, fn ($query) => $query->whereIn('id', $subjectIds))
            ->orderBy('name')
            ->get(['id', 'code', 'name'])
            ->map(function (Subject $subject) use ($weights) {
                $row = $weights->get($subject->id);

                return [
                    'id' => $subject->id,
                    'code' => $subject->code,
                    'name' => $subject->name,
                    'configured' => $row !== null,
                    'weights' => $row?->weights() ?? GradeWeight::DEFAULT_WEIGHTS,
                    'kkm' => $row?->kkm ?? GradeWeight::DEFAULT_KKM,
                ];
            });

        return Inertia::render('academic/grade-weights', [
            'subjects' => $subjects,
            'activeYear' => $year?->name,
            'canOverride' => $user->hasRole('waka'),
        ]);
    }

    public function update(Request $request, Subject $subject): RedirectResponse
    {
        $user = $request->user();
        $subjectIds = $this->subjectIds($request);
        abort_unless($subjectIds === null || in_array($subject->id, $subjectIds, true), 403);

        $year = AcademicYear::active()->orderByDesc('start_date')->first();
        if ($year === null) {
            return redirect()->back()->with('error', 'Belum ada tahun ajaran aktif.');
        }

        $rules = collect(GradeWeight::COMPONENTS)->mapWithKeys(fn (string $component) => [$component => ['required', 'integer', 'min:0', 'max:100']])->all();
        $data = $request->validate([...$rules, 'kkm' => ['required', 'integer', 'min:0', 'max:100']]);

        $total = collect(GradeWeight::COMPONENTS)->sum(fn (string $component) => (int) $data[$component]);
        if ($total !== 100) {
            return redirect()->back()->withErrors(['harian' => "Jumlah bobot harus 100%, saat ini {$total}%."]);
        }

        $existing = GradeWeight::where('subject_id', $subject->id)->where('academic_year_id', $year->id)->first();
        if ($existing !== null && ! $user->hasRole('waka')) {
            return redirect()->back()->with('error', 'Bobot mapel ini sudah ditetapkan semester ini. Perubahan hanya oleh Waka Kurikulum.');
        }

        $weight = GradeWeight::updateOrCreate(
            ['subject_id' => $subject->id, 'academic_year_id' => $year->id],
            [...$data, 'updated_by' => $user->id, 'created_by' => $existing?->created_by ?? $user->id],
        );

        ActivityLogger::log($existing ? 'update' : 'create', "Menetapkan bobot nilai {$subject->name}: ".json_encode($weight->weights())." KKM {$weight->kkm}", $weight, 'grade_weights');

        return redirect()->back()->with('success', "Bobot nilai {$subject->name} tersimpan.");
    }

    /** @return array<int, int>|null null = semua mapel */
    private function subjectIds(Request $request): ?array
    {
        $user = $request->user();

        if (! $user->hasRole('guru') || $user->hasRole('waka') || $user->hasRole('kepala_sekolah')) {
            return null;
        }

        $teacher = $user->teacher;

        return $teacher ? TeacherScope::subjectIds($teacher) : [];
    }
}
