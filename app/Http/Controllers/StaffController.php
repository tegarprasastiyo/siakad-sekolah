<?php

namespace App\Http\Controllers;

use App\Models\Staff;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class StaffController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Staff::query()->latest();

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where(fn ($q) => $q
                ->where('name', 'like', "%{$search}%")
                ->orWhere('nip', 'like', "%{$search}%")
                ->orWhere('position', 'like', "%{$search}%"));
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        return Inertia::render('master/staff', [
            'staff' => $query->paginate(15)->withQueryString(),
            'filters' => ['search' => $search, 'status' => $status ?? ''],
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'nip' => ['nullable', 'string', 'max:30', 'unique:staff,nip'],
            'gender' => ['required', Rule::in(['L', 'P'])],
            'position' => ['nullable', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:500'],
            'employment_status' => ['required', Rule::in(['pns', 'pppk', 'honorer'])],
            'status' => ['required', Rule::in(['aktif', 'nonaktif'])],
        ]);

        $staff = Staff::create($data);

        ActivityLogger::log('create', "Menambahkan tendik {$staff->name}", $staff, 'staff');

        return redirect()->back()->with('success', 'Data tendik berhasil ditambahkan.');
    }

    public function update(Request $request, Staff $staff)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'nip' => ['nullable', 'string', 'max:30', Rule::unique('staff', 'nip')->ignore($staff->id)],
            'gender' => ['required', Rule::in(['L', 'P'])],
            'position' => ['nullable', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:500'],
            'employment_status' => ['required', Rule::in(['pns', 'pppk', 'honorer'])],
            'status' => ['required', Rule::in(['aktif', 'nonaktif'])],
        ]);

        $staff->update($data);

        ActivityLogger::log('update', "Memperbarui data tendik {$staff->name}", $staff, 'staff');

        return redirect()->back()->with('success', 'Data tendik berhasil diperbarui.');
    }

    public function destroy(Staff $staff)
    {
        $staff->delete();

        ActivityLogger::log('delete', "Menghapus tendik {$staff->name}", null, 'staff');

        return redirect()->back()->with('success', 'Data tendik berhasil dihapus.');
    }
}
