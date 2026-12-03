<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * KU-09: pembayaran online lewat Midtrans Snap (VA bank, QRIS, e-wallet).
 * Satu baris per pesanan ke Midtrans; pembayaran baru tercatat di ledger setelah notifikasi
 * settlement yang tanda tangannya valid.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->enum('method', ['tunai', 'transfer', 'online'])->change();
        });

        Schema::create('online_payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('invoice_id')->constrained()->restrictOnDelete();
            $table->string('order_id', 50)->unique();
            $table->unsignedBigInteger('amount');
            $table->enum('status', ['pending', 'settlement', 'expired', 'cancelled', 'failed'])->default('pending');
            $table->string('snap_token', 100)->nullable();
            $table->string('redirect_url', 255)->nullable();
            $table->string('payment_type', 50)->nullable();
            $table->string('transaction_id', 100)->nullable();
            $table->string('gateway_status', 30)->nullable();
            $table->foreignId('payment_id')->nullable()->unique()->constrained()->nullOnDelete();
            // Uang masuk tetapi tagihan sudah lunas/batal saat notifikasi tiba: bendahara perlu menindaklanjuti.
            $table->boolean('needs_review')->default(false);
            $table->foreignId('requested_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('expires_at');
            $table->timestamp('settled_at')->nullable();
            $table->timestamps();

            $table->index(['invoice_id', 'status']);
            $table->index(['needs_review', 'status']);
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE online_payments ADD CONSTRAINT online_payments_amount_check CHECK (amount > 0)');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('online_payments');

        Schema::table('payments', function (Blueprint $table) {
            $table->enum('method', ['tunai', 'transfer'])->change();
        });
    }
};
