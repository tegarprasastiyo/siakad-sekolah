<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;

class RolePermissionSeeder extends Seeder
{
    private const MASTER_MODULES = ['students', 'teachers', 'staff', 'classes', 'majors', 'subjects', 'academic_years'];

    private const ACADEMIC_MODULES = ['schedules', 'attendances', 'materials', 'assignments', 'grades', 'journals', 'submissions'];

    private const MODULE_LABELS = [
        'students' => 'Siswa',
        'teachers' => 'Guru',
        'staff' => 'Tendik',
        'classes' => 'Kelas',
        'study_groups' => 'Rombongan Pembelajaran',
        'majors' => 'Jurusan',
        'subjects' => 'Mata Pelajaran',
        'academic_years' => 'Tahun Ajaran',
        'schedules' => 'Jadwal',
        'attendances' => 'Presensi',
        'materials' => 'Materi',
        'assignments' => 'Tugas',
        'grades' => 'Nilai',
        'journals' => 'Jurnal Mengajar',
        'submissions' => 'Pengumpulan',
        'announcements' => 'Pengumuman',
        'messages' => 'Pesan',
        'login_cards' => 'Kartu Login',
        'users' => 'Pengguna',
        'settings' => 'Pengaturan',
        'logs' => 'Audit Log',
        'pmb' => 'Penerimaan Murid Baru',
        'letters' => 'Surat Masuk/Keluar',
        'letter_templates' => 'Format Surat',
        'counseling' => 'Catatan Konseling',
        'discipline' => 'Kedisiplinan',
        'violation_types' => 'Jenis Pelanggaran',
    ];

    /** Izin di luar pola CRUD modul: name => [module, label]. */
    private const EXTRA_PERMISSIONS = [
        'pmb.assign' => ['pmb', 'Menugaskan Penerimaan Murid Baru'],
        'parent_portal.view' => ['parent_portal', 'Melihat Portal Orang Tua'],
    ];

