<?php

namespace App\Http\Controllers;

use App\Models\Role;
use App\Models\SchoolClass;
use App\Models\SchoolSetting;
use App\Models\Staff;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Support\InitialPassword;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Kartu login: daftar akun beserta surel & sandi bawaan, siap dicetak
 * (halaman khusus tanpa navigasi) atau diunduh sebagai CSV.
 */
class LoginCardController extends Controller
{
    private const PER_PAGE = 50;

    private const PROTECTED_ROLES = [
        'operator', 'kepala_sekolah', 'waka', 'admin_sistem',
        'ketua_yayasan', 'komite_sekolah', 'penjamin_mutu', 'waka_sarpras',
    ];

    /** @var array<string, array{label: string, order: int}> */
    private const GROUPS = [
        'guru' => ['label' => 'Guru', 'order' => 1],
        'tata_usaha' => ['label' => 'Tendik', 'order' => 2],
        'murid' => ['label' => 'Murid', 'order' => 3],
        'kepegawaian' => ['label' => 'Kepegawaian', 'order' => 4],
        'bkk' => ['label' => 'BKK', 'order' => 5],
        'pustakawan' => ['label' => 'Pustakawan', 'order' => 6],
    ];

    public function index(Request $request): Response
    {
        $filters = $this->filters($request);

        $users = $this->query($filters, $request->user())->paginate(self::PER_PAGE)->withQueryString();
        $profiles = $this->profiles($users->getCollection()->pluck('id')->all());
        $labels = $this->roleLabels();

        $users->through(fn (User $user): array => $this->card($user, $profiles, $labels));

        return Inertia::render('login-cards/index', [
            'cards' => $users,
            'filters' => $filters,
            'roles' => $this->roleOptions($request->user()),
        ]);
    }

    public function print(Request $request): Response
    {
        $filters = $this->filters($request);

        return Inertia::render('login-cards/print', [
            'cards' => $this->cards($filters, $request->user()),
            'filters' => $filters,
            'school' => $this->school(),
        ]);
    }

    /**
     * Reset sandi satu akun ke sandi awal acak baru (AUTH-03).
     * Operator tidak dapat me-reset akun pimpinan/admin; admin sistem hanya oleh admin sistem.
     */
    public function resetPassword(Request $request, User $user): RedirectResponse
    {
        $actor = $request->user();
        abort_if($actor === null, 403);

        $user->loadMissing('roles');
        $protected = $user->hasAnyRole(self::PROTECTED_ROLES);

        abort_if($protected && ! $actor->hasRole('admin_sistem'), 403);
        abort_if($user->is($actor), 422, 'Gunakan menu Pengaturan > Keamanan untuk mengganti sandi sendiri.');

        InitialPassword::assign($user);

        ActivityLogger::log('update', "Me-reset sandi akun {$user->email}", $user, 'users');

        return redirect()->back()->with('success', "Sandi {$user->name} di-reset. Cetak kartu login untuk sandi barunya.");
    }

