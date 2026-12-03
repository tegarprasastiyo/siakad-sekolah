<?php

use App\Support\PermissionMigration;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * AK-03: presensi harian guru & tendik (masuk/pulang) dan rekap bulanan.
 * Jam diambil dari server, bukan dari perangkat pengguna. Satu baris per orang per hari.
 */
return new class extends Migration
{
    private const GTK_ROLES = [
        'kepala_sekolah', 'operator', 'guru', 'wali_kelas', 'bk', 'bendahara',
        'tata_usaha', 'kepegawaian', 'bkk', 'waka',
    ];

    public function up(): void
    {
        Schema::create('staff_attendances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->date('date');
            $table->time('check_in_at')->nullable();
            $table->time('check_out_at')->nullable();
            $table->enum('status', ['hadir', 'izin', 'sakit', 'dinas', 'alpha'])->default('hadir');
            $table->string('note', 255)->nullable();
            $table->enum('source', ['mandiri', 'petugas'])->default('mandiri');
            $table->string('ip_address', 45)->nullable();
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['user_id', 'date']);
            $table->index(['date', 'status']);
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE staff_attendances ADD CONSTRAINT chk_staff_attendances_times CHECK (check_out_at IS NULL OR check_in_at IS NULL OR check_out_at >= check_in_at)');
        }

        PermissionMigration::grant([
            'staff_attendance.self' => ['staff_attendance', 'Presensi Mandiri GTK', self::GTK_ROLES],
            'staff_attendance.view' => ['staff_attendance', 'Melihat Rekap Presensi GTK', ['kepegawaian', 'kepala_sekolah']],
            'staff_attendance.manage' => ['staff_attendance', 'Mencatat Izin/Sakit/Dinas GTK', ['kepegawaian']],
        ]);
    }

    public function down(): void
    {
        PermissionMigration::revoke(['staff_attendance.self', 'staff_attendance.view', 'staff_attendance.manage']);

        Schema::dropIfExists('staff_attendances');
    }
};
