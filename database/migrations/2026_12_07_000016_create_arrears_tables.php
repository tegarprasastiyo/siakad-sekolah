<?php

use App\Support\PermissionMigration;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Tunggakan (permintaan staf keuangan): rekap per siswa, pengingat manual ke siswa & orang tua,
 * dan surat pemberitahuan tunggakan bernomor yang isinya dibekukan saat terbit.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('arrears_letters', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained()->restrictOnDelete();
            $table->unsignedSmallInteger('year');
            $table->unsignedInteger('sequence');
            $table->string('number', 60)->unique();
            $table->date('issued_on');
            $table->date('pay_by');
            $table->unsignedBigInteger('total_outstanding');
            // Rincian tagihan saat surat terbit: surat tidak berubah walau tagihan dibayar kemudian.
            $table->json('items');
            $table->foreignId('issued_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['year', 'sequence']);
            $table->index(['student_id', 'issued_on']);
        });

        Schema::create('arrears_reminders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained()->cascadeOnDelete();
            $table->foreignId('sent_by')->nullable()->constrained('users')->nullOnDelete();
            $table->unsignedBigInteger('total_outstanding');
            $table->unsignedSmallInteger('recipients');
            $table->timestamp('created_at')->useCurrent();

            $table->index(['student_id', 'created_at']);
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE arrears_letters ADD CONSTRAINT arrears_letters_total_check CHECK (total_outstanding > 0)');
            DB::statement('ALTER TABLE arrears_letters ADD CONSTRAINT arrears_letters_pay_by_check CHECK (pay_by >= issued_on)');
            DB::statement('ALTER TABLE arrears_letters ADD CONSTRAINT arrears_letters_sequence_check CHECK (sequence >= 1)');
        }

        PermissionMigration::grant([
            'arrears.view' => ['arrears', 'Melihat Rekap Tunggakan Siswa', ['bendahara', 'kepala_sekolah']],
            'arrears.manage' => ['arrears', 'Mengirim Pengingat & Menerbitkan Surat Tunggakan', ['bendahara']],
        ]);
    }

    public function down(): void
    {
        PermissionMigration::revoke(['arrears.view', 'arrears.manage']);

        Schema::dropIfExists('arrears_reminders');
        Schema::dropIfExists('arrears_letters');
    }
};
