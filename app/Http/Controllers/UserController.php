<?php

namespace App\Http\Controllers;

use App\Models\Role;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Support\LabScope;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    private const OPERATOR_ASSIGNABLE_ROLES = [
        'guru', 'murid', 'orang_tua', 'wali_kelas', 'bk', 'bendahara', 'tata_usaha', 'kepegawaian', 'bkk', 'pustakawan', 'koor_ekskul',
    ];

    private const PROTECTED_ROLES = [
        'operator', 'kepala_sekolah', 'waka', 'admin_sistem',
        'ketua_yayasan', 'komite_sekolah', 'penjamin_mutu', 'waka_sarpras',
    ];

    public function index(Request $request): Response
    {
        $query = User::query()->with('roles')->latest();

        $isOperator = $request->user()->hasRole('operator');
        if ($isOperator) {
            $query->whereDoesntHave('roles', fn ($q) => $q->whereIn('roles.name', self::PROTECTED_ROLES));
        }

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where(fn ($q) => $q
                ->where('name', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%"));
        }

        if ($roleId = $request->query('role_id')) {
            $query->whereHas('roles', fn ($q) => $q->where('roles.id', $roleId));
        }

        return Inertia::render('master/users', [
            'users' => $query->paginate(15)->withQueryString(),
            'filters' => ['search' => $search, 'role_id' => $roleId ?? ''],
            'roles' => Role::query()
                ->when($isOperator, fn ($q) => $q->whereIn('name', self::OPERATOR_ASSIGNABLE_ROLES))
                ->orderBy('label')
                ->get(['id', 'name', 'label']),
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', Password::min(8)],
            'role' => $this->roleRules($request),
        ]);

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'email_verified_at' => now(),
        ]);

        $user->assignRole($data['role']);

        ActivityLogger::log('create', "Membuat akun {$user->email} dengan peran {$data['role']}", $user, 'users');

        return redirect()->back()->with('success', 'Akun berhasil dibuat.');
    }

    public function update(Request $request, User $user)
    {
        $this->guardProtectedAccount($request, $user);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['nullable', Password::min(8)],
            'role' => $this->roleRules($request),
        ]);

        $user->update([
            'name' => $data['name'],
            'email' => $data['email'],
            ...($data['password'] ? ['password' => Hash::make($data['password'])] : []),
        ]);

        $user->roles()->sync(Role::where('name', $data['role'])->firstOrFail()->id);
        // Role kajur turunan dari data Jurusan, jadi dipasang kembali bila masih berlaku.
        LabScope::syncHeadRole($user->teacher);

        ActivityLogger::log('update', "Memperbarui akun {$user->email}", $user, 'users');

        return redirect()->back()->with('success', 'Akun berhasil diperbarui.');
    }

    public function destroy(Request $request, User $user)
    {
        $this->guardProtectedAccount($request, $user);

        if ($user->id === $request->user()->id) {
            return redirect()->back()->with('error', 'Anda tidak dapat menghapus akun sendiri.');
        }

        $email = $user->email;
        $user->delete();

        ActivityLogger::log('delete', "Menghapus akun {$email}", null, 'users');

        return redirect()->back()->with('success', 'Akun berhasil dihapus.');
    }

    private function roleRules(Request $request): array
    {
        return $request->user()->hasRole('operator')
            ? ['required', Rule::in(self::OPERATOR_ASSIGNABLE_ROLES)]
            : ['required', Rule::exists('roles', 'name')];
    }

    private function guardProtectedAccount(Request $request, User $user): void
    {
        if ($request->user()->hasRole('operator') && $user->roles()->whereIn('name', self::PROTECTED_ROLES)->exists()) {
            abort(403, 'Operator tidak dapat mengubah atau menghapus akun dengan peran khusus.');
        }
    }
}
