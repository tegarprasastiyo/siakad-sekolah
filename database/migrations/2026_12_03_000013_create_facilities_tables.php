<?php

use App\Support\PermissionMigration;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Sarpras (P2): ruang, inventaris, dan laporan kerusakan dari GTK beserta status perbaikannya.
 */
return new class extends Migration
{
    private const CONDITIONS = ['baik', 'rusak_ringan', 'rusak_berat'];

    public function up(): void
    {
        Schema::create('rooms', function (Blueprint $table) {
            $table->id();
            $table->string('code', 20)->unique();
            $table->string('name', 100);
            $table->enum('type', ['kelas', 'lab', 'bengkel', 'kantor', 'perpustakaan', 'aula', 'ibadah', 'gudang', 'lainnya']);
            $table->string('building', 100)->nullable();
            $table->unsignedSmallInteger('capacity')->nullable();
            $table->enum('condition', self::CONDITIONS)->default('baik');
            $table->string('notes', 500)->nullable();
            $table->timestamps();
        });

        Schema::create('inventories', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('name', 150);
            $table->enum('category', ['elektronik', 'mebel', 'alat_praktik', 'olahraga', 'buku', 'kendaraan', 'lainnya']);
            $table->foreignId('room_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedSmallInteger('quantity')->default(1);
            $table->enum('condition', self::CONDITIONS)->default('baik');
            $table->unsignedSmallInteger('acquired_year')->nullable();
            $table->string('funding_source', 100)->nullable();
            $table->string('notes', 500)->nullable();
            $table->timestamps();

            $table->index(['category', 'name']);
            $table->index('condition');
        });

        Schema::create('damage_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('reported_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('room_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('inventory_id')->nullable()->constrained()->nullOnDelete();
            $table->string('description', 1000);
            $table->enum('severity', ['ringan', 'sedang', 'berat']);
            $table->enum('status', ['dilaporkan', 'diproses', 'selesai', 'ditolak'])->default('dilaporkan');
            $table->foreignId('handled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('resolution_note', 1000)->nullable();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at']);
            $table->index(['reported_by', 'created_at']);
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE rooms ADD CONSTRAINT rooms_capacity_check CHECK (capacity IS NULL OR capacity BETWEEN 1 AND 2000)');
            DB::statement('ALTER TABLE inventories ADD CONSTRAINT inventories_year_check CHECK (acquired_year IS NULL OR acquired_year BETWEEN 1950 AND 2100)');
            // Laporan baru wajib menunjuk ruang atau barang; FK boleh menjadi NULL kemudian bila datanya dihapus.
            DB::statement("ALTER TABLE damage_reports ADD CONSTRAINT damage_reports_resolved_check CHECK ((status IN ('selesai','ditolak')) = (resolved_at IS NOT NULL))");
        }

        PermissionMigration::grant([
            'facilities.view' => ['facilities', 'Melihat Data Sarpras', ['kepala_sekolah', 'waka', 'operator']],
            'facilities.manage' => ['facilities', 'Mengelola Sarpras & Memproses Laporan Kerusakan', ['waka', 'operator']],
            'damage_reports.create' => ['facilities', 'Melaporkan Kerusakan Sarpras', [
                'kepala_sekolah', 'operator', 'guru', 'wali_kelas', 'bk', 'bendahara',
                'tata_usaha', 'kepegawaian', 'bkk', 'waka',
            ]],
        ]);
    }

    public function down(): void
    {
        PermissionMigration::revoke(['facilities.view', 'facilities.manage', 'damage_reports.create']);

        Schema::dropIfExists('damage_reports');
        Schema::dropIfExists('inventories');
        Schema::dropIfExists('rooms');
    }
};
