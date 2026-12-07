<?php

use App\Support\PermissionMigration;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Pusat surat Tata Usaha: kode/klasifikasi surat yang bisa dikelola, nomor urut
 * terpusat untuk surat masuk & keluar, TTD + stempel digital, dan akses penuh TU.
 */
return new class extends Migration
{
    private const CODES = [
        ['400.3.5.01', 'SK Pengangkatan PTK'],
        ['400.3.5.02', 'Surat Undangan'],
        ['400.3.5.03', 'Pelatihan / Bimtek / Sosialisasi'],
        ['400.3.5.06', 'Surat Pernyataan'],
        ['400.3.5.08', 'Surat Tugas'],
        ['400.3.5.09', 'Surat Keterangan Siswa'],
        ['400.3.5.10', 'Surat Rekomendasi'],
        ['400.3.5.12', 'Perjalanan Dinas (SPPD)'],
        ['400.3.5.15', 'Surat Pengantar'],
        ['400.3.11.1', 'Penilaian Akademik'],
        ['400.3.11.2', 'Penilaian Non Akademik'],
        ['400.3.11.3', 'Analisis dan Sistem Penilaian'],
    ];

    /** Kode bawaan tiap format surat (sebelumnya ditanam di halaman Buat Surat). */
    private const TEMPLATE_CODES = [
        'keterangan_aktif' => '400.3.5.09',
        'undangan_wali' => '400.3.5.02',
        'bk_panggilan' => '400.3.5.02',
        'surat_tugas' => '400.3.5.08',
        'bk_perjanjian' => '400.3.5.06',
        'bk_pernyataan' => '400.3.5.06',
        'bk_izin_keluar' => '400.3.5.15',
        'undangan_rapat' => '400.3.5.02',
    ];

    public function up(): void
    {
        $now = now();

        Schema::create('letter_codes', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('name', 150);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
        DB::table('letter_codes')->insert(array_map(fn ($row) => [
            'code' => $row[0], 'name' => $row[1], 'is_active' => true, 'created_at' => $now, 'updated_at' => $now,
        ], self::CODES));

        Schema::table('letter_templates', function (Blueprint $table) {
            $table->string('classification_code', 40)->nullable()->after('code');
        });

        DB::table('letter_templates')->insertOrIgnore([
            [
                'code' => 'undangan_rapat',
                'name' => 'Surat Undangan Rapat',
                'description' => 'Undangan rapat dinas untuk guru, komite, atau instansi.',
                'subject_template' => 'Undangan {{nama_kegiatan}}',
                'body_template' => "Kepada Yth.\n{{tujuan_surat}}\nDi tempat\n\nDengan hormat,\nSehubungan dengan {{latar_belakang}}, kami mengundang Bapak/Ibu untuk hadir pada:\n\nHari / Tanggal: {{hari_tanggal}}\nWaktu: {{waktu}}\nTempat: {{tempat}}\nAcara: {{nama_kegiatan}}\n\nMengingat pentingnya acara tersebut, kami mengharapkan kehadiran Bapak/Ibu tepat pada waktunya. Atas perhatian dan kehadirannya, kami ucapkan terima kasih.",
                'is_active' => true, 'is_system' => true, 'created_at' => $now, 'updated_at' => $now,
            ],
            [
                'code' => 'pemberitahuan',
                'name' => 'Surat Pemberitahuan',
                'description' => 'Pemberitahuan resmi sekolah kepada orang tua, guru, atau instansi.',
                'subject_template' => 'Pemberitahuan {{perihal_pemberitahuan}}',
                'body_template' => "Kepada Yth.\n{{tujuan_surat}}\nDi tempat\n\nDengan hormat,\nBersama surat ini kami memberitahukan bahwa {{isi_pemberitahuan}}\n\nDemikian pemberitahuan ini kami sampaikan. Atas perhatian dan kerja samanya, kami ucapkan terima kasih.",
                'is_active' => true, 'is_system' => true, 'created_at' => $now, 'updated_at' => $now,
            ],
        ]);
        foreach (self::TEMPLATE_CODES as $template => $code) {
            DB::table('letter_templates')->where('code', $template)->whereNull('classification_code')->update(['classification_code' => $code]);
        }

        Schema::table('school_letters', function (Blueprint $table) {
            // Nomor urut per jenis (masuk/keluar) per tahun surat; dasar nomor surat & nomor agenda otomatis.
            $table->unsignedInteger('sequence_number')->nullable()->after('letter_number');
            $table->string('classification_code', 40)->nullable()->after('sequence_number');
            $table->index(['type', 'letter_date', 'sequence_number']);
        });
        // Isi nomor urut surat digital lama dari data penomorannya.
        DB::table('school_letters')->whereNotNull('letter_data')->orderBy('id')->each(function ($letter) {
            $numbering = json_decode((string) $letter->letter_data, true)['numbering'] ?? [];
            if (($numbering['mode'] ?? null) === 'automatic' && is_numeric($numbering['sequence'] ?? null)) {
                DB::table('school_letters')->where('id', $letter->id)->update([
                    'sequence_number' => (int) $numbering['sequence'],
                    'classification_code' => $numbering['classification_code'] ?? null,
                ]);
            }
        });

        Schema::table('school_settings', function (Blueprint $table) {
            $table->string('signature_image_path')->nullable();
            $table->string('stamp_image_path')->nullable();
            $table->string('signature_signer')->nullable();
            $table->string('letter_unit_code', 80)->nullable();
        });

        PermissionMigration::grant([
            'letters.sign' => ['letters', 'Membubuhkan TTD & Stempel Digital', ['tata_usaha', 'kepala_sekolah', 'operator']],
            // TU kini mengelola pusat surat sekolah sepenuhnya.
            'letter_templates.view' => ['letter_templates', 'Melihat Format Surat', ['tata_usaha']],
            'letter_templates.create' => ['letter_templates', 'Menambah Format Surat', ['tata_usaha']],
            'letter_templates.update' => ['letter_templates', 'Mengubah Format Surat', ['tata_usaha']],
            'letter_templates.delete' => ['letter_templates', 'Menghapus Format Surat', ['tata_usaha']],
        ]);
        DB::table('roles')->where('name', 'tata_usaha')->update([
            'description' => 'PMB tahun ajaran aktif serta pusat surat sekolah: agenda, penomoran, format, TTD & stempel digital',
        ]);
    }

    public function down(): void
    {
        PermissionMigration::revoke(['letters.sign']);
        $tataUsahaId = DB::table('roles')->where('name', 'tata_usaha')->value('id');
        $managerIds = DB::table('permissions')->whereIn('name', ['letter_templates.create', 'letter_templates.update', 'letter_templates.delete'])->pluck('id');
        DB::table('permission_role')->where('role_id', $tataUsahaId)->whereIn('permission_id', $managerIds)->delete();

        Schema::table('school_settings', function (Blueprint $table) {
            $table->dropColumn(['signature_image_path', 'stamp_image_path', 'signature_signer', 'letter_unit_code']);
        });
        Schema::table('school_letters', function (Blueprint $table) {
            $table->dropIndex(['type', 'letter_date', 'sequence_number']);
            $table->dropColumn(['sequence_number', 'classification_code']);
        });
        DB::table('letter_templates')->whereIn('code', ['undangan_rapat', 'pemberitahuan'])->delete();
        Schema::table('letter_templates', function (Blueprint $table) {
            $table->dropColumn('classification_code');
        });
        Schema::dropIfExists('letter_codes');
    }
};
