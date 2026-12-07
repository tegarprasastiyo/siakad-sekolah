<?php

use App\Support\PermissionMigration;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Inventaris alat lab per jurusan: Kepala Jurusan (kajur) mengelola alat di lab jurusannya,
 * setiap unit alat punya kode + label QR, dan kekurangan alat diajukan sebagai pengajuan kebutuhan.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('majors', function (Blueprint $table) {
            $table->foreignId('head_teacher_id')->nullable()->after('description')->constrained('teachers')->nullOnDelete();
        });

        Schema::table('rooms', function (Blueprint $table) {
            $table->foreignId('major_id')->nullable()->after('type')->constrained()->nullOnDelete();
        });

        Schema::create('lab_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('room_id')->constrained()->restrictOnDelete();
            $table->string('name', 150);
            $table->string('specification', 255)->nullable();
            $table->string('unit', 30)->default('unit');
            // Jumlah unit layak pakai yang seharusnya tersedia (standar kebutuhan lab).
            $table->unsignedSmallInteger('required_quantity')->default(0);
            $table->string('notes', 500)->nullable();
            $table->timestamps();

            $table->unique(['room_id', 'name']);
        });

        Schema::create('lab_item_units', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lab_item_id')->constrained()->restrictOnDelete();
            $table->unsignedSmallInteger('sequence');
            $table->string('code', 40)->unique();
            $table->enum('condition', ['baik', 'rusak_ringan', 'rusak_berat', 'hilang'])->default('baik');
            $table->date('received_on');
            $table->string('source', 100)->nullable();
            $table->string('notes', 500)->nullable();
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['lab_item_id', 'sequence']);
            $table->index(['lab_item_id', 'condition']);
        });

        Schema::create('lab_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('room_id')->constrained()->restrictOnDelete();
            $table->foreignId('lab_item_id')->nullable()->constrained()->nullOnDelete();
            $table->string('item_name', 150);
            $table->string('specification', 255)->nullable();
            $table->unsignedSmallInteger('quantity');
            $table->string('unit', 30)->default('unit');
            $table->unsignedBigInteger('estimated_price')->nullable();
            $table->string('reason', 1000);
            $table->enum('status', ['diajukan', 'disetujui', 'ditolak', 'terpenuhi'])->default('diajukan');
            $table->foreignId('requested_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('decided_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('decision_note', 500)->nullable();
            $table->timestamp('decided_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at']);
            $table->index(['room_id', 'status']);
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE lab_item_units ADD CONSTRAINT lab_item_units_sequence_check CHECK (sequence >= 1)');
            DB::statement('ALTER TABLE lab_requests ADD CONSTRAINT lab_requests_quantity_check CHECK (quantity BETWEEN 1 AND 9999)');
            DB::statement("ALTER TABLE lab_requests ADD CONSTRAINT lab_requests_decided_check CHECK ((status = 'diajukan') = (decided_at IS NULL))");
        }

        $now = now();
        DB::table('roles')->updateOrInsert(
            ['name' => 'kajur'],
            ['label' => 'Kepala Jurusan', 'description' => 'Inventaris alat lab dan pengajuan kebutuhan lab jurusannya (diberikan otomatis saat ditunjuk sebagai kajur)', 'created_at' => $now, 'updated_at' => $now],
        );

        PermissionMigration::grant([
            'lab_inventory.view' => ['lab_inventory', 'Melihat Inventaris Alat Lab', ['kajur', 'waka', 'kepala_sekolah', 'operator']],
            'lab_inventory.manage' => ['lab_inventory', 'Mengelola Alat Lab & Mengajukan Kebutuhan', ['kajur', 'waka', 'operator']],
            'lab_requests.decide' => ['lab_inventory', 'Menyetujui/Menolak Pengajuan Kebutuhan Lab', ['waka', 'kepala_sekolah']],
        ]);
    }

    public function down(): void
    {
        PermissionMigration::revoke(['lab_inventory.view', 'lab_inventory.manage', 'lab_requests.decide']);
        DB::table('roles')->where('name', 'kajur')->delete();

        Schema::dropIfExists('lab_requests');
        Schema::dropIfExists('lab_item_units');
        Schema::dropIfExists('lab_items');

        Schema::table('rooms', function (Blueprint $table) {
            $table->dropConstrainedForeignId('major_id');
        });
        Schema::table('majors', function (Blueprint $table) {
            $table->dropConstrainedForeignId('head_teacher_id');
        });
    }
};
