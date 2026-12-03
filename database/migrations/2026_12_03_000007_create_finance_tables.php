<?php

use App\Support\PermissionMigration;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * KEU-01..06: jenis biaya, tagihan per siswa, pembayaran (tunai atau transfer dengan bukti),
 * verifikasi bendahara, kwitansi, laporan. Uang disimpan sebagai rupiah utuh (BIGINT), bukan float.
 * Tagihan dan pembayaran tidak pernah dihapus: tagihan dibatalkan, pembayaran ditolak.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('fee_types', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120)->unique();
            $table->enum('billing_cycle', ['bulanan', 'semester', 'tahunan', 'sekali']);
            $table->unsignedBigInteger('amount');
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('invoices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained()->restrictOnDelete();
            $table->foreignId('fee_type_id')->constrained()->restrictOnDelete();
            $table->foreignId('academic_year_id')->nullable()->constrained()->nullOnDelete();
            $table->string('title', 150);
            // Kunci idempoten pembuatan massal: satu tagihan per siswa, jenis biaya, dan periode.
            $table->string('period', 20)->default('');
            $table->unsignedBigInteger('amount');
            $table->unsignedBigInteger('discount')->default(0);
            $table->string('discount_reason', 255)->nullable();
            $table->unsignedBigInteger('paid_amount')->default(0);
            $table->date('due_date');
            $table->enum('status', ['belum', 'sebagian', 'lunas', 'batal'])->default('belum');
            $table->string('cancelled_reason', 255)->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['student_id', 'fee_type_id', 'period']);
            $table->index(['status', 'due_date']);
        });

        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('invoice_id')->constrained()->restrictOnDelete();
            $table->unsignedBigInteger('amount');
            $table->enum('method', ['tunai', 'transfer']);
            $table->date('paid_on');
            $table->enum('status', ['menunggu', 'diterima', 'ditolak'])->default('menunggu');
            $table->string('proof_path')->nullable();
            $table->string('payer_note', 255)->nullable();
            $table->string('rejection_reason', 255)->nullable();
            $table->foreignId('submitted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at']);
            $table->index(['invoice_id', 'status']);
            $table->index(['status', 'paid_on']);
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE fee_types ADD CONSTRAINT chk_fee_types_amount CHECK (amount > 0)');
            DB::statement('ALTER TABLE invoices ADD CONSTRAINT chk_invoices_amount CHECK (amount > 0)');
            DB::statement('ALTER TABLE invoices ADD CONSTRAINT chk_invoices_balance CHECK (discount + paid_amount <= amount)');
            DB::statement('ALTER TABLE payments ADD CONSTRAINT chk_payments_amount CHECK (amount > 0)');
        }

        PermissionMigration::grant([
            'fee_types.view' => ['fee_types', 'Melihat Jenis Biaya', ['bendahara', 'kepala_sekolah']],
            'fee_types.create' => ['fee_types', 'Menambah Jenis Biaya', ['bendahara']],
            'fee_types.update' => ['fee_types', 'Mengubah Jenis Biaya', ['bendahara']],
            'fee_types.delete' => ['fee_types', 'Menghapus Jenis Biaya', ['bendahara']],
            'invoices.view' => ['invoices', 'Melihat Tagihan Siswa', ['bendahara', 'kepala_sekolah']],
            'invoices.create' => ['invoices', 'Membuat Tagihan Siswa', ['bendahara']],
            'invoices.update' => ['invoices', 'Mengubah Potongan & Membatalkan Tagihan', ['bendahara']],
            'payments.view' => ['payments', 'Melihat Pembayaran', ['bendahara', 'kepala_sekolah']],
            'payments.create' => ['payments', 'Mencatat Pembayaran Tunai', ['bendahara']],
            'payments.verify' => ['payments', 'Memverifikasi Bukti Transfer', ['bendahara']],
            'finance_reports.view' => ['finance_reports', 'Melihat Laporan Keuangan', ['bendahara', 'kepala_sekolah']],
        ]);

        DB::table('roles')->where('name', 'bendahara')->update([
            'description' => 'Keuangan: jenis biaya, tagihan, verifikasi pembayaran, kwitansi, dan laporan',
        ]);
    }

    public function down(): void
    {
        PermissionMigration::revoke([
            'fee_types.view', 'fee_types.create', 'fee_types.update', 'fee_types.delete',
            'invoices.view', 'invoices.create', 'invoices.update',
            'payments.view', 'payments.create', 'payments.verify', 'finance_reports.view',
        ]);

        Schema::dropIfExists('payments');
        Schema::dropIfExists('invoices');
        Schema::dropIfExists('fee_types');
    }
};
