<?php

namespace App\Http\Controllers;

use App\Models\Staff;
use App\Models\Teacher;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class GtkController extends Controller
{
    public function nonAktif(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $perPage = 15;
        $page = max(1, (int) $request->query('page', 1));

        $rows = collect()
            ->merge($this->teachers($search))
            ->merge($this->staff($search))
            ->sortBy('name', SORT_NATURAL | SORT_FLAG_CASE)
            ->values();

        $paginated = (new LengthAwarePaginator(
            $rows->forPage($page, $perPage)->values(),
            $rows->count(),
            $perPage,
            $page,
        ))->withPath('/gtk/non-aktif')->withQueryString();

        return Inertia::render('master/gtk-non-aktif', [
            'rows' => $paginated,
            'filters' => ['search' => $search],
        ]);
    }

    public function activate(Request $request)
    {
        $data = $request->validate([
            'type' => ['required', Rule::in(['guru', 'tendik'])],
            'id' => ['required', 'integer'],
        ]);

        $isTeacher = $data['type'] === 'guru';
        $permission = $isTeacher ? 'teachers.update' : 'staff.update';

        abort_unless(
            $request->user()?->hasPermissionTo($permission),
            403,
            'Anda tidak memiliki izin untuk mengaktifkan data ini.',
        );

        if ($isTeacher) {
            $model = Teacher::findOrFail($data['id']);
            $module = 'teachers';
            $label = 'Guru';
        } else {
            $model = Staff::findOrFail($data['id']);
            $module = 'staff';
            $label = 'Tendik';
        }

        $model->update(['status' => 'aktif']);

        ActivityLogger::log('update', "Mengaktifkan kembali {$label} {$model->name}", $model, $module);

        return redirect()->back()->with('success', "{$label} {$model->name} berhasil diaktifkan kembali.");
    }

    /**
     * @return array<int, array{type: string, type_label: string, id: int, name: string, nip: string|null, position: string|null, employment_status: string}>
     */
    private function teachers(string $search): array
    {
        return Teacher::query()
            ->where('status', 'nonaktif')
            ->when($search !== '', fn ($query) => $query->where(fn ($q) => $q
                ->where('name', 'like', "%{$search}%")
                ->orWhere('nip', 'like', "%{$search}%")
                ->orWhere('position', 'like', "%{$search}%")))
            ->orderBy('name')
            ->get()
            ->map(fn (Teacher $teacher) => [
                'type' => 'guru',
                'type_label' => 'Guru',
                'id' => $teacher->id,
                'name' => $teacher->name,
                'nip' => $teacher->nip,
                'position' => $teacher->position,
                'employment_status' => $teacher->employment_status,
            ])
            ->all();
    }

    /**
     * @return array<int, array{type: string, type_label: string, id: int, name: string, nip: string|null, position: string|null, employment_status: string}>
     */
    private function staff(string $search): array
    {
        return Staff::query()
            ->where('status', 'nonaktif')
            ->when($search !== '', fn ($query) => $query->where(fn ($q) => $q
                ->where('name', 'like', "%{$search}%")
                ->orWhere('nip', 'like', "%{$search}%")
                ->orWhere('position', 'like', "%{$search}%")))
            ->orderBy('name')
            ->get()
            ->map(fn (Staff $staff) => [
                'type' => 'tendik',
                'type_label' => 'Tendik',
                'id' => $staff->id,
                'name' => $staff->name,
                'nip' => $staff->nip,
                'position' => $staff->position,
                'employment_status' => $staff->employment_status,
            ])
            ->all();
    }
}
