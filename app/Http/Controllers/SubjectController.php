<?php

namespace App\Http\Controllers;

use App\Models\Subject;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class SubjectController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Subject::query()->orderBy('name');

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where(fn ($q) => $q
                ->where('name', 'like', "%{$search}%")
                ->orWhere('code', 'like', "%{$search}%"));
        }

        if ($category = $request->query('category')) {
            $query->where('category', $category);
        }

        return Inertia::render('master/subjects', [
            'subjects' => $query->paginate(15)->withQueryString(),
            'filters' => ['search' => $search, 'category' => $category ?? ''],
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:20', 'unique:subjects,code'],
            'name' => ['required', 'string', 'max:150'],
            'category' => ['required', Rule::in(['umum', 'jurusan', 'peminatan'])],
            'credits' => ['nullable', 'integer', 'min:0', 'max:20'],
        ]);

        $subject = Subject::create($data);

        ActivityLogger::log('create', "Menambahkan mata pelajaran {$subject->name}", $subject, 'subjects');

        return redirect()->back()->with('success', 'Mata pelajaran berhasil ditambahkan.');
    }

    public function update(Request $request, Subject $subject)
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:20', Rule::unique('subjects', 'code')->ignore($subject->id)],
            'name' => ['required', 'string', 'max:150'],
            'category' => ['required', Rule::in(['umum', 'jurusan', 'peminatan'])],
            'credits' => ['nullable', 'integer', 'min:0', 'max:20'],
        ]);

        $subject->update($data);

        ActivityLogger::log('update', "Memperbarui mata pelajaran {$subject->name}", $subject, 'subjects');

        return redirect()->back()->with('success', 'Mata pelajaran berhasil diperbarui.');
    }

    public function destroy(Subject $subject)
    {
        $subject->delete();

        ActivityLogger::log('delete', "Menghapus mata pelajaran {$subject->name}", null, 'subjects');

        return redirect()->back()->with('success', 'Mata pelajaran berhasil dihapus.');
    }
}
