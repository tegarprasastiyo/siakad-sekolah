<?php

namespace App\Http\Controllers;

use App\Models\Major;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class MajorController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Major::query()->withCount('classes')->orderBy('name');

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where(fn ($q) => $q
                ->where('name', 'like', "%{$search}%")
                ->orWhere('code', 'like', "%{$search}%"));
        }

        return Inertia::render('master/majors', [
            'majors' => $query->paginate(15)->withQueryString(),
            'filters' => ['search' => $search],
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:20', 'unique:majors,code'],
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:500'],
        ]);

        $major = Major::create($data);

        ActivityLogger::log('create', "Menambahkan jurusan {$major->name}", $major, 'majors');

        return redirect()->back()->with('success', 'Jurusan berhasil ditambahkan.');
    }

    public function update(Request $request, Major $major)
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:20', Rule::unique('majors', 'code')->ignore($major->id)],
            'name' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string', 'max:500'],
        ]);

        $major->update($data);

        ActivityLogger::log('update', "Memperbarui jurusan {$major->name}", $major, 'majors');

        return redirect()->back()->with('success', 'Jurusan berhasil diperbarui.');
    }

    public function destroy(Major $major)
    {
        if ($major->classes()->exists()) {
            return redirect()->back()->with('error', 'Jurusan tidak dapat dihapus karena masih digunakan oleh kelas.');
        }

        $major->delete();

        ActivityLogger::log('delete', "Menghapus jurusan {$major->name}", null, 'majors');

        return redirect()->back()->with('success', 'Jurusan berhasil dihapus.');
    }
}
