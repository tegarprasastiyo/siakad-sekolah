<?php

namespace App\Http\Controllers;

use App\Models\Alumnus;
use App\Models\IndustryPartner;
use App\Models\Major;
use App\Models\Student;
use App\Services\ActivityLogger;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * BKK: penelusuran alumni dan angka keterserapan lulusan per angkatan.
 */
class AlumniController extends Controller
{
    /** Lama studi SMK, dipakai menaksir tahun lulus siswa lama yang belum tercatat. */
    private const STUDY_YEARS = 3;

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $year = (int) $request->query('tahun', 0);
        $activity = (string) $request->query('kegiatan', '');
        $majorId = (int) $request->query('jurusan', 0);

        $scoped = fn (): Builder => Alumnus::query()
            ->when($year > 0, fn ($query) => $query->where('graduation_year', $year))
            ->when($majorId > 0, fn ($query) => $query->where('major_id', $majorId));

        $alumni = $scoped()
            ->with(['major:id,code', 'partner:id,name'])
            ->when($search !== '', fn ($query) => $query->where(fn ($inner) => $inner
                ->where('name', 'like', "%{$search}%")
                ->orWhere('nis', 'like', "%{$search}%")
                ->orWhere('institution', 'like', "%{$search}%")))
            ->when(array_key_exists($activity, Alumnus::ACTIVITIES), fn ($query) => $query->where('activity', $activity))
            ->orderByDesc('graduation_year')
            ->orderBy('name')
            ->paginate(25)
            ->withQueryString();

        $byActivity = $scoped()->select('activity')->selectRaw('COUNT(*) as total')->groupBy('activity')->pluck('total', 'activity');
        $total = (int) $byActivity->sum();
        $traced = $total - (int) ($byActivity['belum_terdata'] ?? 0);
        $absorbed = (int) collect(Alumnus::ABSORBED)->sum(fn ($key) => $byActivity[$key] ?? 0);
        $linear = $scoped()->where('activity', 'bekerja')->where('is_linear', true)->count();
        $working = (int) ($byActivity['bekerja'] ?? 0);

        return Inertia::render('bkk/alumni', [
            'alumni' => $alumni,
            'filters' => [
                'search' => $search,
                'tahun' => $year > 0 ? (string) $year : '',
                'kegiatan' => $activity,
                'jurusan' => $majorId > 0 ? (string) $majorId : '',
            ],
            'summary' => [
                'total' => $total,
                'traced' => $traced,
                'absorbed' => $absorbed,
                // Persentase dihitung dari alumni yang sudah terdata, bukan dari seluruh angkatan.
                'absorbed_rate' => $traced > 0 ? round($absorbed / $traced * 100, 1) : null,
                'linear_rate' => $working > 0 ? round($linear / $working * 100, 1) : null,
                'by_activity' => collect(Alumnus::ACTIVITIES)->map(fn ($label, $key) => (int) ($byActivity[$key] ?? 0)),
            ],
            'years' => Alumnus::query()->distinct()->orderByDesc('graduation_year')->pluck('graduation_year')
                ->map(fn ($value) => ['value' => (string) $value, 'label' => "Lulus {$value}"]),
            'activities' => RoomController::options(Alumnus::ACTIVITIES),
            'majors' => Major::orderBy('code')->get(['id', 'code', 'name'])
                ->map(fn (Major $major) => ['value' => (string) $major->id, 'label' => "{$major->code} · {$major->name}"]),
            'partners' => IndustryPartner::orderBy('name')->get(['id', 'name'])
                ->map(fn (IndustryPartner $partner) => ['value' => (string) $partner->id, 'label' => $partner->name]),
            'pending_graduates' => Student::where('status', 'lulus')->whereDoesntHave('alumnus')->count(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $alumnus = Alumnus::create($this->validated($request));
        ActivityLogger::log('create', "Menambahkan alumni {$alumnus->name} ({$alumnus->graduation_year})", $alumnus, 'bkk');

        return redirect()->back()->with('success', 'Data alumni ditambahkan.');
    }

    public function update(Request $request, Alumnus $alumnus): RedirectResponse
    {
        $alumnus->update($this->validated($request));
        ActivityLogger::log('update', "Memperbarui penelusuran alumni {$alumnus->name}", $alumnus, 'bkk');

        return redirect()->back()->with('success', 'Data alumni diperbarui.');
    }

    public function destroy(Alumnus $alumnus): RedirectResponse
    {
        $alumnus->delete();
        ActivityLogger::log('delete', "Menghapus data alumni {$alumnus->name}", null, 'bkk');

        return redirect()->back()->with('success', 'Data alumni dihapus.');
    }

    /** Tarik siswa berstatus lulus yang belum punya data alumni (mis. lulus sebelum modul BKK ada). */
    public function sync(): RedirectResponse
    {
        $created = 0;
        Student::where('status', 'lulus')
            ->whereDoesntHave('alumnus')
            ->orderBy('id')
            ->chunkById(200, function ($students) use (&$created) {
                foreach ($students->groupBy(fn (Student $student) => $student->entrance_year
                    ? $student->entrance_year + self::STUDY_YEARS
                    : (int) now()->year) as $year => $group) {
                    $created += Alumnus::recordGraduates($group, (int) $year);
                }
            });

        ActivityLogger::log('create', "Menarik {$created} siswa lulus ke data alumni", null, 'bkk');

        return redirect()->back()->with('success', $created > 0
            ? "{$created} siswa lulus ditambahkan ke data alumni. Periksa tahun lulus dan jurusannya."
            : 'Semua siswa lulus sudah tercatat sebagai alumni.');
    }

    /** @return array<string, mixed> */
    private function validated(Request $request): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'nis' => ['nullable', 'string', 'max:30'],
            'major_id' => ['nullable', 'integer', Rule::exists('majors', 'id')],
            'graduation_year' => ['required', 'integer', 'min:1950', 'max:'.(now()->year + 1)],
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+\-\s()]+$/'],
            'activity' => ['required', Rule::in(array_keys(Alumnus::ACTIVITIES))],
            'institution' => ['nullable', 'string', 'max:150'],
            'position' => ['nullable', 'string', 'max:100'],
            'industry_partner_id' => ['nullable', 'integer', Rule::exists('industry_partners', 'id')],
            'is_linear' => ['nullable', Rule::in(['', '0', '1', 0, 1, true, false])],
            'traced_at' => ['nullable', 'date', 'before_or_equal:today'],
            'notes' => ['nullable', 'string', 'max:500'],
        ], [
            'phone.regex' => 'Nomor telepon hanya boleh angka, spasi, +, -, dan tanda kurung.',
        ]);

        $data['is_linear'] = in_array($data['is_linear'] ?? '', ['', null], true) ? null : (bool) $data['is_linear'];
        foreach (['major_id', 'industry_partner_id'] as $key) {
            $data[$key] = $data[$key] ?? null;
        }
        if ($data['activity'] !== 'bekerja') {
            $data['industry_partner_id'] = null;
            $data['is_linear'] = null;
        }

        return $data;
    }
}
