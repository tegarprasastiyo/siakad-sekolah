<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('roles')->where('name', 'orang_tua')->update([
            'description' => 'Monitoring anak, jadwal, presensi, nilai, dan komunikasi',
            'updated_at' => now(),
        ]);
    }

    public function down(): void
    {
        DB::table('roles')->where('name', 'orang_tua')->update([
            'description' => 'Monitoring anak, presensi, nilai, dan keuangan',
            'updated_at' => now(),
        ]);
    }
};
