<?php

use App\Support\PermissionMigration;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * WK-01..04: rekap wali kelas & catatan siswa.
 * AK-01: bobot komponen nilai dan KKM per mapel per tahun ajaran (dipakai rapor dan daftar siswa berisiko).
 */
return new class extends Migration
{
    private const PERMISSIONS = [
        'homeroom.view' => ['homeroom', 'Melihat Rekap Wali Kelas', ['wali_kelas', 'kepala_sekolah']],
        'homeroom.message' => ['homeroom', 'Mengirim Pesan Massal ke Orang Tua Kelas', ['wali_kelas']],
        'student_notes.view' => ['student_notes', 'Melihat Catatan Siswa', ['wali_kelas', 'bk', 'kepala_sekolah']],
        'student_notes.create' => ['student_notes', 'Menambah Catatan Siswa', ['wali_kelas']],
        'student_notes.update' => ['student_notes', 'Mengubah Catatan Siswa', ['wali_kelas']],
        'student_notes.delete' => ['student_notes', 'Menghapus Catatan Siswa', ['wali_kelas']],
        'grade_weights.view' => ['grade_weights', 'Melihat Bobot Nilai & KKM', ['guru', 'waka', 'kepala_sekolah', 'wali_kelas']],
        'grade_weights.update' => ['grade_weights', 'Mengatur Bobot Nilai & KKM', ['guru', 'waka']],
    ];

    public function up(): void
    {
        Schema::create('student_notes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained()->cascadeOnDelete();
            $table->foreignId('academic_year_id')->constrained()->restrictOnDelete();
            $table->foreignId('author_id')->nullable()->constrained('users')->nullOnDelete();
            $table->enum('category', ['prestasi', 'perilaku', 'komunikasi']);
            $table->date('noted_on');
            $table->text('note');
            $table->timestamps();

            $table->index(['student_id', 'noted_on']);
        });

        Schema::create('grade_weights', function (Blueprint $table) {
            $table->id();
            $table->foreignId('subject_id')->constrained()->cascadeOnDelete();
            $table->foreignId('academic_year_id')->constrained()->cascadeOnDelete();
            // Persen per jenis nilai (grades.type); jumlahnya harus 100.
            $table->unsignedTinyInteger('harian')->default(0);
            $table->unsignedTinyInteger('tugas')->default(0);
            $table->unsignedTinyInteger('uts')->default(0);
            $table->unsignedTinyInteger('uas')->default(0);
            $table->unsignedTinyInteger('praktek')->default(0);
            $table->unsignedTinyInteger('kkm')->default(75);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['subject_id', 'academic_year_id']);
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE grade_weights ADD CONSTRAINT chk_grade_weights_total CHECK (harian + tugas + uts + uas + praktek = 100)');
            DB::statement('ALTER TABLE grade_weights ADD CONSTRAINT chk_grade_weights_kkm CHECK (kkm BETWEEN 0 AND 100)');
        }

        PermissionMigration::grant(self::PERMISSIONS);
    }

    public function down(): void
    {
        PermissionMigration::revoke(array_keys(self::PERMISSIONS));

        Schema::dropIfExists('grade_weights');
        Schema::dropIfExists('student_notes');
    }
};
