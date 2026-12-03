<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AcademicYearController extends Controller
{
    public function index(Request $request): Response
    {
        $query = AcademicYear::query()->withCount('classes')->latest('id');

        return Inertia::render('master/academic-years', [
            'academicYears' => $query->paginate(15)->withQueryString(),
        ]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);

        if ($data['is_active']) {
            AcademicYear::query()->update(['is_active' => false]);
        }

        $year = AcademicYear::create($data);

        ActivityLogger::log('create', "Menambahkan tahun ajaran {$year->name}", $year, 'academic_years');

        return redirect()->back()->with('success', 'Tahun ajaran berhasil ditambahkan.');
    }

    public function update(Request $request, AcademicYear $academicYear)
    {
        $data = $this->validated($request, $academicYear);

        if ($data['is_active']) {
            AcademicYear::query()->where('id', '!=', $academicYear->id)->update(['is_active' => false]);
        }

        $academicYear->update($data);

        ActivityLogger::log('update', "Memperbarui tahun ajaran {$academicYear->name}", $academicYear, 'academic_years');

        return redirect()->back()->with('success', 'Tahun ajaran berhasil diperbarui.');
    }

    public function destroy(AcademicYear $academicYear)
    {
        if ($academicYear->classes()->exists()) {
            return redirect()->back()->with('error', 'Tahun ajaran tidak dapat dihapus karena masih digunakan oleh kelas.');
        }

        $academicYear->delete();

        ActivityLogger::log('delete', "Menghapus tahun ajaran {$academicYear->name}", null, 'academic_years');

        return redirect()->back()->with('success', 'Tahun ajaran berhasil dihapus.');
    }

    private function validated(Request $request, ?AcademicYear $year = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:20', Rule::unique('academic_years', 'name')->ignore($year?->id)],
            'semester' => ['required', Rule::in(['ganjil', 'genap'])],
            'is_active' => ['nullable', 'boolean'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
        ]);

        $data['is_active'] = (bool) ($data['is_active'] ?? false);

        return $data;
    }
}
