<?php

namespace App\Http\Controllers;

use App\Models\Extracurricular;
use App\Models\ExtracurricularMember;
use App\Models\Teacher;
use App\Services\ActivityLogger;
use App\Support\StudentAffairs;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Ekstrakurikuler & organisasi siswa (OSIS/MPK): waka kesiswaan mengelola daftar dan pembina,
 * pembina mengisi anggota, jabatan, dan predikat rapor ekskul binaannya.
 */
class ExtracurricularController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $manage = StudentAffairs::canManage($user);
        $seeAll = $manage || $user->hasPermissionTo('student_affairs.view');
        $teacherId = $user->teacher?->id;
        $year = StudentAffairs::activeYear();
        $search = trim((string) $request->query('search', ''));
        $category = (string) $request->query('kategori', '');

        $rows = Extracurricular::query()
            ->with('coach:id,name')
            ->withCount(['members as members_count' => fn ($query) => $query->where('academic_year_id', $year?->id ?? 0)])
            ->when(! $seeAll, fn ($query) => $query->where('coach_teacher_id', $teacherId ?? 0))
            ->when($search !== '', fn ($query) => $query->where('name', 'like', "%{$search}%"))
            ->when(in_array($category, Extracurricular::CATEGORIES, true), fn ($query) => $query->where('category', $category))
            ->orderByRaw("CASE category WHEN 'wajib' THEN 0 WHEN 'organisasi' THEN 1 ELSE 2 END")
            ->orderBy('name')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (Extracurricular $item) => [
                ...$item->only(['id', 'name', 'category', 'coach_teacher_id', 'schedule', 'location', 'description', 'is_active']),
                'coach' => $item->coach?->name,
                'members_count' => $item->members_count,
            ]);

        return Inertia::render('student-affairs/extracurriculars', [
            'rows' => $rows,
            'filters' => ['search' => $search, 'kategori' => $category],
            'activeYear' => $year?->name,
            'categories' => StudentAffairs::options(Extracurricular::CATEGORY_LABELS),
            'coaches' => Teacher::query()->orderBy('name')->get(['id', 'name'])
                ->map(fn (Teacher $teacher) => ['value' => $teacher->id, 'label' => $teacher->name]),
            'canManage' => $manage,
        ]);
    }

    public function show(Request $request, Extracurricular $extracurricular): Response
    {
        $user = $request->user();
        abort_unless(StudentAffairs::canView($user, $extracurricular), 403);

        $year = StudentAffairs::selectedYear($request->query('tahun'));
        $extracurricular->load('coach:id,name');

        $search = trim((string) $request->query('search', ''));
        $members = $extracurricular->members()
            ->with('student:id,name,nis,class_id', 'student.schoolClass:id,name')
            ->where('academic_year_id', $year?->id ?? 0)
            ->when($search !== '', fn ($query) => $query->whereHas('student', fn ($students) => $students
                ->where('name', 'like', "%{$search}%")->orWhere('nis', 'like', "%{$search}%")))
            ->orderByRaw('CASE WHEN position IS NULL THEN 1 ELSE 0 END')
            ->orderBy('id')
            ->paginate(200)
            ->withQueryString()
            ->through(fn (ExtracurricularMember $member) => [
                ...$member->only(['id', 'student_id', 'position', 'predicate', 'description']),
                'student_name' => $member->student?->name,
                'student_nis' => $member->student?->nis,
                'class_name' => $member->student?->schoolClass?->name,
            ]);

        return Inertia::render('student-affairs/extracurricular-show', [
            'extracurricular' => [
                ...$extracurricular->only(['id', 'name', 'category', 'schedule', 'location', 'description', 'is_active']),
                'category_label' => Extracurricular::CATEGORY_LABELS[$extracurricular->category] ?? $extracurricular->category,
                'coach' => $extracurricular->coach?->name,
            ],
            'members' => $members,
            'filters' => ['search' => $search, 'tahun' => $year?->id],
            'year' => $year ? ['id' => $year->id, 'name' => trim("{$year->name} {$year->semester}"), 'is_active' => (bool) $year->is_active] : null,
            'yearOptions' => StudentAffairs::yearOptions(),
            'studentOptions' => StudentAffairs::studentOptions(),
            'predicates' => StudentAffairs::options(ExtracurricularMember::PREDICATES),
            'canAssess' => StudentAffairs::canAssess($user, $extracurricular),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $item = Extracurricular::create($this->validated($request));

        ActivityLogger::log('create', "Menambahkan ekstrakurikuler {$item->name}", $item, 'student_affairs');

        return redirect()->back()->with('success', 'Ekstrakurikuler ditambahkan.');
    }

    public function update(Request $request, Extracurricular $extracurricular): RedirectResponse
    {
        $extracurricular->update($this->validated($request, $extracurricular));

        ActivityLogger::log('update', "Memperbarui ekstrakurikuler {$extracurricular->name}", $extracurricular, 'student_affairs');

        return redirect()->back()->with('success', 'Ekstrakurikuler diperbarui.');
    }

    public function destroy(Extracurricular $extracurricular): RedirectResponse
    {
        if ($extracurricular->members()->exists()) {
            return redirect()->back()->with('error', 'Ekstrakurikuler sudah punya anggota/nilai. Nonaktifkan saja agar riwayat rapor tetap utuh.');
        }

        $extracurricular->delete();

        ActivityLogger::log('delete', "Menghapus ekstrakurikuler {$extracurricular->name}", null, 'student_affairs');

        return redirect()->back()->with('success', 'Ekstrakurikuler dihapus.');
    }

    public function storeMember(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'extracurricular_id' => ['required', 'integer', Rule::exists('extracurriculars', 'id')],
            'academic_year_id' => ['required', 'integer', Rule::exists('academic_years', 'id')],
            'student_id' => [
                'required', 'integer', Rule::exists('students', 'id'),
                Rule::unique('extracurricular_members', 'student_id')
                    ->where('extracurricular_id', $request->integer('extracurricular_id'))
                    ->where('academic_year_id', $request->integer('academic_year_id')),
            ],
            ...$this->memberRules(),
        ], ['student_id.unique' => 'Siswa ini sudah terdaftar pada ekskul tersebut di tahun ajaran ini.']);

        $extracurricular = Extracurricular::findOrFail($data['extracurricular_id']);
        abort_unless(StudentAffairs::canAssess($request->user(), $extracurricular), 403);

        $member = ExtracurricularMember::create($data);

        ActivityLogger::log('create', "Menambahkan siswa #{$member->student_id} ke {$extracurricular->name}", $member, 'student_affairs');

        return redirect()->back()->with('success', 'Anggota ditambahkan.');
    }

    public function updateMember(Request $request, ExtracurricularMember $member): RedirectResponse
    {
        abort_unless(StudentAffairs::canAssess($request->user(), $member->extracurricular), 403);

        $member->update($request->validate($this->memberRules()));

        ActivityLogger::log('update', "Memperbarui anggota ekskul #{$member->id}", $member, 'student_affairs');

        return redirect()->back()->with('success', 'Data anggota diperbarui.');
    }

    public function destroyMember(Request $request, ExtracurricularMember $member): RedirectResponse
    {
        abort_unless(StudentAffairs::canAssess($request->user(), $member->extracurricular), 403);

        $member->delete();

        ActivityLogger::log('delete', "Mengeluarkan siswa #{$member->student_id} dari ekskul #{$member->extracurricular_id}", null, 'student_affairs');

        return redirect()->back()->with('success', 'Anggota dikeluarkan.');
    }

    /** @return array<string, array<int, mixed>> */
    private function memberRules(): array
    {
        return [
            'position' => ['nullable', 'string', 'max:60'],
            'predicate' => ['nullable', Rule::in(array_keys(ExtracurricularMember::PREDICATES))],
            'description' => ['nullable', 'string', 'max:255'],
        ];
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, ?Extracurricular $item = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120', Rule::unique('extracurriculars', 'name')->ignore($item?->id)],
            'category' => ['required', Rule::in(Extracurricular::CATEGORIES)],
            'coach_teacher_id' => ['nullable', 'integer', Rule::exists('teachers', 'id')],
            'schedule' => ['nullable', 'string', 'max:120'],
            'location' => ['nullable', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['required', 'boolean'],
        ]);

        $data['is_active'] = (bool) $data['is_active'];

        return $data;
    }
}
