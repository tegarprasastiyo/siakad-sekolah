<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $roleId = DB::table('roles')->where('name', 'admin_sistem')->value('id');

        if ($roleId === null) {
            return;
        }

        $permissionIds = DB::table('permissions')
            ->whereIn('name', ['settings.view', 'settings.update', 'logs.view'])
            ->pluck('id');

        DB::table('permission_role')->where('role_id', $roleId)->delete();

        foreach ($permissionIds as $permissionId) {
            DB::table('permission_role')->insert([
                'role_id' => $roleId,
                'permission_id' => $permissionId,
            ]);
        }
    }

    public function down(): void
    {
        // Intentionally do not restore the previous broad permission grants.
    }
};
