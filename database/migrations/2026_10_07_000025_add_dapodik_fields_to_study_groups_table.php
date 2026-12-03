<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('study_groups', function (Blueprint $table) {
            $table->string('dapodik_jenis_rombel')->nullable()->after('type');
            $table->string('tingkat', 10)->nullable()->after('dapodik_jenis_rombel');
            $table->string('kurikulum')->nullable()->after('tingkat');
            $table->string('program_keahlian')->nullable()->after('kurikulum');
            $table->unsignedSmallInteger('jumlah_siswa')->nullable()->after('program_keahlian');
        });
    }

    public function down(): void
    {
        Schema::table('study_groups', function (Blueprint $table) {
            $table->dropColumn([
                'dapodik_jenis_rombel',
                'tingkat',
                'kurikulum',
                'program_keahlian',
                'jumlah_siswa',
            ]);
        });
    }
};
