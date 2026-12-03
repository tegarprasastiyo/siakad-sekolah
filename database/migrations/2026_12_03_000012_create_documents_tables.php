<?php

use App\Support\PermissionMigration;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Pusat dokumen (P2): unggah, pratinjau, unduh dokumen sekolah. Setiap dokumen
 * punya audiens: semua GTK, semua pengguna, atau peran tertentu.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('documents', function (Blueprint $table) {
            $table->id();
            $table->string('title', 200);
            $table->enum('category', ['kurikulum', 'sk', 'sop', 'peraturan', 'administrasi', 'keuangan', 'kesiswaan', 'lainnya']);
            $table->string('description', 1000)->nullable();
            $table->enum('audience', ['gtk', 'semua', 'peran'])->default('gtk');
            $table->string('file_path');
            $table->string('original_name');
            $table->string('mime_type', 120);
            $table->unsignedInteger('size');
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['category', 'created_at']);
        });

        Schema::create('document_role', function (Blueprint $table) {
            $table->foreignId('document_id')->constrained()->cascadeOnDelete();
            $table->foreignId('role_id')->constrained()->cascadeOnDelete();
            $table->primary(['document_id', 'role_id']);
            $table->index('role_id');
        });

        PermissionMigration::grant([
            'documents.view' => ['documents', 'Melihat Pusat Dokumen', [
                'kepala_sekolah', 'operator', 'guru', 'wali_kelas', 'bk', 'bendahara', 'tata_usaha',
                'waka', 'kepegawaian', 'bkk', 'murid', 'orang_tua',
            ]],
            'documents.manage' => ['documents', 'Mengelola Pusat Dokumen', ['operator', 'tata_usaha', 'kepala_sekolah', 'waka']],
        ]);
    }

    public function down(): void
    {
        PermissionMigration::revoke(['documents.view', 'documents.manage']);

        Schema::dropIfExists('document_role');
        Schema::dropIfExists('documents');
    }
};
