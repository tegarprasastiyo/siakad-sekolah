<?php

use App\Support\PermissionMigration;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * PMB-01: pendaftar diterima dikonversi menjadi siswa + akun murid + akun orang tua.
 * student_id unik: satu pendaftaran hanya bisa dikonversi sekali.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pmb_applications', function (Blueprint $table) {
            $table->foreignId('student_id')->nullable()->unique()->after('assigned_to')->constrained()->nullOnDelete();
            $table->timestamp('converted_at')->nullable()->after('student_id');
        });

        PermissionMigration::grant([
            'pmb.convert' => ['pmb', 'Menjadikan Pendaftar Diterima sebagai Siswa', ['operator']],
        ]);
    }

    public function down(): void
    {
        PermissionMigration::revoke(['pmb.convert']);

        Schema::table('pmb_applications', function (Blueprint $table) {
            $table->dropConstrainedForeignId('student_id');
            $table->dropColumn('converted_at');
        });
    }
};
