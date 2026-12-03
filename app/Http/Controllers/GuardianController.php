<?php

namespace App\Http\Controllers;

use App\Models\Guardian;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class GuardianController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Guardian::query()
            ->with(['user'])
            ->orderBy('name');

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('address', 'like', "%{$search}%");
            });
        }

        return Inertia::render('master/guardians', [
            'guardians' => $query->paginate(15)->withQueryString(),
            'filters' => ['search' => $search],
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'gender' => ['nullable', 'in:L,P'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:150'],
            'address' => ['nullable', 'string', 'max:500'],
        ]);

        $guardian = Guardian::create($data);

        ActivityLogger::log('create', "Menambahkan wali murid {$guardian->name}", $guardian, 'guardians');

        return redirect()->back()->with('success', 'Wali murid berhasil ditambahkan.');
    }

    public function update(Request $request, Guardian $guardian)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'gender' => ['nullable', 'in:L,P'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:150'],
            'address' => ['nullable', 'string', 'max:500'],
        ]);

        $guardian->update($data);

        ActivityLogger::log('update', "Memperbarui wali murid {$guardian->name}", $guardian, 'guardians');

        return redirect()->back()->with('success', 'Wali murid berhasil diperbarui.');
    }

    public function destroy(Guardian $guardian)
    {
        if ($guardian->students()->exists()) {
            return redirect()->back()->with('error', 'Wali murid tidak dapat dihapus karena masih terhubung dengan siswa.');
        }

        $guardian->delete();

        ActivityLogger::log('delete', "Menghapus wali murid {$guardian->name}", null, 'guardians');

        return redirect()->back()->with('success', 'Wali murid berhasil dihapus.');
    }
}
