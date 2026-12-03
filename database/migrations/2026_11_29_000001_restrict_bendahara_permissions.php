<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $role = DB::table('roles')->where('name', 'bendahara')->first();

        if ($role === null) {
            return;
        }

        $permissionIds = DB::table('permissions')
            ->whereIn('name', ['students.view', 'classes.view'])
            ->pluck('id');

        DB::table('permission_role')
            ->where('role_id', $role->id)
            ->whereIn('permission_id', $permissionIds)
            ->delete();

        DB::table('roles')
            ->where('id', $role->id)
            ->update(['description' => 'Pengumuman dan komunikasi; modul transaksi keuangan belum tersedia']);
    }

    public function down(): void
    {
        // Keep student and class access revoked; restoring it would be unsafe.
    }
};