    /**
     * Izin modul lanjutan (PRD v2): name => [module, label, roles].
     * Isinya sama dengan migrasi data yang menambahkannya ke database berjalan.
     */
    private const MODULE_GRANTS = [
        'homeroom.view' => ['homeroom', 'Melihat Rekap Wali Kelas', ['wali_kelas', 'kepala_sekolah']],
        'letters.sign' => ['letters', 'Membubuhkan TTD & Stempel Digital', ['tata_usaha', 'kepala_sekolah', 'operator']],
        'student_affairs.view' => ['student_affairs', 'Melihat Rekap Kesiswaan, Prestasi & Beasiswa', ['waka_kesiswaan', 'kepala_sekolah', 'operator']],
        'student_affairs.manage' => ['student_affairs', 'Mengelola Ekskul/OSIS, Prestasi & Beasiswa', ['waka_kesiswaan', 'operator']],
        'extracurriculars.view' => ['student_affairs', 'Melihat Ekstrakurikuler & Organisasi Siswa', ['waka_kesiswaan', 'kepala_sekolah', 'operator', 'guru']],
        'extracurriculars.assess' => ['student_affairs', 'Mengisi Anggota & Nilai Ekskul Binaan', ['waka_kesiswaan', 'operator', 'guru']],
        'organization_structure.update' => ['settings', 'Mengubah Struktur Organisasi & Foto Personel', ['admin_sistem', 'operator']],
        'homeroom.message' => ['homeroom', 'Mengirim Pesan Massal ke Orang Tua Kelas', ['wali_kelas']],
        'student_notes.view' => ['student_notes', 'Melihat Catatan Siswa', ['wali_kelas', 'bk', 'kepala_sekolah', 'waka_kesiswaan']],
        'student_notes.create' => ['student_notes', 'Menambah Catatan Siswa', ['wali_kelas']],
        'student_notes.update' => ['student_notes', 'Mengubah Catatan Siswa', ['wali_kelas']],
        'student_notes.delete' => ['student_notes', 'Menghapus Catatan Siswa', ['wali_kelas']],
        'grade_weights.view' => ['grade_weights', 'Melihat Bobot Nilai & KKM', ['guru', 'waka', 'kepala_sekolah', 'wali_kelas']],
        'grade_weights.update' => ['grade_weights', 'Mengatur Bobot Nilai & KKM', ['guru', 'waka']],
        'report_cards.view' => ['report_cards', 'Melihat Rapor', ['wali_kelas', 'kepala_sekolah', 'waka', 'operator']],
        'report_cards.update' => ['report_cards', 'Menyusun & Memfinalisasi Rapor', ['wali_kelas']],
        'report_cards.unlock' => ['report_cards', 'Membuka Kunci Rapor', ['waka']],
        'promotions.process' => ['promotions', 'Memproses Kenaikan Kelas & Kelulusan', ['operator']],
        'calendar.view' => ['calendar', 'Melihat Kalender Akademik', [
            'kepala_sekolah', 'operator', 'guru', 'murid', 'orang_tua', 'wali_kelas', 'bk',
            'bendahara', 'tata_usaha', 'kepegawaian', 'bkk', 'waka', 'waka_kesiswaan', 'admin_sistem',
        ]],
        'calendar.create' => ['calendar', 'Menambah Agenda Kalender', ['operator', 'kepala_sekolah', 'waka', 'waka_kesiswaan']],
        'calendar.update' => ['calendar', 'Mengubah Agenda Kalender', ['operator', 'kepala_sekolah', 'waka', 'waka_kesiswaan']],
        'calendar.delete' => ['calendar', 'Menghapus Agenda Kalender', ['operator', 'kepala_sekolah', 'waka', 'waka_kesiswaan']],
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
        'pmb.convert' => ['pmb', 'Menjadikan Pendaftar Diterima sebagai Siswa', ['operator']],
        'staff_attendance.self' => ['staff_attendance', 'Presensi Mandiri GTK', [
            'kepala_sekolah', 'operator', 'guru', 'wali_kelas', 'bk', 'bendahara',
            'tata_usaha', 'kepegawaian', 'bkk', 'waka', 'waka_kesiswaan', 'pustakawan',
        ]],
        'staff_attendance.view' => ['staff_attendance', 'Melihat Rekap Presensi GTK', ['kepegawaian', 'kepala_sekolah']],
        'staff_attendance.manage' => ['staff_attendance', 'Mencatat Izin/Sakit/Dinas GTK', ['kepegawaian']],
        'service_requests.create' => ['service_requests', 'Mengajukan Layanan Siswa', ['murid', 'orang_tua']],
        'service_requests.process' => ['service_requests', 'Memproses Layanan Siswa', ['tata_usaha', 'operator']],
        'quizzes.view' => ['quizzes', 'Melihat Kuis', ['guru', 'waka', 'kepala_sekolah']],
        'quizzes.manage' => ['quizzes', 'Membuat & Mengelola Kuis', ['guru']],
        'quizzes.take' => ['quizzes', 'Mengerjakan Kuis', ['murid']],
        'documents.view' => ['documents', 'Melihat Pusat Dokumen', [
            'kepala_sekolah', 'operator', 'guru', 'wali_kelas', 'bk', 'bendahara', 'tata_usaha',
            'waka', 'waka_kesiswaan', 'kepegawaian', 'bkk', 'pustakawan', 'murid', 'orang_tua',
        ]],
        'documents.manage' => ['documents', 'Mengelola Pusat Dokumen', ['operator', 'tata_usaha', 'kepala_sekolah', 'waka']],
        'facilities.view' => ['facilities', 'Melihat Data Sarpras', ['kepala_sekolah', 'waka', 'operator']],
        'facilities.manage' => ['facilities', 'Mengelola Sarpras & Memproses Laporan Kerusakan', ['waka', 'operator']],
        'damage_reports.create' => ['facilities', 'Melaporkan Kerusakan Sarpras', [
            'kepala_sekolah', 'operator', 'guru', 'wali_kelas', 'bk', 'bendahara',
            'tata_usaha', 'kepegawaian', 'bkk', 'waka', 'waka_kesiswaan', 'pustakawan',
        ]],
        'bkk.view' => ['bkk', 'Melihat Data BKK (Mitra, PKL, Alumni)', ['bkk', 'kepala_sekolah', 'waka', 'waka_kesiswaan']],
        'bkk.manage' => ['bkk', 'Mengelola Mitra Industri, PKL, dan Alumni', ['bkk']],
        'arrears.view' => ['arrears', 'Melihat Rekap Tunggakan Siswa', ['bendahara', 'kepala_sekolah']],
        'arrears.manage' => ['arrears', 'Mengirim Pengingat & Menerbitkan Surat Tunggakan', ['bendahara']],
        'library.view' => ['library', 'Melihat Data Perpustakaan', ['pustakawan', 'kepala_sekolah', 'waka']],
        'library.manage' => ['library', 'Mengelola Buku, Absen Pengunjung, dan Peminjaman', ['pustakawan']],
        'lab_inventory.view' => ['lab_inventory', 'Melihat Inventaris Alat Lab', ['kajur', 'waka', 'kepala_sekolah', 'operator']],
        'lab_inventory.manage' => ['lab_inventory', 'Mengelola Alat Lab & Mengajukan Kebutuhan', ['kajur', 'waka', 'operator']],
        'lab_requests.decide' => ['lab_inventory', 'Menyetujui/Menolak Pengajuan Kebutuhan Lab', ['waka', 'kepala_sekolah']],
    ];

