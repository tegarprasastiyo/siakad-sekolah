<?php

use App\Support\PermissionMigration;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * BK-01..03: catatan konseling (rahasia), master jenis pelanggaran, catatan kedisiplinan.
 */
return new class extends Migration
{
    private const PERMISSIONS = [
        'counseling.view' => ['counseling', 'Melihat Catatan Konseling', ['bk', 'kepala_sekolah']],
        'counseling.create' => ['counseling', 'Menambah Catatan Konseling', ['bk']],
        'counseling.update' => ['counseling', 'Mengubah Catatan Konseling', ['bk']],
        'counseling.delete' => ['counseling', 'Menghapus Catatan Konseling', ['bk']],
        'discipline.view' => ['discipline', 'Melihat Kedisiplinan', ['bk', 'kepala_sekolah', 'wali_kelas']],
        'discipline.create' => ['discipline', 'Menambah Kedisiplinan', ['bk', 'wali_kelas']],
        'discipline.update' => ['discipline', 'Mengubah Kedisiplinan', ['bk']],
        'discipline.delete' => ['discipline', 'Menghapus Kedisiplinan', ['bk']],
        'violation_types.view' => ['violation_types', 'Melihat Jenis Pelanggaran', ['bk', 'kepala_sekolah']],
        'violation_types.create' => ['violation_types', 'Menambah Jenis Pelanggaran', ['bk']],
        'violation_types.update' => ['violation_types', 'Mengubah Jenis Pelanggaran', ['bk']],
        'violation_types.delete' => ['violation_types', 'Menghapus Jenis Pelanggaran', ['bk']],
    ];

    public function up(): void
    {
        Schema::create('violation_types', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150)->unique();
            $table->enum('category', ['ringan', 'sedang', 'berat']);
            $table->unsignedSmallInteger('points');
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('disciplinary_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained()->cascadeOnDelete();
            $table->foreignId('academic_year_id')->constrained()->restrictOnDelete();
            $table->foreignId('violation_type_id')->constrained()->restrictOnDelete();
            // Salinan poin saat dicatat: mengubah master tidak mengubah riwayat.
            $table->unsignedSmallInteger('points');
            $table->date('occurred_on');
            $table->text('description')->nullable();
            $table->text('action_taken')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['student_id', 'academic_year_id']);
            $table->index('occurred_on');
        });

        Schema::create('counseling_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained()->cascadeOnDelete();
            $table->foreignId('academic_year_id')->constrained()->restrictOnDelete();
            $table->foreignId('counselor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->date('session_date');
            $table->enum('category', ['pribadi', 'sosial', 'belajar', 'karier']);
            $table->enum('status', ['terbuka', 'dipantau', 'selesai'])->default('terbuka');
            // Uraian dan tindak lanjut disimpan terenkripsi (cast "encrypted" di model).
            $table->text('summary');
            $table->text('follow_up')->nullable();
            $table->timestamps();

            $table->index(['student_id', 'session_date']);
            $table->index('status');
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE violation_types ADD CONSTRAINT chk_violation_types_points CHECK (points BETWEEN 1 AND 1000)');
            DB::statement('ALTER TABLE disciplinary_records ADD CONSTRAINT chk_disciplinary_records_points CHECK (points BETWEEN 1 AND 1000)');
        }

        PermissionMigration::grant(self::PERMISSIONS);

        // BK-04: guru BK membuat surat panggilan orang tua dari Surat Digital (hanya suratnya sendiri).
        PermissionMigration::grant([
            'letters.view' => ['letters', 'Melihat Surat Masuk/Keluar', ['bk']],
            'letters.create' => ['letters', 'Menambah Surat Masuk/Keluar', ['bk']],
        ]);
    }

    public function down(): void
    {
        $bkRoleId = DB::table('roles')->where('name', 'bk')->value('id');
        $letterIds = DB::table('permissions')->whereIn('name', ['letters.view', 'letters.create'])->pluck('id');
        DB::table('permission_role')->where('role_id', $bkRoleId)->whereIn('permission_id', $letterIds)->delete();

        PermissionMigration::revoke(array_keys(self::PERMISSIONS));

        Schema::dropIfExists('counseling_records');
        Schema::dropIfExists('disciplinary_records');
        Schema::dropIfExists('violation_types');
    }
};
