<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\ExtracurricularMember;
use App\Models\ReportCard;
use App\Models\ReportCardItem;
use App\Models\SchoolClass;
use App\Models\SchoolSetting;
use App\Models\Student;
use App\Models\StudentAchievement;
use App\Models\Teacher;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Services\ReportCardBuilder;
use App\Support\GuardianScope;
use App\Support\HomeroomScope;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

/**
 * AK-01/AK-02: penyusunan, finalisasi, buka kunci (Waka Kurikulum), dan cetak rapor.
 */
class ReportCardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $classIds = $this->classIds($user);
        $year = AcademicYear::active()->orderByDesc('start_date')->first();

        $classes = SchoolClass::with('major:id,name')
            ->when($classIds !== null, fn ($query) => $query->whereIn('id', $classIds))
            ->orderBy('name')
            ->get();

        $requested = $request->integer('kelas');
        $class = $requested > 0 ? $classes->firstWhere('id', $requested) : $classes->first();
        abort_if($requested > 0 && $class === null, 403);

        $rows = [];
        if ($class && $year) {
            $cards = ReportCard::withCount('items')
                ->withAvg('items', 'final_score')
                ->where('academic_year_id', $year->id)
                ->where('class_id', $class->id)
                ->get()
                ->keyBy('student_id');

            $students = Student::active()->where('class_id', $class->id)->orderBy('name')->get(['id', 'name', 'nis']);
            $extra = $cards->keys()->diff($students->pluck('id'));
            $students = $students->concat(Student::whereIn('id', $extra)->orderBy('name')->get(['id', 'name', 'nis']));

            $rows = $students->map(function (Student $student) use ($cards) {
                $card = $cards->get($student->id);

                return [
                    'student_id' => $student->id,
                    'name' => $student->name,
                    'nis' => $student->nis,
                    'card_id' => $card?->id,
                    'status' => $card?->status,
                    'subjects' => (int) ($card?->items_count ?? 0),
                    'average' => $card?->items_avg_final_score !== null ? round((float) $card->items_avg_final_score, 1) : null,
                    'alpha' => $card?->alpha,
                ];
            })->values()->all();
        }

        return Inertia::render('report-cards/index', [
            'classes' => $classes->map(fn (SchoolClass $item) => ['value' => $item->id, 'label' => trim($item->name.' — '.($item->major?->name ?? ''))])->values(),
            'currentClass' => $class ? ['id' => $class->id, 'name' => $class->name] : null,
            'activeYear' => $year ? ['name' => $year->name, 'semester' => $year->semester] : null,
            'rows' => $rows,
            'canCompose' => $class !== null && $this->canCompose($user, $class),
            'canUnlock' => $user->hasPermissionTo('report_cards.unlock'),
        ]);
    }

    public function generate(Request $request, SchoolClass $class): RedirectResponse
    {
        abort_unless($this->canCompose($request->user(), $class), 403);

        $year = AcademicYear::active()->orderByDesc('start_date')->first();
        if ($year === null) {
            return redirect()->back()->with('error', 'Belum ada tahun ajaran aktif.');
        }

        $result = ReportCardBuilder::buildForClass($class, $year);

        ActivityLogger::log('update', "Menyusun draf rapor {$class->name} {$year->name}: {$result['built']} draf, {$result['skipped']} final dilewati", $class, 'report_cards');

        $message = "Draf rapor diperbarui untuk {$result['built']} siswa.";
        if ($result['skipped'] > 0) {
            $message .= " {$result['skipped']} rapor final tidak diubah.";
        }

        return redirect()->back()->with('success', $message);
    }

    public function edit(Request $request, ReportCard $reportCard): Response
    {
        $this->assertCanView($request->user(), $reportCard);
        $reportCard->load(['student:id,name,nis,nisn', 'schoolClass:id,name', 'academicYear:id,name,semester', 'items.subject:id,name', 'finalizer:id,name']);

        return Inertia::render('report-cards/edit', [
            'card' => [
                'id' => $reportCard->id,
                'status' => $reportCard->status,
                'student' => $reportCard->student?->only(['id', 'name', 'nis', 'nisn']),
                'class_id' => $reportCard->class_id,
                'class_name' => $reportCard->schoolClass?->name,
                'year' => $reportCard->academicYear ? "{$reportCard->academicYear->name} ({$reportCard->academicYear->semester})" : null,
                'homeroom_note' => $reportCard->homeroom_note,
                'attendance' => ['sakit' => $reportCard->sakit, 'izin' => $reportCard->izin, 'alpha' => $reportCard->alpha],
                'finalized_at' => $reportCard->finalized_at?->toDateTimeString(),
                'finalized_by' => $reportCard->finalizer?->name,
                'items' => $this->items($reportCard),
            ],
            'canEdit' => ! $reportCard->isFinal() && $reportCard->schoolClass !== null && $this->canCompose($request->user(), $reportCard->schoolClass),
            'canUnlock' => $reportCard->isFinal() && $request->user()->hasPermissionTo('report_cards.unlock'),
        ]);
    }

    public function update(Request $request, ReportCard $reportCard): RedirectResponse
    {
        abort_unless($reportCard->schoolClass !== null && $this->canCompose($request->user(), $reportCard->schoolClass), 403);

        if ($reportCard->isFinal()) {
            return redirect()->back()->with('error', 'Rapor sudah final. Minta Waka Kurikulum membuka kunci bila perlu diubah.');
        }

        $data = $request->validate([
            'homeroom_note' => ['nullable', 'string', 'max:2000'],
            'items' => ['array'],
            'items.*.id' => ['required', 'integer'],
            'items.*.description' => ['required', 'string', 'max:1000'],
        ]);

        $reportCard->update(['homeroom_note' => $data['homeroom_note'] ?? null]);

        $items = $reportCard->items()->get()->keyBy('id');
        foreach ($data['items'] ?? [] as $row) {
            $items->get((int) $row['id'])?->update(['description' => $row['description']]);
        }

        ActivityLogger::log('update', "Memperbarui rapor siswa #{$reportCard->student_id}", $reportCard, 'report_cards');

        return redirect()->back()->with('success', 'Rapor tersimpan.');
    }

    public function finalizeClass(Request $request, SchoolClass $class): RedirectResponse
    {
        abort_unless($this->canCompose($request->user(), $class), 403);

        $year = AcademicYear::active()->orderByDesc('start_date')->first();
        abort_if($year === null, 422, 'Belum ada tahun ajaran aktif.');

        $count = ReportCard::where('class_id', $class->id)
            ->where('academic_year_id', $year->id)
            ->where('status', 'draft')
            ->whereHas('items')
            ->update(['status' => 'final', 'finalized_by' => $request->user()->id, 'finalized_at' => now()]);

        ActivityLogger::log('update', "Finalisasi {$count} rapor kelas {$class->name} {$year->name}", $class, 'report_cards');

        return redirect()->back()->with('success', "{$count} rapor difinalisasi dan dikunci.");
    }

    public function unlock(Request $request, ReportCard $reportCard): RedirectResponse
    {
        if (! $reportCard->isFinal()) {
            return redirect()->back()->with('error', 'Rapor ini belum final.');
        }

        $reportCard->update(['status' => 'draft', 'finalized_by' => null, 'finalized_at' => null]);

        ActivityLogger::log('update', "Membuka kunci rapor siswa #{$reportCard->student_id}", $reportCard, 'report_cards');

        return redirect()->back()->with('success', 'Kunci rapor dibuka; wali kelas dapat mengubahnya kembali.');
    }

    public function print(Request $request, ReportCard $reportCard): Response
    {
        $this->assertCanView($request->user(), $reportCard);

        return $this->renderPrint(ReportCard::whereKey($reportCard->id)->get(), '/rapor?kelas='.$reportCard->class_id);
    }

    public function printClass(Request $request, SchoolClass $class): Response
    {
        $classIds = $this->classIds($request->user());
        abort_unless($classIds === null || in_array($class->id, $classIds, true), 403);

        $year = AcademicYear::active()->orderByDesc('start_date')->first();
        $cards = ReportCard::with('student:id,name')
            ->where('class_id', $class->id)
            ->when($year, fn ($query) => $query->where('academic_year_id', $year->id))
            ->get()
            ->sortBy(fn (ReportCard $card) => $card->student?->name)
            ->values();

        return $this->renderPrint($cards, '/rapor?kelas='.$class->id);
    }

    /** Orang tua mencetak rapor final anaknya sendiri. */
    public function parentPrint(Request $request, ReportCard $reportCard): Response
    {
        GuardianScope::assertStudent($request->user(), $reportCard->student_id);
        abort_unless($reportCard->isFinal(), 404);

        return $this->renderPrint(ReportCard::whereKey($reportCard->id)->get(), '/anak-saya?anak='.$reportCard->student_id);
    }

    /** @param  Collection<int, ReportCard>  $cards */
    private function renderPrint(Collection $cards, string $backUrl): Response
    {
        $setting = SchoolSetting::current();
        $headmaster = $setting->headmaster ? Teacher::where('name', $setting->headmaster)->first() : null;

        $cards->load(['student:id,name,nis,nisn', 'schoolClass.homeroomTeacher:id,name,nip', 'academicYear:id,name,semester', 'items.subject:id,name']);

        // Ekstrakurikuler & prestasi diisi pembina/waka kesiswaan, ditampilkan di rapor.
        $studentIds = $cards->pluck('student_id')->unique()->all();
        $yearIds = $cards->pluck('academic_year_id')->unique()->all();
        $members = ExtracurricularMember::query()
            ->with('extracurricular:id,name')
            ->whereIn('student_id', $studentIds)->whereIn('academic_year_id', $yearIds)
            ->get()
            ->groupBy(fn (ExtracurricularMember $member) => "{$member->student_id}-{$member->academic_year_id}");
        $achievements = StudentAchievement::query()
            ->whereIn('student_id', $studentIds)->whereIn('academic_year_id', $yearIds)
            ->orderBy('achieved_on')
            ->get()
            ->groupBy(fn (StudentAchievement $item) => "{$item->student_id}-{$item->academic_year_id}");

        return Inertia::render('report-cards/print', [
            'backUrl' => $backUrl,
            'school' => [
                'name' => $setting->school_name,
                'address' => $setting->address,
                'city' => $setting->city,
                'logo_url' => $setting->logo_path ? '/storage/'.$setting->logo_path : null,
                'letterhead_image_url' => $setting->letterhead_image_url,
                'letterhead_name' => $setting->letterhead_name,
                'letterhead_address' => $setting->letterhead_address,
                'letterhead_legal' => $setting->letterhead_legal,
                'headmaster' => $setting->headmaster,
                'headmaster_nip' => $headmaster?->nip,
            ],
            'cards' => $cards->map(fn (ReportCard $card) => [
                'id' => $card->id,
                'status' => $card->status,
                'student' => $card->student?->only(['name', 'nis', 'nisn']),
                'class_name' => $card->schoolClass?->name,
                'homeroom' => $card->schoolClass?->homeroomTeacher?->only(['name', 'nip']),
                'year' => $card->academicYear?->name,
                'semester' => $card->academicYear?->semester,
                'homeroom_note' => $card->homeroom_note,
                'attendance' => ['sakit' => $card->sakit, 'izin' => $card->izin, 'alpha' => $card->alpha],
                'finalized_at' => $card->finalized_at?->toDateString(),
                'items' => $this->items($card),
                'extracurriculars' => ($members["{$card->student_id}-{$card->academic_year_id}"] ?? collect())
                    ->map(fn (ExtracurricularMember $member) => [
                        'name' => $member->extracurricular?->name.($member->position ? " ({$member->position})" : ''),
                        'predicate' => $member->predicate ? ExtracurricularMember::PREDICATES[$member->predicate] : null,
                        'description' => $member->description,
                    ])->values(),
                'achievements' => ($achievements["{$card->student_id}-{$card->academic_year_id}"] ?? collect())
                    ->map(fn (StudentAchievement $item) => [
                        'title' => $item->title,
                        'detail' => trim("{$item->rank} — tingkat ".(StudentAchievement::LEVELS[$item->level] ?? $item->level)),
                    ])->values(),
            ])->values(),
        ]);
    }

    /** @return array<int, array<string, mixed>> */
    private function items(ReportCard $card): array
    {
        return $card->items
            ->sortBy(fn (ReportCardItem $item) => $item->subject?->name)
            ->map(fn (ReportCardItem $item) => [
                'id' => $item->id,
                'subject' => $item->subject?->name ?? '—',
                'score' => (float) $item->final_score,
                'kkm' => $item->kkm,
                'predicate' => $item->predicate,
                'description' => $item->description,
            ])
            ->values()
            ->all();
    }

    /** @return array<int, int>|null null = semua kelas */
    private function classIds(User $user): ?array
    {
        if (! $user->hasRole('wali_kelas') || $user->hasRole('kepala_sekolah') || $user->hasRole('waka') || $user->hasRole('operator')) {
            return null;
        }

        return $user->teacher ? HomeroomScope::classIds($user->teacher) : [];
    }

    /** Menyusun/finalisasi: pemegang izin, dan bila ia wali kelas hanya untuk kelas binaannya. */
    private function canCompose(User $user, SchoolClass $class): bool
    {
        if (! $user->hasPermissionTo('report_cards.update')) {
            return false;
        }

        if (! $user->hasRole('wali_kelas')) {
            return true;
        }

        return $user->teacher !== null && HomeroomScope::hasClass($user->teacher, $class->id);
    }

    private function assertCanView(User $user, ReportCard $card): void
    {
        $classIds = $this->classIds($user);
        abort_unless($classIds === null || in_array((int) $card->class_id, $classIds, true), 403);
    }
}
