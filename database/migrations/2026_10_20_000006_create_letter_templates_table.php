<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('letter_templates', function (Blueprint $table) {
            $table->id();
            $table->string('code', 60)->unique();
            $table->string('name');
            $table->text('description')->nullable();
            $table->string('subject_template');
            $table->longText('body_template');
            $table->boolean('is_active')->default(true);
            $table->boolean('is_system')->default(false);
            $table->timestamps();
        });

        $now = now();
        DB::table('letter_templates')->insert([
            ['code' => 'keterangan_aktif', 'name' => 'Surat Keterangan Aktif', 'description' => 'Keterangan status siswa aktif dan data orang tua/wali.', 'subject_template' => 'Surat Keterangan Aktif — {{nama_siswa}}', 'body_template' => "Yang bertanda tangan di bawah ini menerangkan bahwa:\n\nNama: {{nama_siswa}}\nNIS: {{nis}}\nJenis Kelamin: {{jenis_kelamin}}\nTempat / Tanggal Lahir: {{tempat_lahir}}, {{tanggal_lahir}}\nKelas: {{kelas}}\nProgram Keahlian: {{program_keahlian}}\nAlamat: {{alamat_siswa}}\n\nSiswa tersebut benar tercatat aktif di {{nama_sekolah}} pada Tahun Pelajaran {{tahun_pelajaran}}.\n\nOrang Tua / Wali: {{nama_wali}}\nAlamat: {{alamat_wali}}\n\nSurat ini diterbitkan untuk keperluan {{keperluan}}.\n\nDemikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan seperlunya.", 'is_active' => true, 'is_system' => true, 'created_at' => $now, 'updated_at' => $now],
            ['code' => 'undangan_wali', 'name' => 'Undangan Orang Tua / Wali', 'description' => 'Undangan resmi kepada orang tua atau wali siswa.', 'subject_template' => 'Undangan Orang Tua / Wali — {{nama_siswa}}', 'body_template' => "Kepada Yth. Orang Tua / Wali dari {{nama_siswa}}\nDi tempat\n\nDengan hormat, kami mengundang Bapak/Ibu untuk hadir pada:\n\nHari / Tanggal: {{hari_tanggal}}\nWaktu: {{waktu}}\nTempat: {{tempat}}\nKeperluan: {{keperluan}}\n\nDemikian undangan ini kami sampaikan. Atas perhatian dan kehadirannya, kami ucapkan terima kasih.", 'is_active' => true, 'is_system' => true, 'created_at' => $now, 'updated_at' => $now],
            ['code' => 'surat_tugas', 'name' => 'Surat Tugas', 'description' => 'Surat penugasan guru atau tenaga kependidikan.', 'subject_template' => 'Surat Tugas — {{nama_petugas}}', 'body_template' => "Yang bertanda tangan di bawah ini menugaskan:\n\nNama: {{nama_petugas}}\nJabatan: {{jabatan_petugas}}\n\nUntuk melaksanakan tugas: {{uraian_tugas}}\nTempat: {{tempat}}\nWaktu: {{hari_tanggal}}\n\nDemikian surat tugas ini dibuat untuk dilaksanakan dengan penuh tanggung jawab.", 'is_active' => true, 'is_system' => true, 'created_at' => $now, 'updated_at' => $now],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('letter_templates');
    }
};
