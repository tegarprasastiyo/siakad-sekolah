<?php

namespace App\Http\Controllers;

use App\Models\Role;
use App\Models\Staff;
use App\Models\Teacher;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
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

    /**
     * Pindahkan tendik menjadi guru: data pribadi disalin ke data guru, akun login yang sama
     * dipakai (role tata usaha diganti guru, role lain tetap), dan riwayat perpustakaan ikut
     * pindah. Data tendik lalu dihapus.
     */
    public function moveToTeacher(Request $request, Staff $staff)
    {
        $data = $request->validate([
            'position' => ['nullable', 'string', 'max:100'],
        ]);

        if ($staff->nip !== null && Teacher::where('nip', $staff->nip)->exists()) {
            return redirect()->back()->withErrors(['position' => "NIP {$staff->nip} sudah dipakai data guru lain."]);
        }

        $teacher = DB::transaction(function () use ($staff, $data): Teacher {
            $teacher = Teacher::create([
                ...$staff->only(['user_id', 'nip', 'name', 'gender', 'phone', 'address', 'employment_status', 'status']),
                'position' => ($data['position'] ?? '') !== '' ? $data['position'] : 'Guru',
            ]);

            foreach (['library_visits', 'library_loans'] as $table) {
                DB::table($table)->where('staff_id', $staff->id)
                    ->update(['staff_id' => null, 'teacher_id' => $teacher->id, 'member_type' => 'guru']);
            }

            if ($user = $staff->user) {
                $user->roles()->syncWithoutDetaching([Role::where('name', 'guru')->value('id')]);
                $user->roles()->detach(Role::where('name', 'tata_usaha')->value('id'));
            }

            $staff->delete();

            return $teacher;
        });

        ActivityLogger::log('update', "Memindahkan {$teacher->name} dari tendik menjadi guru", $teacher, 'teachers');

        return redirect()->back()->with('success', "{$teacher->name} kini terdaftar sebagai guru.");
    }

    public function destroy(Staff $staff)
    {
        $staff->delete();

        ActivityLogger::log('delete', "Menghapus tendik {$staff->name}", null, 'staff');

        return redirect()->back()->with('success', 'Data tendik berhasil dihapus.');
    }
}
