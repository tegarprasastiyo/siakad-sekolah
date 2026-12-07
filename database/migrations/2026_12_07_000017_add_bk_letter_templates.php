<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Format surat Bimbingan Konseling (permintaan staf BK): panggilan orang tua (BK-04), perjanjian siswa,
 * pernyataan siswa, dan izin keluar sekolah. Kode berawalan "bk_" agar bisa disaring di form surat.
 */
return new class extends Migration
{
    private const CODES = ['bk_panggilan', 'bk_perjanjian', 'bk_pernyataan', 'bk_izin_keluar'];

    public function up(): void
    {
        $now = now();
        $identity = "Nama: {{nama_siswa}}\nNIS: {{nis}}\nKelas: {{kelas}}";

        $templates = [
            [
                'code' => 'bk_panggilan',
                'name' => 'Surat Panggilan Orang Tua / Wali (BK)',
                'description' => 'Memanggil orang tua/wali ke sekolah untuk pembinaan siswa.',
                'subject_template' => 'Panggilan Orang Tua / Wali — {{nama_siswa}}',
                'body_template' => "Kepada Yth.\nBapak/Ibu {{nama_wali}}\nOrang Tua / Wali dari {{nama_siswa}}\ndi Tempat\n\nDengan hormat,\nSehubungan dengan pembinaan ananda:\n\n{$identity}\n\nkami mengharapkan kehadiran Bapak/Ibu di sekolah pada:\n\nHari / Tanggal: {{hari_tanggal}}\nWaktu: {{waktu}}\nTempat: {{tempat}}\nKeperluan: {{keperluan}}\n\nMengingat pentingnya pertemuan ini, kami mohon Bapak/Ibu hadir sendiri dan tidak diwakilkan. Apabila berhalangan, mohon menghubungi guru Bimbingan dan Konseling sebelum tanggal tersebut.\n\nDemikian surat panggilan ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.",
            ],
            [
                'code' => 'bk_perjanjian',
                'name' => 'Surat Perjanjian Siswa (BK)',
                'description' => 'Janji siswa untuk tidak mengulangi pelanggaran, diketahui orang tua/wali.',
                'subject_template' => 'Perjanjian Siswa — {{nama_siswa}}',
                'body_template' => "Yang bertanda tangan di bawah ini:\n\n{$identity}\nAlamat: {{alamat_siswa}}\nOrang Tua / Wali: {{nama_wali}}\n\nSehubungan dengan pelanggaran yang telah saya lakukan, yaitu:\n{{pelanggaran}}\n\ndengan ini saya berjanji untuk:\n{{isi_perjanjian}}\n\nApabila di kemudian hari saya melanggar perjanjian ini, saya bersedia menerima sanksi berupa:\n{{sanksi}}\n\nPerjanjian ini saya buat dengan sadar, tanpa paksaan dari pihak mana pun, dan diketahui oleh orang tua/wali saya.",
            ],
            [
                'code' => 'bk_pernyataan',
                'name' => 'Surat Pernyataan Siswa (BK)',
                'description' => 'Pernyataan tertulis siswa, ditandatangani di atas materai dan diketahui orang tua/wali.',
                'subject_template' => 'Pernyataan Siswa — {{nama_siswa}}',
                'body_template' => "Yang bertanda tangan di bawah ini:\n\n{$identity}\nAlamat: {{alamat_siswa}}\nOrang Tua / Wali: {{nama_wali}}\n\ndengan ini menyatakan bahwa:\n{{isi_pernyataan}}\n\nPernyataan ini saya buat dengan sebenar-benarnya, dalam keadaan sadar dan tanpa paksaan dari pihak mana pun. Apabila di kemudian hari pernyataan ini tidak benar atau saya mengingkarinya, saya bersedia menerima sanksi sesuai tata tertib {{nama_sekolah}}.",
            ],
            [
                'code' => 'bk_izin_keluar',
                'name' => 'Surat Izin Keluar Siswa (BK)',
                'description' => 'Izin meninggalkan sekolah pada jam pelajaran; ditunjukkan ke piket/satpam.',
                'subject_template' => 'Izin Keluar Sekolah — {{nama_siswa}}',
                'body_template' => "Diberikan izin kepada:\n\n{$identity}\n\nuntuk meninggalkan lingkungan sekolah pada jam pelajaran:\n\nHari / Tanggal: {{hari_tanggal}}\nJam keluar: {{waktu}}\nKembali pukul: {{jam_kembali}}\nKeperluan: {{keperluan}}\n\nSiswa yang bersangkutan wajib kembali ke sekolah sesuai waktu di atas, kecuali dinyatakan lain. Surat ini harap ditunjukkan kepada petugas piket/satpam saat keluar dan diserahkan kembali kepada guru Bimbingan dan Konseling.",
            ],
        ];

        foreach ($templates as $template) {
            DB::table('letter_templates')->updateOrInsert(
                ['code' => $template['code']],
                [...$template, 'is_active' => true, 'is_system' => true, 'created_at' => $now, 'updated_at' => $now],
            );
        }
    }

    public function down(): void
    {
        DB::table('letter_templates')->whereIn('code', self::CODES)->delete();
    }
};