    private const ACTION_LABELS = [
        'view' => 'Melihat',
        'create' => 'Menambah',
        'update' => 'Mengubah',
        'delete' => 'Menghapus',
    ];

    private const OPERATOR_PERMISSIONS = [
        'students.view', 'students.create', 'students.update', 'students.delete',
        'teachers.view', 'teachers.create', 'teachers.update', 'teachers.delete',
        'staff.view', 'staff.create', 'staff.update', 'staff.delete',
        'classes.view', 'classes.create', 'classes.update', 'classes.delete',
        'study_groups.view', 'study_groups.create', 'study_groups.update', 'study_groups.delete',
        'majors.view', 'majors.create', 'majors.update', 'majors.delete',
        'subjects.view', 'subjects.create', 'subjects.update', 'subjects.delete',
        'academic_years.view', 'academic_years.create', 'academic_years.update', 'academic_years.delete',
        'schedules.view', 'schedules.create', 'schedules.update', 'schedules.delete',
        'attendances.view', 'materials.view', 'assignments.view', 'grades.view', 'journals.view',
        'announcements.view', 'announcements.create', 'announcements.update', 'announcements.delete',
        'messages.view', 'messages.create', 'messages.delete',
        'users.view', 'users.create', 'users.update', 'users.delete',
        'login_cards.view',
        'settings.view', 'pmb.view', 'pmb.update', 'pmb.assign',
        'letters.view', 'letters.create', 'letters.update', 'letters.delete',
        'letter_templates.view', 'letter_templates.create', 'letter_templates.update', 'letter_templates.delete',
    ];

