<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pmb_applications', function (Blueprint $table) {
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
        });

        $now = now();
        DB::table('permissions')->updateOrInsert(
            ['name' => 'pmb.assign'],
            [
                'module' => 'pmb',
                'label' => 'Menugaskan Penerimaan Murid Baru',
                'created_at' => $now,
                'updated_at' => $now,
            ],
        );

        $permissionId = DB::table('permissions')->where('name', 'pmb.assign')->value('id');
        $operatorId = DB::table('roles')->where('name', 'operator')->value('id');
        if ($permissionId !== null && $operatorId !== null) {
            DB::table('permission_role')->insertOrIgnore([
                'role_id' => $operatorId,
                'permission_id' => $permissionId,
            ]);
        }

        $tataUsahaId = DB::table('roles')->where('name', 'tata_usaha')->value('id');
        if ($tataUsahaId !== null) {
            $studentsViewId = DB::table('permissions')->where('name', 'students.view')->value('id');
            if ($studentsViewId !== null) {
                DB::table('permission_role')
                    ->where('role_id', $tataUsahaId)
                    ->where('permission_id', $studentsViewId)
                    ->delete();
            }

            DB::table('roles')->where('id', $tataUsahaId)->update([
                'description' => 'PMB yang ditugaskan dan surat yang dibuat sendiri',
                'updated_at' => $now,
            ]);
        }
    }

    public function down(): void
    {
        // Keep per-record ownership and do not restore broad student access.
    }
};
