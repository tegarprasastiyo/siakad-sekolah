<?php

use App\Support\PermissionMigration;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * KAL-01..03: agenda sekolah dengan audiens seperti pengumuman; hari libur menolak input presensi.
 */
return new class extends Migration
{
    private const MANAGERS = ['operator', 'kepala_sekolah', 'waka'];

    private const ALL_ROLES = [
        'kepala_sekolah', 'operator', 'guru', 'murid', 'orang_tua', 'wali_kelas', 'bk',
        'bendahara', 'tata_usaha', 'kepegawaian', 'bkk', 'waka', 'admin_sistem',
    ];

    public function up(): void
    {
        Schema::create('calendar_events', function (Blueprint $table) {
            $table->id();
            $table->string('title', 150);
            $table->text('description')->nullable();
            $table->enum('category', ['libur', 'ujian', 'rapat', 'kegiatan', 'lainnya']);
            $table->date('start_date');
            $table->date('end_date');
            $table->enum('audience_type', ['all', 'role', 'class'])->default('all');
            $table->foreignId('role_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('class_id')->nullable()->constrained('classes')->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['start_date', 'end_date']);
            $table->index('category');
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE calendar_events ADD CONSTRAINT chk_calendar_events_range CHECK (end_date >= start_date)');
        }

        PermissionMigration::grant([
            'calendar.view' => ['calendar', 'Melihat Kalender Akademik', self::ALL_ROLES],
            'calendar.create' => ['calendar', 'Menambah Agenda Kalender', self::MANAGERS],
            'calendar.update' => ['calendar', 'Mengubah Agenda Kalender', self::MANAGERS],
            'calendar.delete' => ['calendar', 'Menghapus Agenda Kalender', self::MANAGERS],
        ]);
    }

    public function down(): void
    {
        PermissionMigration::revoke(['calendar.view', 'calendar.create', 'calendar.update', 'calendar.delete']);

        Schema::dropIfExists('calendar_events');
    }
};
