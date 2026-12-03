<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('school_letters', function (Blueprint $table) {
            $table->id();
            $table->string('type', 10)->index();
            $table->string('agenda_number', 50)->nullable();
            $table->string('letter_number', 100)->nullable();
            $table->date('letter_date');
            $table->date('received_sent_date')->nullable();
            $table->string('counterparty');
            $table->string('subject');
            $table->string('status', 20)->default('baru');
            $table->text('notes')->nullable();
            $table->string('attachment_path')->nullable();
            $table->string('attachment_name')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['type', 'letter_date']);
            $table->index(['type', 'status']);
        });

        $now = now();
        foreach (['view' => 'Melihat', 'create' => 'Menambah', 'update' => 'Mengubah', 'delete' => 'Menghapus'] as $action => $label) {
            DB::table('permissions')->insertOrIgnore([
                'name' => "letters.{$action}",
                'module' => 'letters',
                'label' => "{$label} Surat Masuk/Keluar",
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        $permissionIds = DB::table('permissions')->whereIn('name', [
            'letters.view', 'letters.create', 'letters.update', 'letters.delete',
        ])->pluck('id');
        $roleIds = DB::table('roles')->whereIn('name', ['operator', 'tata_usaha', 'admin_sistem'])->pluck('id');

        foreach ($roleIds as $roleId) {
            foreach ($permissionIds as $permissionId) {
                DB::table('permission_role')->insertOrIgnore([
                    'permission_id' => $permissionId,
                    'role_id' => $roleId,
                ]);
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('school_letters');
        $permissionIds = DB::table('permissions')->whereIn('name', [
            'letters.view', 'letters.create', 'letters.update', 'letters.delete',
        ])->pluck('id');
        DB::table('permission_role')->whereIn('permission_id', $permissionIds)->delete();
        DB::table('permissions')->whereIn('id', $permissionIds)->delete();
    }
};