    public function run(): void
    {
        $roles = [
            ['name' => 'kepala_sekolah', 'label' => 'Kepala Sekolah', 'description' => 'Monitoring sekolah, laporan, dan pengambilan keputusan'],
            ['name' => 'operator', 'label' => 'Operator', 'description' => 'Data sekolah, akun rutin, dan administrasi operasional'],
            ['name' => 'guru', 'label' => 'Guru', 'description' => 'Pembelajaran, presensi, tugas, nilai, dan jurnal mengajar'],
            ['name' => 'murid', 'label' => 'Murid', 'description' => 'Materi, tugas, ujian, nilai, presensi, dan layanan'],
            ['name' => 'orang_tua', 'label' => 'Orang Tua/Wali', 'description' => 'Monitoring anak, jadwal, presensi, nilai, dan komunikasi'],
            ['name' => 'wali_kelas', 'label' => 'Wali Kelas', 'description' => 'Monitoring kelas dan komunikasi dengan orang tua'],
            ['name' => 'bk', 'label' => 'Guru BK', 'description' => 'Konseling, pembinaan, dan tindak lanjut'],
            ['name' => 'bendahara', 'label' => 'Bendahara', 'description' => 'Keuangan: jenis biaya, tagihan, verifikasi pembayaran, kwitansi, dan laporan'],
            ['name' => 'tata_usaha', 'label' => 'Tata Usaha', 'description' => 'PMB yang ditugaskan dan surat yang dibuat sendiri'],
            ['name' => 'kepegawaian', 'label' => 'Kepegawaian', 'description' => 'Pengelolaan data guru dan tenaga kependidikan'],
            ['name' => 'bkk', 'label' => 'BKK', 'description' => 'Bursa Kerja Khusus: data ringkas siswa, kelas, dan jurusan untuk layanan karier; tanpa kontak wali'],
            ['name' => 'kajur', 'label' => 'Kepala Jurusan', 'description' => 'Inventaris alat lab dan pengajuan kebutuhan lab jurusannya (diberikan otomatis saat ditunjuk sebagai kajur)'],
            ['name' => 'pustakawan', 'label' => 'Pustakawan', 'description' => 'Perpustakaan: katalog buku, absen pengunjung, dan peminjaman buku'],
            ['name' => 'waka', 'label' => 'Waka Kurikulum', 'description' => 'Kurikulum: bobot nilai & KKM, membuka kunci rapor, kalender akademik'],
            ['name' => 'waka_kesiswaan', 'label' => 'Waka Kesiswaan', 'description' => 'Pembinaan kesiswaan: tata tertib & kedisiplinan, ekstrakurikuler & OSIS, prestasi, beasiswa/PIP, dan pemantauan kehadiran siswa'],
            ['name' => 'admin_sistem', 'label' => 'Admin Sistem', 'description' => 'Konfigurasi teknis dan keamanan sistem'],
            ['name' => 'ketua_yayasan', 'label' => 'Ketua Yayasan', 'description' => 'Pemantauan yayasan: dashboard eksekutif, laporan manajemen & keuangan, tunggakan, presensi GTK, kesiswaan, dan sarpras (hanya lihat)'],
            ['name' => 'komite_sekolah', 'label' => 'Komite Sekolah', 'description' => 'Mitra sekolah: pengumuman, kalender akademik, pusat dokumen, dan pesan'],
            ['name' => 'penjamin_mutu', 'label' => 'Penjamin Mutu', 'description' => 'Penjaminan mutu: memantau jadwal, jurnal mengajar, bobot nilai & KKM, rapor, presensi GTK, dan mengelola dokumen mutu'],
            ['name' => 'waka_sarpras', 'label' => 'Waka Sarana & Prasarana', 'description' => 'Sarana & prasarana: data ruang, inventaris, tindak lanjut laporan kerusakan, dan pantauan alat lab'],
            ['name' => 'koor_ekskul', 'label' => 'Koordinator Ekstrakurikuler', 'description' => 'Mengelola semua ekstrakurikuler & organisasi siswa: pembina, anggota, dan nilai ekskul'],
        ];

        foreach ($roles as $role) {
            Role::updateOrCreate(['name' => $role['name']], $role);
        }

        foreach (self::MODULE_LABELS as $module => $moduleLabel) {
            foreach (self::ACTION_LABELS as $action => $actionLabel) {
                Permission::updateOrCreate(
                    ['name' => "{$module}.{$action}"],
                    ['module' => $module, 'label' => "{$actionLabel} {$moduleLabel}"],
                );
            }
        }

        foreach (self::EXTRA_PERMISSIONS as $name => [$module, $label]) {
            Permission::updateOrCreate(['name' => $name], ['module' => $module, 'label' => $label]);
        }

        $masterView = fn (string $module) => "{$module}.view";

        $academicView = fn (string $module) => "{$module}.view";
        $academicViews = array_map($academicView, self::ACADEMIC_MODULES);

        $messaging = ['messages.view', 'messages.create', 'messages.delete'];

        // Dasar untuk peran staf dari struktur organisasi (izin modul lanjutan disebut langsung).
        $staffBase = array_merge(['announcements.view', 'calendar.view', 'documents.view', 'staff_attendance.self', 'damage_reports.create'], $messaging);

        $matrix = [
            'operator' => self::OPERATOR_PERMISSIONS,
            'kepala_sekolah' => array_merge(
                array_map($masterView, self::MASTER_MODULES),
                $academicViews,
                ['users.view', 'settings.view', 'logs.view', 'announcements.view', 'announcements.create', 'announcements.update', 'announcements.delete', 'pmb.view'],
                ['counseling.view', 'discipline.view', 'violation_types.view'],
                $messaging,
            ),
            'waka' => array_merge(['announcements.view'], $messaging),
            'waka_kesiswaan' => array_merge(
                ['students.view', 'classes.view', 'majors.view', 'academic_years.view', 'attendances.view'],
                ['discipline.view', 'discipline.create', 'discipline.update'],
                ['violation_types.view', 'violation_types.create', 'violation_types.update', 'violation_types.delete'],
                ['announcements.view', 'announcements.create', 'announcements.update', 'announcements.delete'],
                $messaging,
            ),
            'tata_usaha' => array_merge(
                ['announcements.view', 'pmb.view', 'pmb.update', 'letters.view', 'letters.create', 'letters.update', 'letters.delete'],
                ['letter_templates.view', 'letter_templates.create', 'letter_templates.update', 'letter_templates.delete'],
                $messaging,
            ),
            'kepegawaian' => array_merge([
                'teachers.view', 'teachers.create', 'teachers.update',
                'staff.view', 'staff.create', 'staff.update',
            ], ['announcements.view'], $messaging),
            'bkk' => array_merge([
                'students.view', 'classes.view', 'majors.view', 'academic_years.view',
                'announcements.view',
            ], $messaging),
            'guru' => array_merge(
                ['students.view', 'classes.view', 'subjects.view', 'academic_years.view', 'announcements.view'],
                [
                    'schedules.view',
                    'attendances.view', 'attendances.create', 'attendances.update', 'attendances.delete',
                    'materials.view', 'materials.create', 'materials.update', 'materials.delete',
                    'assignments.view', 'assignments.create', 'assignments.update', 'assignments.delete',
                    'grades.view', 'grades.create', 'grades.update', 'grades.delete',
                    'journals.view', 'journals.create', 'journals.update', 'journals.delete',
                    'submissions.view', 'submissions.update',
                ],
                $messaging,
            ),
            'wali_kelas' => array_merge([
                'students.view', 'classes.view', 'academic_years.view', 'announcements.view',
                'schedules.view',
                'attendances.view', 'attendances.create', 'attendances.update',
                'materials.view', 'assignments.view', 'grades.view', 'journals.view',
                'discipline.view', 'discipline.create',
            ], $messaging),
            'bk' => array_merge(
                ['students.view', 'classes.view', 'attendances.view', 'announcements.view'],
                ['counseling.view', 'counseling.create', 'counseling.update', 'counseling.delete'],
                ['discipline.view', 'discipline.create', 'discipline.update', 'discipline.delete'],
                ['violation_types.view', 'violation_types.create', 'violation_types.update', 'violation_types.delete'],
                ['letters.view', 'letters.create'],
                $messaging,
            ),
            'bendahara' => array_merge(['announcements.view'], $messaging),
            'pustakawan' => array_merge(['announcements.view'], $messaging),
            'kajur' => [],
            'murid' => array_merge([
                'announcements.view',
                'schedules.view', 'materials.view', 'assignments.view',
                'grades.view', 'attendances.view',
                'submissions.view', 'submissions.create', 'submissions.update',
            ], $messaging),
            'orang_tua' => array_merge(['parent_portal.view', 'schedules.view', 'grades.view', 'attendances.view', 'announcements.view'], $messaging),
            'admin_sistem' => ['settings.view', 'settings.update', 'logs.view'],
            'ketua_yayasan' => array_merge(
                ['announcements.view', 'calendar.view', 'documents.view'],
                ['finance_reports.view', 'arrears.view', 'staff_attendance.view', 'student_affairs.view', 'facilities.view'],
                $messaging,
            ),
            'komite_sekolah' => array_merge(['announcements.view', 'calendar.view', 'documents.view'], $messaging),
            'penjamin_mutu' => array_merge($staffBase, [
                'documents.manage', 'schedules.view', 'journals.view', 'grade_weights.view', 'report_cards.view',
                'staff_attendance.view', 'student_affairs.view',
            ]),
            'waka_sarpras' => array_merge($staffBase, ['facilities.view', 'facilities.manage', 'lab_inventory.view']),
            'koor_ekskul' => array_merge($staffBase, [
                'students.view', 'classes.view',
                'extracurriculars.view', 'extracurriculars.assess', 'student_affairs.view', 'student_affairs.manage',
            ]),
        ];

        foreach (self::MODULE_GRANTS as $name => [$module, $label, $grantedRoles]) {
            Permission::updateOrCreate(['name' => $name], ['module' => $module, 'label' => $label]);

            foreach ($grantedRoles as $roleName) {
                $matrix[$roleName][] = $name;
            }
        }

        foreach ($matrix as $roleName => $permissions) {
            $role = Role::where('name', $roleName)->firstOrFail();
            $ids = Permission::whereIn('name', $permissions)->pluck('id');
            $role->permissions()->sync($ids);
        }
    }
}
