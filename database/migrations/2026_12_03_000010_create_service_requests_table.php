<?php

use App\Support\PermissionMigration;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * LS-01..04: pengajuan layanan siswa (surat keterangan aktif, legalisir, izin, lainnya)
 * dari portal murid/orang tua, diproses TU memakai Surat Digital, dengan QR verifikasi.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('service_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained()->restrictOnDelete();
            $table->foreignId('requested_by')->nullable()->constrained('users')->nullOnDelete();
            $table->enum('type', ['keterangan_aktif', 'legalisir', 'izin', 'lainnya']);
            $table->string('purpose', 500);
            $table->text('details')->nullable();
            $table->enum('status', ['diajukan', 'diproses', 'selesai', 'ditolak'])->default('diajukan');
            $table->string('response_note', 500)->nullable();
            $table->foreignId('school_letter_id')->nullable()->constrained('school_letters')->nullOnDelete();
            $table->foreignId('handled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('processed_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at']);
            $table->index(['student_id', 'type', 'status']);
        });

        PermissionMigration::grant([
            'service_requests.create' => ['service_requests', 'Mengajukan Layanan Siswa', ['murid', 'orang_tua']],
            'service_requests.process' => ['service_requests', 'Memproses Layanan Siswa', ['tata_usaha', 'operator']],
        ]);
    }

    public function down(): void
    {
        PermissionMigration::revoke(['service_requests.create', 'service_requests.process']);

        Schema::dropIfExists('service_requests');
    }
};
