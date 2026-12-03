<?php

namespace Tests\Concerns;

use App\Models\Permission;
use App\Models\Role;
use Database\Seeders\RolePermissionSeeder;

/**
 * Peran uji yang memegang semua permission. Sejak migrasi 2026_11_27,
 * admin_sistem tidak lagi mem-bypass permission, jadi tes "pengguna berwenang"
 * memakai peran ini alih-alih admin_sistem.
 */
trait CreatesSuperuser
{
    protected function superuserRole(): Role
    {
        $this->seed(RolePermissionSeeder::class);

        $role = Role::firstOrCreate(['name' => 'test_superuser'], ['label' => 'Superuser Uji']);
        $role->permissions()->sync(Permission::pluck('id'));

        return $role;
    }
}
