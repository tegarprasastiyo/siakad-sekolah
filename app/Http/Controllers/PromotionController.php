<?php

namespace App\Http\Controllers;

use App\Models\Alumnus;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * MD-03: kenaikan kelas & kelulusan massal di akhir tahun ajaran.
 * Rapor tetap menyimpan kelas lama (report_cards.class_id) sebagai riwayat.
 */
class PromotionController extends Controller
{
    public function index(Request $request): Response
    {
        $classes = SchoolClass::with(['major:id,name', 'academicYear:id,name'])
            ->withCount(['students' => fn ($query) => $query->where('status', 'aktif')])
            ->orderBy('name')
            ->get();

        $sourceId = $request->integer('asal');
        $source = $sourceId > 0 ? $classes->firstWhere('id', $sourceId) : null;

        return Inertia::render('promotions/index', [
            'classes' => $classes->map(fn (SchoolClass $class) => [
                'value' => $class->id,
                'label' => trim("{$class->name} — ".($class->major?->name ?? '').' ('.($class->academicYear?->name ?? '-').", {$class->students_count} siswa)"),
            ])->values(),
            'source' => $source ? ['id' => $source->id, 'name' => $source->name] : null,
            'students' => $source
                ? Student::active()->where('class_id', $source->id)->orderBy('name')->get(['id', 'name', 'nis'])
                : [],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'source_class_id' => ['required', 'integer', 'exists:classes,id'],
            'target' => ['required', 'string', Rule::notIn([(string) $request->input('source_class_id')])],
            'student_ids' => ['required', 'array', 'min:1'],
            'student_ids.*' => ['integer', 'distinct'],
        ]);

        $graduate = $data['target'] === 'lulus';
        $target = $graduate ? null : SchoolClass::find((int) $data['target']);
        if (! $graduate && $target === null) {
            return redirect()->back()->withErrors(['target' => 'Kelas tujuan tidak ditemukan.']);
        }

        $source = SchoolClass::findOrFail($data['source_class_id']);
        $ids = Student::active()
            ->where('class_id', $source->id)
            ->whereIn('id', $data['student_ids'])
            ->pluck('id');

        if ($ids->count() !== count($data['student_ids'])) {
            return redirect()->back()->withErrors(['student_ids' => 'Sebagian siswa bukan siswa aktif kelas asal. Muat ulang halaman lalu coba lagi.']);
        }

        DB::transaction(function () use ($graduate, $ids, $source, $target) {
            if ($graduate) {
                // Data alumni BKK dibuat saat kelulusan, selagi jurusan siswa masih diketahui dari kelasnya.
                Alumnus::recordGraduates(Student::whereIn('id', $ids)->get(['id', 'name', 'nis', 'phone']), (int) now()->year, $source->major_id);
            }

            Student::whereIn('id', $ids)->update($graduate
                ? ['status' => 'lulus', 'class_id' => null]
                : ['class_id' => $target->id]);
        });

        $action = $graduate ? 'diluluskan' : "dinaikkan ke {$target->name}";
        ActivityLogger::log('update', "{$ids->count()} siswa {$source->name} {$action}: #".$ids->implode(', #'), $source, 'promotions');

        return redirect()->route('promotions.index', ['asal' => $source->id])
            ->with('success', "{$ids->count()} siswa {$action}.");
    }
}