    public function csv(Request $request): StreamedResponse
    {
        $cards = $this->cards($this->filters($request), $request->user());

        return response()->streamDownload(function () use ($cards): void {
            $handle = fopen('php://output', 'w');

            if ($handle === false) {
                return;
            }

            fwrite($handle, "\xEF\xBB\xBF");
            fputcsv($handle, ['Kelompok', 'Nama', 'Identitas', 'Kelas', 'Email', 'Sandi', 'Peran']);

            foreach ($cards as $card) {
                fputcsv($handle, [
                    $card['group'],
                    $card['name'],
                    $card['identifier'],
                    $card['class_name'],
                    $card['email'],
                    $card['password'] ?? '(sudah diganti pemilik)',
                    $card['role_label'],
                ]);
            }

            fclose($handle);
        }, 'kartu-login-'.date('Y-m-d').'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /**
     * @param  array{search: string, role: string}  $filters
     * @return array<int, array<string, mixed>>
     */
    private function cards(array $filters, User $actor): array
    {
        $users = $this->query($filters, $actor)->get();
        $profiles = $this->profiles($users->pluck('id')->all());
        $labels = $this->roleLabels();

        return $users
            ->map(fn (User $user): array => $this->card($user, $profiles, $labels))
            ->sortBy([
                ['group_order', 'asc'],
                ['class_name', 'asc'],
                ['name', 'asc'],
            ])
            ->values()
            ->all();
    }

    /**
     * @param  array{search: string, role: string}  $filters
     * @return Builder<User>
     */
    private function query(array $filters, User $actor): Builder
    {
        return User::query()
            ->with('roles')
            ->when(
                $actor->hasRole('operator'),
                fn (Builder $query) => $query->whereDoesntHave('roles', fn (Builder $inner) => $inner->whereIn('roles.name', self::PROTECTED_ROLES)),
            )
            ->when(
                $filters['search'] !== '',
                fn (Builder $query) => $query->where(fn (Builder $inner) => $inner
                    ->where('name', 'like', '%'.$filters['search'].'%')
                    ->orWhere('email', 'like', '%'.$filters['search'].'%')),
            )
            ->when(
                $filters['role'] !== '',
                fn (Builder $query) => $query->whereHas('roles', fn (Builder $inner) => $inner->where('name', $filters['role'])),
            )
            ->orderBy('name');
    }

    /**
     * @param  array{teachers: Collection<int|string, Teacher>, staffs: Collection<int|string, Staff>, students: Collection<int|string, Student>, classes: array<int|string, mixed>}  $profiles
     * @param  array<int|string, mixed>  $labels
     * @return array<string, mixed>
     */
    private function card(User $user, array $profiles, array $labels): array
    {
        $roleName = (string) ($user->roleNames()[0] ?? '');
        $group = $roleName !== '' ? (self::GROUPS[$roleName] ?? null) : null;

        $teacher = $profiles['teachers']->get($user->id);
        $staff = $profiles['staffs']->get($user->id);
        $student = $profiles['students']->get($user->id);

        $identifier = $teacher?->nip
            ?: $teacher?->nuptk
            ?: $staff?->nip
            ?: $student?->nis
            ?: $student?->nisn
            ?: '';

        $classValue = $student !== null && $student->class_id !== null
            ? ($profiles['classes'][$student->class_id] ?? null)
            : null;

        $label = $labels[$roleName] ?? null;
        $fallback = $roleName !== '' ? $roleName : 'Tanpa peran';

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            // Sandi awal hanya ada selama pemilik belum menggantinya (AUTH-02).
            'password' => $user->must_change_password ? $user->initial_password : null,
            'role' => $roleName,
            'role_label' => is_string($label) ? $label : $fallback,
            'group' => $group['label'] ?? 'Lainnya',
            'group_order' => $group['order'] ?? 9,
            'identifier' => (string) $identifier,
            'class_name' => is_string($classValue) ? $classValue : '',
        ];
    }

    /**
     * Peta data profil berdasarkan id pengguna.
     *
     * @param  array<int, int>  $userIds
     * @return array{teachers: Collection<int|string, Teacher>, staffs: Collection<int|string, Staff>, students: Collection<int|string, Student>, classes: array<int|string, mixed>}
     */
    private function profiles(array $userIds): array
    {
        if ($userIds === []) {
            return [
                'teachers' => new Collection,
                'staffs' => new Collection,
                'students' => new Collection,
                'classes' => [],
            ];
        }

        $teachers = Teacher::whereIn('user_id', $userIds)->get()->keyBy('user_id');
        $staffs = Staff::whereIn('user_id', $userIds)->get()->keyBy('user_id');
        $students = Student::whereIn('user_id', $userIds)->get()->keyBy('user_id');

        $classes = SchoolClass::whereIn('id', $students->pluck('class_id')->filter()->unique()->all())
            ->pluck('name', 'id')
            ->all();

        return [
            'teachers' => $teachers,
            'staffs' => $staffs,
            'students' => $students,
            'classes' => $classes,
        ];
    }

    /**
     * @return array<int|string, mixed>
     */
    private function roleLabels(): array
    {
        return Role::query()->pluck('label', 'name')->all();
    }

    /**
     * @return array{search: string, role: string}
     */
    private function filters(Request $request): array
    {
        return [
            'search' => trim((string) $request->query('search', '')),
            'role' => trim((string) $request->query('role', '')),
        ];
    }

    /**
     * @return array<int, array{name: string, label: string}>
     */
    private function roleOptions(User $actor): array
    {
        return Role::query()
            ->when($actor->hasRole('operator'), fn (Builder $query) => $query->whereNotIn('name', self::PROTECTED_ROLES))
            ->orderBy('label')
            ->get(['name', 'label'])
            ->map(fn (Role $role): array => ['name' => $role->name, 'label' => $role->label])
            ->all();
    }

    /**
     * @return array<string, string|null>
     */
    private function school(): array
    {
        $setting = SchoolSetting::current();

        return [
            'name' => $setting->school_name ?: 'Sekolah',
            'npsn' => $setting->npsn,
            'address' => $setting->address,
            'city' => $setting->city,
            'phone' => $setting->phone,
            'website' => $setting->website,
            'logo_url' => $setting->logo_path ? '/storage/'.$setting->logo_path : null,
        ];
    }
}
