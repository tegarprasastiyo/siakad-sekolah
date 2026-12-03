<?php

use App\Support\PermissionMigration;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * AK-01/AK-02: rapor per siswa per tahun ajaran (semester). Nilai disalin saat draf dibuat,
 * dikunci saat finalisasi, dan hanya dapat dibuka kembali oleh Waka Kurikulum.
 * MD-03: kenaikan kelas & kelulusan massal.
 */
return new class extends Migration
{
    private const PERMISSIONS = [
        'report_cards.view' => ['report_cards', 'Melihat Rapor', ['wali_kelas', 'kepala_sekolah', 'waka', 'operator']],
        'report_cards.update' => ['report_cards', 'Menyusun & Memfinalisasi Rapor', ['wali_kelas']],
        'report_cards.unlock' => ['report_cards', 'Membuka Kunci Rapor', ['waka']],
        'promotions.process' => ['promotions', 'Memproses Kenaikan Kelas & Kelulusan', ['operator']],
    ];

    public function up(): void
    {
        Schema::create('report_cards', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained()->cascadeOnDelete();
            $table->foreignId('academic_year_id')->constrained()->restrictOnDelete();
            $table->foreignId('class_id')->nullable()->constrained('classes')->nullOnDelete();
            $table->enum('status', ['draft', 'final'])->default('draft');
            $table->text('homeroom_note')->nullable();
            $table->unsignedSmallInteger('sakit')->default(0);
            $table->unsignedSmallInteger('izin')->default(0);
            $table->unsignedSmallInteger('alpha')->default(0);
            $table->foreignId('finalized_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('finalized_at')->nullable();
            $table->timestamps();

            $table->unique(['student_id', 'academic_year_id']);
            $table->index(['class_id', 'academic_year_id']);
            $table->index('status');
        });

        Schema::create('report_card_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('report_card_id')->constrained()->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained()->restrictOnDelete();
            $table->decimal('final_score', 5, 2);
            $table->unsignedTinyInteger('kkm');
            $table->enum('predicate', ['A', 'B', 'C', 'D']);
            $table->text('description');
            $table->timestamps();

            $table->unique(['report_card_id', 'subject_id']);
            $table->index('subject_id');
        });

        PermissionMigration::grant(self::PERMISSIONS);
    }

    public function down(): void
    {
        PermissionMigration::revoke(array_keys(self::PERMISSIONS));

        Schema::dropIfExists('report_card_items');
        Schema::dropIfExists('report_cards');
    }
};
