<?php

namespace App\Http\Controllers;

use App\Models\Teacher;
use App\Models\User;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class TeacherController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Teacher::query()->with('user')->latest();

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

        $teachers = $query->paginate(15)->withQueryString();
        $linkedUserIds = $teachers->getCollection()->pluck('user_id')->filter()->values();
        $users = User::query()
            ->where(function ($query) use ($linkedUserIds) {
                $query->where(function ($available) {
                    $available->whereHas('roles', fn ($roles) => $roles->where('name', 'guru'))
                        ->whereDoesntHave('teacher');
                });

                if ($linkedUserIds->isNotEmpty()) {
                    $query->orWhereIn('id', $linkedUserIds);
                }
            })
            ->orderBy('name')
            ->get(['id', 'name', 'email']);

        return Inertia::render('master/teachers', [
            'teachers' => $teachers,
            'filters' => ['search' => $search, 'status' => $status ?? ''],
            'users' => $users,
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'nip' => ['nullable', 'string', 'max:30', 'unique:teachers,nip'],
            'nuptk' => ['nullable', 'string', 'max:30', 'unique:teachers,nuptk'],
            'gender' => ['required', Rule::in(['L', 'P'])],
            'user_id' => ['nullable', 'exists:users,id', 'unique:teachers,user_id'],
            'birth_place' => ['nullable', 'string', 'max:100'],
            'birth_date' => ['nullable', 'date'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:500'],
            'position' => ['nullable', 'string', 'max:100'],
            'employment_status' => ['required', Rule::in(['pns', 'pppk', 'honorer'])],
            'status' => ['required', Rule::in(['aktif', 'nonaktif'])],
        ]);

        $this->validateTeacherAccountIdentity($data);

        $teacher = Teacher::create($data);

        ActivityLogger::log('create', "Menambahkan guru {$teacher->name}", $teacher, 'teachers');

        return redirect()->back()->with('success', 'Data guru berhasil ditambahkan.');
    }

    public function update(Request $request, Teacher $teacher)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'nip' => ['nullable', 'string', 'max:30', Rule::unique('teachers', 'nip')->ignore($teacher->id)],
            'nuptk' => ['nullable', 'string', 'max:30', Rule::unique('teachers', 'nuptk')->ignore($teacher->id)],
            'gender' => ['required', Rule::in(['L', 'P'])],
            'user_id' => ['nullable', 'exists:users,id', Rule::unique('teachers', 'user_id')->ignore($teacher->id)],
            'birth_place' => ['nullable', 'string', 'max:100'],
            'birth_date' => ['nullable', 'date'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:500'],
            'position' => ['nullable', 'string', 'max:100'],
            'employment_status' => ['required', Rule::in(['pns', 'pppk', 'honorer'])],
            'status' => ['required', Rule::in(['aktif', 'nonaktif'])],
        ]);

        $this->validateTeacherAccountIdentity($data, $teacher);

        $teacher->update($data);

        ActivityLogger::log('update', "Memperbarui data guru {$teacher->name}", $teacher, 'teachers');

        return redirect()->back()->with('success', 'Data guru berhasil diperbarui.');
    }

    public function destroy(Teacher $teacher)
    {
        $teacher->delete();

        ActivityLogger::log('delete', "Menghapus guru {$teacher->name}", null, 'teachers');

        return redirect()->back()->with('success', 'Data guru berhasil dihapus.');
    }

    /**
     * Ensure a linked login is the teacher's own guru account, not another user's account.
     * Provisioned account email local-parts are derived from NIP/NUPTK or the profile name.
     *
     * @param  array<string, mixed>  $data
     */
    private function validateTeacherAccountIdentity(array $data, ?Teacher $teacher = null): void
    {
        $userId = array_key_exists('user_id', $data)
            ? $data['user_id']
            : $teacher?->user_id;
        if ($userId === null || $userId === '') {
            return;
        }

        $user = User::query()->with('roles')->findOrFail($userId);
        if (! $user->hasRole('guru')) {
            throw ValidationException::withMessages([
                'user_id' => 'Akun yang ditautkan harus memiliki peran Guru.',
            ]);
        }

        $actualEmailName = $this->accountNameKey(strstr($user->email, '@', true) ?: '');
        $sameLinkedUser = $teacher !== null && (int) $teacher->user_id === (int) $user->id;
        $identifiers = [
            array_key_exists('nip', $data) ? $data['nip'] : $teacher?->nip,
            array_key_exists('nuptk', $data) ? $data['nuptk'] : $teacher?->nuptk,
        ];

        if ($sameLinkedUser) {
            $identifiers[] = $teacher->nip;
            $identifiers[] = $teacher->nuptk;
            $identifiers[] = $teacher->name;
        }

        if (collect($identifiers)->filter(fn ($value) => trim((string) $value) !== '')->isEmpty()) {
            $identifiers[] = $data['name'] ?? $teacher?->name;
        }

        $expectedEmailNames = collect($identifiers)
            ->filter(fn ($value) => trim((string) $value) !== '')
            ->map(fn ($value) => $this->accountNameKey((string) $value))
            ->filter()
            ->unique();

        if (! $expectedEmailNames->contains($actualEmailName)) {
            throw ValidationException::withMessages([
                'user_id' => 'Email akun harus memakai NIP/NUPTK atau nama yang sesuai dengan profil guru.',
            ]);
        }
    }

    private function accountNameKey(string $value): string
    {
        return mb_substr(trim((string) preg_replace(
            '/[^a-z0-9._-]+/i',
            '-',
            mb_strtolower(trim($value)),
        ), '-._'), 0, 200);
    }
}
