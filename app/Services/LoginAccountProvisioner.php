<?php

namespace App\Services;

use App\Models\Staff;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use App\Support\InitialPassword;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Hash;

/**
 * Buatkan akun login untuk guru, tendik, dan murid yang belum punya akun.
 *
 * Format surel: <NIS/NIP/NUPTK>@sekolah.id (fallback: nama).
 * Tiap akun mendapat sandi awal acak (dicetak di kartu login) dan wajib
 * menggantinya saat login pertama; surel langsung dianggap terverifikasi.
 */
class LoginAccountProvisioner
{
    public const DOMAIN = 'sekolah.id';

    /**
     * Peta peran => jenis data sumber.
     *
     * @var array<string, string>
     */
    private const SOURCES = [
        'guru' => 'teacher',
        'tata_usaha' => 'staff',
        'murid' => 'student',
    ];

    /**
     * @return array{accounts_created: int, accounts_reused: int, already_linked: int, linked: int}
     */
    public function provision(?string $roleFilter = null): array
    {
        $result = [
            'accounts_created' => 0,
            'accounts_reused' => 0,
            'already_linked' => 0,
            'linked' => 0,
        ];

        foreach (self::SOURCES as $role => $kind) {
            if ($roleFilter !== null && $roleFilter !== $role) {
                continue;
            }

            $this->provisionGroup($this->query($kind), $role, $kind, $result);
        }

        return $result;
    }

    /**
     * @return array<int, string>
     */
    public static function roles(): array
    {
        return array_keys(self::SOURCES);
    }

    /**
     * @param  Builder<Staff>|Builder<Student>|Builder<Teacher>  $query
     * @param  array{accounts_created: int, accounts_reused: int, already_linked: int, linked: int}  $result
     */
    private function provisionGroup(Builder $query, string $role, string $kind, array &$result): void
    {
        foreach ($query->get() as $row) {
            if ($row->getAttribute('user_id') !== null) {
                $result['already_linked']++;

                continue;
            }

            $user = $this->resolveUser($row, $kind, $role, $result);

            $row->setAttribute('user_id', $user->id);
            $row->save();
            $result['linked']++;
        }
    }

    /**
     * @param  array{accounts_created: int, accounts_reused: int, already_linked: int, linked: int}  $result
     */
    private function resolveUser(Model $row, string $kind, string $role, array &$result, ?string $local = null): User
    {
        $local ??= $this->localPart($row, $kind, $role);

        $existing = User::where('email', $local.'@'.self::DOMAIN)->first();

        if ($existing) {
            if ($existing->getAttribute('email_verified_at') === null) {
                $existing->forceFill(['email_verified_at' => now()])->save();
            }

            if (! $existing->roles()->where('name', $role)->exists()) {
                $existing->assignRole($role);
            }

            $result['accounts_reused']++;

            return $existing;
        }

        $plain = InitialPassword::generate();
        $user = User::create([
            'name' => (string) $row->getAttribute('name'),
            'email' => $this->uniqueEmail($local),
            'password' => Hash::make($plain),
            'email_verified_at' => now(),
        ]);
        $user->forceFill(['must_change_password' => true, 'initial_password' => $plain])->save();
        $user->assignRole($role);
        $result['accounts_created']++;

        return $user;
    }

    /**
     * Akun untuk satu baris data (dipakai konversi PMB). $local menimpa bagian depan surel bawaan,
     * misalnya "wali-<NIS>" untuk akun orang tua.
     */
    public function accountFor(Model $row, string $role, ?string $local = null): User
    {
        $result = ['accounts_created' => 0, 'accounts_reused' => 0, 'already_linked' => 0, 'linked' => 0];

        return $this->resolveUser($row, self::SOURCES[$role] ?? 'student', $role, $result, $local);
    }

    private function localPart(Model $row, string $kind, string $role): string
    {
        $identifier = match ($kind) {
            'teacher' => (string) ($row->getAttribute('nip') ?: $row->getAttribute('nuptk') ?: $row->getAttribute('name')),
            'staff' => (string) ($row->getAttribute('nip') ?: $row->getAttribute('name')),
            default => (string) ($row->getAttribute('nis') ?: $row->getAttribute('nisn') ?: $row->getAttribute('name')),
        };

        $local = (string) preg_replace('/[^a-z0-9._-]+/i', '-', mb_strtolower(trim($identifier)));
        $local = trim($local, '-._');

        if ($local === '') {
            $local = $role.'-'.(string) $row->getKey();
        }

        return mb_substr($local, 0, 200);
    }

    private function uniqueEmail(string $local): string
    {
        $email = $local.'@'.self::DOMAIN;
        $counter = 1;

        while (User::where('email', $email)->exists()) {
            $counter++;
            $email = $local.'-'.$counter.'@'.self::DOMAIN;

            if ($counter > 9999) {
                break;
            }
        }

        return $email;
    }

    /**
     * @return Builder<Staff>|Builder<Student>|Builder<Teacher>
     */
    private function query(string $kind): Builder
    {
        $query = match ($kind) {
            'teacher' => Teacher::query()->whereNull('user_id'),
            'staff' => Staff::query()->whereNull('user_id'),
            default => Student::query()->whereNull('user_id'),
        };

        return $query->orderBy('id');
    }
}
