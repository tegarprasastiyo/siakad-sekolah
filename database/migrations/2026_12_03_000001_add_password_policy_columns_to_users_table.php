<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Akun yang dibuat massal / di-reset wajib ganti sandi saat login pertama (AUTH-01).
            $table->boolean('must_change_password')->default(false)->after('password');
            // Sandi awal acak (terenkripsi APP_KEY) — hanya untuk dicetak di kartu login,
            // dikosongkan begitu pemilik mengganti sandinya (AUTH-02).
            $table->text('initial_password')->nullable()->after('must_change_password');
            $table->timestamp('last_login_at')->nullable()->after('initial_password');
            $table->index('must_change_password');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['must_change_password']);
            $table->dropColumn(['must_change_password', 'initial_password', 'last_login_at']);
        });
    }
};
