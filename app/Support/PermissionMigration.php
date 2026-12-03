<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

/**
 * Dipakai migrasi data untuk menambah izin baru ke database yang sudah berjalan,
 * tanpa menjalankan ulang RolePermissionSeeder (yang men-sync dan bisa menimpa ubahan manual).
 */
final class PermissionMigration
{
    /**
     * @param  array<string, array{0: string, 1: string, 2: array<int, string>}>  $definitions  name => [module, label, roles]
     */
    public static function grant(array $definitions): void
    {
        foreach ($definitions as $name => [$module, $label, $roles]) {
            DB::table('permissions')->updateOrInsert(
                ['name' => $name],
                ['module' => $module, 'label' => $label, 'created_at' => now(), 'updated_at' => now()],
            );

            $permissionId = DB::table('permissions')->where('name', $name)->value('id');
            $roleIds = DB::table('roles')->whereIn('name', $roles)->pluck('id');

            foreach ($roleIds as $roleId) {
                DB::table('permission_role')->insertOrIgnore(['permission_id' => $permissionId, 'role_id' => $roleId]);
            }
        }
    }

    /** @param  array<int, string>  $names */
    public static function revoke(array $names): void
    {
        $ids = DB::table('permissions')->whereIn('name', $names)->pluck('id');
        DB::table('permission_role')->whereIn('permission_id', $ids)->delete();
        DB::table('permissions')->whereIn('id', $ids)->delete();
    }
}
