<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /** @var array<string, array{module: string, label: string, roles: array<int, string>}> */
    private const PERMISSIONS = [
        'parent_portal.view' => ['module' => 'parent_portal', 'label' => 'Melihat Portal Orang Tua', 'roles' => ['orang_tua']],
    ];

    public function up(): void
    {
        foreach (self::PERMISSIONS as $name => $definition) {
            DB::table('permissions')->updateOrInsert(
                ['name' => $name],
                ['module' => $definition['module'], 'label' => $definition['label'], 'updated_at' => now(), 'created_at' => now()],
            );

            $permissionId = DB::table('permissions')->where('name', $name)->value('id');

            foreach ($definition['roles'] as $roleName) {
                $roleId = DB::table('roles')->where('name', $roleName)->value('id');

                if ($roleId !== null) {
                    DB::table('permission_role')->insertOrIgnore(['permission_id' => $permissionId, 'role_id' => $roleId]);
                }
            }
        }
    }

    public function down(): void
    {
        $ids = DB::table('permissions')->whereIn('name', array_keys(self::PERMISSIONS))->pluck('id');
        DB::table('permission_role')->whereIn('permission_id', $ids)->delete();
        DB::table('permissions')->whereIn('id', $ids)->delete();
    }
};
