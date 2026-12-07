<?php

namespace App\Support;

use App\Models\User;

class Navigation
{
    /**
     * Struktur navigasi sidebar berdasarkan permission user.
     * Icon di-map di frontend berdasarkan `key`.
     * `permission` bisa berupa string atau array (lolos bila salah satu cocok).
     *
     * @return array<int, array{label: string, items: array<int, array{key: string, title: string, href: string, children?: array<int, array{key: string, title: string, href: string, danger?: bool}>}>}>
     */
    public static function for(?User $user): array
    {
        if ($user === null) {
            return [];
        }

        $groups = [
            [
                'label' => 'Utama',
                'items' => [
                    ['key' => 'dashboard', 'title' => 'Dashboard', 'href' => '/dashboard'],
                    ['key' => 'calendar', 'title' => 'Kalender Akademik', 'href' => '/kalender', 'permission' => 'calendar.view'],
                    ['key' => 'services', 'title' => 'Layanan Siswa', 'href' => '/layanan', 'permission' => 'service_requests.create'],
                    ['key' => 'documents', 'title' => 'Pusat Dokumen', 'href' => '/dokumen', 'permission' => 'documents.view'],
                    ['key' => 'executive-dashboard', 'title' => 'Dashboard Eksekutif', 'href' => '/reports/eksekutif', 'roles' => ['operator', 'kepala_sekolah']],
                    ['key' => 'campus-3d', 'title' => 'Dashboard 3D', 'href' => '/reports/dashboard-3d', 'roles' => ['operator', 'kepala_sekolah', 'waka', 'waka_kesiswaan']],
                    ['key' => 'management-reports', 'title' => 'Laporan Manajemen', 'href' => '/reports/management', 'roles' => ['operator', 'kepala_sekolah']],
                ],
            ],
            [
                'label' => 'Orang Tua',
                'items' => [
                    ['key' => 'parent-children', 'title' => 'Anak Saya', 'href' => '/anak-saya', 'permission' => 'parent_portal.view'],
                    ['key' => 'parent-invoices', 'title' => 'Tagihan Anak', 'href' => '/anak-saya/tagihan', 'permission' => 'parent_portal.view'],
                ],
            ],
            [
                'label' => 'Ruang Belajar',
                'items' => [
                    ['key' => 'learn', 'title' => 'Beranda Belajar', 'href' => '/belajar', 'permission' => 'materials.view'],
                    ['key' => 'learn-tasks', 'title' => 'Tugas Saya', 'href' => '/belajar/tugas', 'permission' => 'assignments.view'],
                    ['key' => 'learn-materials', 'title' => 'Materi Belajar', 'href' => '/belajar/materi', 'permission' => 'materials.view'],
                    ['key' => 'learn-quizzes', 'title' => 'Kuis Saya', 'href' => '/belajar/kuis', 'permission' => 'quizzes.take'],
                ],
            ],
            [
                'label' => 'Data Master',
                'items' => [
                    ['key' => 'students', 'title' => 'Siswa', 'href' => '/students', 'permission' => 'students.view'],
                    [
                        'key' => 'gtk',
                        'title' => 'GTK',
                        'href' => '/teachers',
                        'permission' => ['teachers.view', 'staff.view'],
                        'children' => [
                            ['key' => 'gtk-guru', 'title' => 'Guru', 'href' => '/teachers', 'permission' => 'teachers.view'],
                            ['key' => 'gtk-tendik', 'title' => 'Tendik', 'href' => '/staff', 'permission' => 'staff.view'],
                            ['key' => 'gtk-nonaktif', 'title' => 'GTK Non-Aktif', 'href' => '/gtk/non-aktif', 'permission' => ['teachers.view', 'staff.view'], 'danger' => true],
                        ],
                    ],
                    ['key' => 'guardians', 'title' => 'Wali Murid', 'href' => '/guardians', 'permission' => 'users.view'],
                    ['key' => 'classes', 'title' => 'Kelas', 'href' => '/classes', 'permission' => 'classes.view'],
                    ['key' => 'organization-structure', 'title' => 'Struktur Organisasi', 'href' => '/struktur-organisasi'],
                    [
                        'key' => 'study-groups',
                        'title' => 'Rombongan Pembelajaran',
                        'href' => '/study-groups/reguler',
                        'permission' => 'study_groups.view',
                        'children' => [
                            ['key' => 'study-groups-reguler', 'title' => 'Reguler', 'href' => '/study-groups/reguler'],
                            ['key' => 'study-groups-ekskul', 'title' => 'Ekstrakurikuler', 'href' => '/study-groups/ekskul'],
                            ['key' => 'study-groups-praktik', 'title' => 'Praktik', 'href' => '/study-groups/praktik'],
                            ['key' => 'study-groups-mata-pilihan', 'title' => 'Mata Pilihan', 'href' => '/study-groups/mata_pilihan'],
                            ['key' => 'study-groups-wali', 'title' => 'Wali', 'href' => '/study-groups/wali'],
                        ],
                    ],
                    ['key' => 'majors', 'title' => 'Jurusan', 'href' => '/majors', 'permission' => 'majors.view'],
                    ['key' => 'subjects', 'title' => 'Mata Pelajaran', 'href' => '/subjects', 'permission' => 'subjects.view'],
                    ['key' => 'academic-years', 'title' => 'Tahun Ajaran', 'href' => '/academic-years', 'permission' => 'academic_years.view'],
                    ['key' => 'promotions', 'title' => 'Kenaikan Kelas', 'href' => '/kenaikan-kelas', 'permission' => 'promotions.process'],
                ],
            ],
            [
                'label' => 'Kepegawaian',
                'items' => [
                    ['key' => 'staff-attendance', 'title' => 'Presensi Saya', 'href' => '/presensi-gtk', 'permission' => 'staff_attendance.self'],
                    ['key' => 'staff-attendance-recap', 'title' => 'Rekap Presensi GTK', 'href' => '/presensi-gtk/rekap', 'permission' => 'staff_attendance.view'],
                ],
            ],
            [
                'label' => 'Keuangan',
                'items' => [
                    ['key' => 'invoices', 'title' => 'Tagihan Siswa', 'href' => '/keuangan/tagihan', 'permission' => 'invoices.view'],
                    ['key' => 'cashier', 'title' => 'Kasir & Kwitansi', 'href' => '/keuangan/kasir', 'permission' => 'payments.create'],
                    ['key' => 'payments', 'title' => 'Verifikasi Pembayaran', 'href' => '/keuangan/pembayaran', 'permission' => 'payments.view'],
                    ['key' => 'arrears', 'title' => 'Rekap Tunggakan', 'href' => '/keuangan/tunggakan', 'permission' => 'arrears.view'],
                    ['key' => 'fee-types', 'title' => 'Jenis Biaya', 'href' => '/keuangan/jenis-biaya', 'permission' => 'fee_types.view'],
                    ['key' => 'finance-reports', 'title' => 'Laporan Keuangan', 'href' => '/keuangan/laporan', 'permission' => 'finance_reports.view'],
                ],
            ],
            [
                'label' => 'Tata Usaha',
                'items' => [
                    ['key' => 'services-manage', 'title' => 'Pengajuan Layanan', 'href' => '/layanan/kelola', 'permission' => 'service_requests.process'],
                    ['key' => 'letters', 'title' => 'Surat Masuk & Keluar', 'href' => '/letters', 'permission' => 'letters.view'],
                    ['key' => 'letter-templates', 'title' => 'Format & Contoh Surat', 'href' => '/letters/format', 'permission' => 'letter_templates.view'],
                    ['key' => 'letter-codes', 'title' => 'Kode Surat', 'href' => '/letters/kode', 'permission' => 'letter_templates.view'],
                    ['key' => 'letter-settings', 'title' => 'TTD, Stempel & Kop', 'href' => '/letters/pengaturan', 'permission' => 'letter_templates.update'],
                ],
            ],
            [
                'label' => 'Sarpras',
                'items' => [
                    ['key' => 'damage-reports', 'title' => 'Laporan Kerusakan', 'href' => '/sarpras/kerusakan', 'permission' => 'damage_reports.create'],
                    ['key' => 'rooms', 'title' => 'Ruang', 'href' => '/sarpras/ruang', 'permission' => 'facilities.view'],
                    ['key' => 'inventories', 'title' => 'Inventaris', 'href' => '/sarpras/inventaris', 'permission' => 'facilities.view'],
                ],
            ],
            [
                'label' => 'Lab Jurusan',
                'items' => [
                    ['key' => 'lab-items', 'title' => 'Inventaris Alat Lab', 'href' => '/lab/alat', 'permission' => 'lab_inventory.view'],
                    ['key' => 'lab-requests', 'title' => 'Pengajuan Kebutuhan', 'href' => '/lab/pengajuan', 'permission' => 'lab_inventory.view'],
                ],
            ],
            [
                'label' => 'Perpustakaan',
                'items' => [
                    ['key' => 'library-check-in', 'title' => 'Absen Digital', 'href' => '/perpustakaan/absen', 'permission' => 'library.manage'],
                    ['key' => 'library-visits', 'title' => 'Absen Pengunjung', 'href' => '/perpustakaan/pengunjung', 'permission' => 'library.view'],
                    ['key' => 'library-loans', 'title' => 'Peminjaman Buku', 'href' => '/perpustakaan/peminjaman', 'permission' => 'library.view'],
                    ['key' => 'library-books', 'title' => 'Katalog Buku', 'href' => '/perpustakaan/buku', 'permission' => 'library.view'],
                ],
            ],
            [
                'label' => 'BKK',
                'items' => [
                    ['key' => 'industry-partners', 'title' => 'Mitra Industri', 'href' => '/bkk/mitra', 'permission' => 'bkk.view'],
                    ['key' => 'internships', 'title' => 'Penempatan PKL', 'href' => '/bkk/pkl', 'permission' => 'bkk.view'],
                    ['key' => 'alumni', 'title' => 'Penelusuran Alumni', 'href' => '/bkk/alumni', 'permission' => 'bkk.view'],
                ],
            ],
            [
                'label' => 'PMB',
                'items' => [
                    ['key' => 'pmb', 'title' => 'Pendaftaran Baru', 'href' => '/pmb-admin', 'permission' => 'pmb.view'],
                ],
            ],
            [
                'label' => 'Akademik',
                'items' => [
                    ['key' => 'schedules', 'title' => 'Jadwal', 'href' => '/schedules', 'permission' => 'schedules.view'],
                    ['key' => 'attendances', 'title' => 'Presensi', 'href' => '/attendances', 'permission' => 'attendances.view'],
                    ['key' => 'materials', 'title' => 'Materi', 'href' => '/materials', 'permission' => 'materials.view'],
                    ['key' => 'assignments', 'title' => 'Tugas', 'href' => '/assignments', 'permission' => 'assignments.view'],
                    ['key' => 'quizzes', 'title' => 'Kuis Daring', 'href' => '/kuis', 'permission' => 'quizzes.view'],
                    ['key' => 'grades', 'title' => 'Nilai', 'href' => '/grades', 'permission' => 'grades.view'],
                    ['key' => 'journals', 'title' => 'Jurnal Mengajar', 'href' => '/journals', 'permission' => 'journals.view'],
                    ['key' => 'grade-weights', 'title' => 'Bobot Nilai & KKM', 'href' => '/bobot-nilai', 'permission' => 'grade_weights.view'],
                ],
            ],
            [
                'label' => 'Wali Kelas',
                'items' => [
                    ['key' => 'homeroom', 'title' => 'Rekap Kelas', 'href' => '/wali-kelas', 'permission' => 'homeroom.view'],
                    ['key' => 'student-notes', 'title' => 'Catatan Siswa', 'href' => '/catatan-siswa', 'permission' => 'student_notes.view'],
                    ['key' => 'report-cards', 'title' => 'Rapor', 'href' => '/rapor', 'permission' => 'report_cards.view'],
                ],
            ],
            [
                'label' => 'Kesiswaan',
                'items' => [
                    ['key' => 'student-affairs', 'title' => 'Rekap Kesiswaan', 'href' => '/kesiswaan', 'permission' => 'student_affairs.view'],
                    ['key' => 'extracurriculars', 'title' => 'Ekskul & OSIS', 'href' => '/kesiswaan/ekskul', 'permission' => 'extracurriculars.view'],
                    ['key' => 'achievements', 'title' => 'Prestasi Siswa', 'href' => '/kesiswaan/prestasi', 'permission' => 'student_affairs.view'],
                    ['key' => 'scholarships', 'title' => 'Beasiswa & PIP', 'href' => '/kesiswaan/beasiswa', 'permission' => 'student_affairs.view'],
                ],
            ],
            [
                'label' => 'Bimbingan Konseling',
                'items' => [
                    ['key' => 'counseling', 'title' => 'Catatan Konseling', 'href' => '/bk/konseling', 'permission' => 'counseling.view'],
                    ['key' => 'discipline', 'title' => 'Kedisiplinan', 'href' => '/bk/kedisiplinan', 'permission' => 'discipline.view'],
                    ['key' => 'bk-letters', 'title' => 'Surat BK', 'href' => '/letters/buat?kategori=bk', 'permission' => 'letters.create'],
                    ['key' => 'violation-types', 'title' => 'Jenis Pelanggaran', 'href' => '/bk/jenis-pelanggaran', 'permission' => 'violation_types.view'],
                ],
            ],
            [
                'label' => 'Komunikasi',
                'items' => [
                    ['key' => 'announcements', 'title' => 'Pengumuman', 'href' => '/announcements', 'permission' => 'announcements.view'],
                    ['key' => 'news', 'title' => 'Berita', 'href' => '/settings/berita', 'permission' => 'settings.view'],
                    ['key' => 'messages', 'title' => 'Pesan', 'href' => '/messages', 'permission' => 'messages.view'],
                ],
            ],
            [
                'label' => 'Sistem',
                'items' => [
                    ['key' => 'users', 'title' => 'Pengguna', 'href' => '/users', 'permission' => 'users.view'],
                    ['key' => 'login-cards', 'title' => 'Kartu Login', 'href' => '/kartu-login', 'permission' => 'login_cards.view'],
                    ['key' => 'school-settings', 'title' => 'Sekolah', 'href' => '/settings/school', 'permission' => 'settings.view'],
                    ['key' => 'website-settings', 'title' => 'Tampilan Website', 'href' => '/settings/website', 'permission' => 'settings.view'],
                    ['key' => 'website-media', 'title' => 'Media Website', 'href' => '/settings/website-media', 'permission' => 'settings.view'],
                    ['key' => 'pmb-settings', 'title' => 'Informasi PMB', 'href' => '/settings/pmb', 'permission' => 'settings.view'],
                    ['key' => 'logs', 'title' => 'Audit Log', 'href' => '/logs', 'permission' => 'logs.view'],
                ],
            ],
        ];

        $canSee = function (array $item) use ($user): bool {
            if (isset($item['roles'])) {
                return $user->hasAnyRole($item['roles']);
            }

            if (! isset($item['permission'])) {
                return true;
            }

            foreach ((array) $item['permission'] as $permission) {
                if ($user->hasPermissionTo($permission)) {
                    return true;
                }
            }

            return false;
        };

        return collect($groups)->map(function (array $group) use ($canSee) {
            $items = collect($group['items'])
                ->filter($canSee)
                ->map(function (array $item) use ($canSee) {
                    $mapped = [
                        'key' => $item['key'],
                        'title' => $item['title'],
                        'href' => $item['href'],
                    ];

                    if (! empty($item['children'])) {
                        $mapped['children'] = collect($item['children'])
                            ->filter($canSee)
                            ->map(fn (array $child) => array_filter([
                                'key' => $child['key'],
                                'title' => $child['title'],
                                'href' => $child['href'],
                                'danger' => $child['danger'] ?? null,
                            ], fn ($value) => $value !== null))
                            ->values()
                            ->all();
                    }

                    return $mapped;
                })
                ->filter(fn (array $item) => ! isset($item['children']) || count($item['children']) > 0)
                ->values()
                ->all();

            return ['label' => $group['label'], 'items' => $items];
        })->filter(fn (array $group) => count($group['items']) > 0)->values()->all();
    }
}
