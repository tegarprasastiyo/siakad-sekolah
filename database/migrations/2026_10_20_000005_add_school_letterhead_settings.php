<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('school_settings', function (Blueprint $table) {
            $table->string('letterhead_name')->nullable();
            $table->string('letterhead_address', 500)->nullable();
            $table->text('letterhead_legal')->nullable();
        });

        DB::table('school_settings')->whereNull('letterhead_name')->update([
            'letterhead_name' => 'SMK SWASTA AS SYIFA KISARAN',
            'letterhead_address' => 'Jln. SKB/Pendidikan No. 1 LK. IV, Kelurahan Kisaran Naga, Kecamatan Kisaran Timur',
            'letterhead_legal' => "Akte notaris Lila Meutia, SH Nomor: 09 Tanggal 26 Januari 2007 / Ny Junity Dame Purba, SH,\nSK Nomor: 01 Tanggal 01 September 2010, AHU – 1171.AH.01.04.Tahun 2011",
        ]);
    }

    public function down(): void
    {
        Schema::table('school_settings', function (Blueprint $table) {
            $table->dropColumn(['letterhead_name', 'letterhead_address', 'letterhead_legal']);
        });
    }
};
