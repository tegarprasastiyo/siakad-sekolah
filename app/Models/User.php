<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property bool $must_change_password
 * @property string|null $initial_password
 * @property Carbon|null $last_login_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'email', 'password', 'email_verified_at'])]
#[Hidden(['password', 'initial_password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'must_change_password' => 'boolean',
            'initial_password' => 'encrypted',
            'last_login_at' => 'datetime',
            /* @chisel-2fa */
            'two_factor_confirmed_at' => 'datetime',
            /* @end-chisel-2fa */
        ];
    }

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class);
    }

    public function teacher()
    {
        return $this->hasOne(Teacher::class);
    }

    public function student()
    {
        return $this->hasOne(Student::class);
    }

    public function staff()
    {
        return $this->hasOne(Staff::class);
    }

    public function guardian()
    {
        return $this->hasOne(Guardian::class);
    }

    /** Nomor WhatsApp penerima notifikasi: nomor HP wali (orang tua) yang tercatat di data wali. */
    public function routeNotificationForWhatsApp(): ?string
    {
        return $this->guardian?->phone;
    }

    public function permissions(): Collection
    {
        return Permission::whereIn('permissions.id', function ($query) {
            $query->select('permission_role.permission_id')
                ->from('permission_role')
                ->whereIn('permission_role.role_id', function ($sub) {
                    $sub->select('role_user.role_id')
                        ->from('role_user')
                        ->where('role_user.user_id', $this->id);
                });
        })->get();
    }

    public function hasRole(string $role): bool
    {
        return $this->roles->contains('name', $role);
    }

    public function hasAnyRole(array $roles): bool
    {
        foreach ($roles as $role) {
            if ($this->hasRole($role)) {
                return true;
            }
        }

        return false;
    }

    public function hasPermissionTo(string $permission): bool
    {
        return $this->permissions()->contains('name', $permission);
    }

    public function assignRole(string $role): void
    {
        $model = Role::where('name', $role)->firstOrFail();

        $this->roles()->syncWithoutDetaching($model->id);
    }

    public function roleNames(): array
    {
        return $this->roles->pluck('name')->values()->all();
    }

    public function permissionNames(): array
    {
        return $this->permissions()->pluck('name')->unique()->values()->all();
    }
}
