<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private const REVOKED_PERMISSIONS = [
        'teachers.view', 'staff.view', 'classes.view', 'majors.view',
        'subjects.view', 'academic_years.view', 'schedules.view',
        'users.view', 'login_cards.view',
    ];

    public function up(): void
    {
        $now = now();
        $labels = [
            'view' => 'Melihat Format Surat',
            'create' => 'Menambah Format Surat',
            'update' => 'Mengubah Format Surat',
            'delete' => 'Menghapus Format Surat',
        ];
        foreach (['view', 'create', 'update', 'delete'] as $action) {
            DB::table('permissions')->updateOrInsert(
                ['name' => "letter_templates.{$action}"],
                [
                    'module' => 'letter_templates',
                    'label' => $labels[$action],
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
            );
        }

        $tataUsahaId = DB::table('roles')->where('name', 'tata_usaha')->value('id');
        if ($tataUsahaId !== null) {
            $revokedIds = DB::table('permissions')->whereIn('name', self::REVOKED_PERMISSIONS)->pluck('id');
            DB::table('permission_role')
                ->where('role_id', $tataUsahaId)
                ->whereIn('permission_id', $revokedIds)
                ->delete();

            $templatePermissionIds = DB::table('permissions')
                ->where('module', 'letter_templates')
                ->pluck('id');
            DB::table('permission_role')
                ->where('role_id', $tataUsahaId)
                ->whereIn('permission_id', $templatePermissionIds)
                ->delete();

            $templateViewId = DB::table('permissions')->where('name', 'letter_templates.view')->value('id');
            if ($templateViewId !== null) {
                DB::table('permission_role')->insertOrIgnore([
                    'role_id' => $tataUsahaId,
                    'permission_id' => $templateViewId,
                ]);
            }

            DB::table('roles')->where('id', $tataUsahaId)->update([
                'description' => 'PMB tahun ajaran aktif dan surat yang dibuat sendiri',
                'updated_at' => $now,
            ]);
        }

        $operatorId = DB::table('roles')->where('name', 'operator')->value('id');
        if ($operatorId !== null) {
            $templatePermissionIds = DB::table('permissions')
                ->where('module', 'letter_templates')
                ->pluck('id');

            foreach ($templatePermissionIds as $permissionId) {
                DB::table('permission_role')->insertOrIgnore([
                    'role_id' => $operatorId,
                    'permission_id' => $permissionId,
                ]);
            }
        }
    }

    public function down(): void
    {
        // Keep the narrower access model; restoring broad profile access is unsafe.
    }
};
