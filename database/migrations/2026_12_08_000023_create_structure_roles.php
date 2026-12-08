<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Peran dari struktur organisasi sekolah yang belum punya role: Ketua Yayasan, Komite Sekolah,
 * Penjamin Mutu, Waka Sarana & Prasarana, dan Koordinator Ekstrakurikuler.
 * Hanya memakai izin yang sudah ada; isinya sama dengan RolePermissionSeeder.
 */
return new class extends Migration
{
    private const STAFF_BASE = [
        'announcements.view', 'messages.view', 'messages.create', 'messages.delete',
        'calendar.view', 'documents.view', 'staff_attendance.self', 'damage_reports.create',
    ];

    /** @var array<string, array{label: string, description: string, permissions: array<int, string>}> */
    private const ROLES = [
        'ketua_yayasan' => [
            'label' => 'Ketua Yayasan',
            'description' => 'Pemantauan yayasan: dashboard eksekutif, laporan manajemen & keuangan, tunggakan, presensi GTK, kesiswaan, dan sarpras (hanya lihat)',
            'permissions' => [
                'announcements.view', 'messages.view', 'messages.create', 'messages.delete',
                'calendar.view', 'documents.view',
                'finance_reports.view', 'arrears.view', 'staff_attendance.view', 'student_affairs.view', 'facilities.view',
            ],
        ],
        'komite_sekolah' => [
            'label' => 'Komite Sekolah',
            'description' => 'Mitra sekolah: pengumuman, kalender akademik, pusat dokumen, dan pesan',
            'permissions' => [
                'announcements.view', 'messages.view', 'messages.create', 'messages.delete',
                'calendar.view', 'documents.view',
            ],
        ],
        'penjamin_mutu' => [
            'label' => 'Penjamin Mutu',
            'description' => 'Penjaminan mutu: memantau jadwal, jurnal mengajar, bobot nilai & KKM, rapor, presensi GTK, dan mengelola dokumen mutu',
            'permissions' => [
                ...self::STAFF_BASE,
                'documents.manage', 'schedules.view', 'journals.view', 'grade_weights.view', 'report_cards.view',
                'staff_attendance.view', 'student_affairs.view',
            ],
        ],
        'waka_sarpras' => [
            'label' => 'Waka Sarana & Prasarana',
            'description' => 'Sarana & prasarana: data ruang, inventaris, tindak lanjut laporan kerusakan, dan pantauan alat lab',
            'permissions' => [
                ...self::STAFF_BASE,
                'facilities.view', 'facilities.manage', 'lab_inventory.view',
            ],
        ],
        'koor_ekskul' => [
            'label' => 'Koordinator Ekstrakurikuler',
            'description' => 'Mengelola semua ekstrakurikuler & organisasi siswa: pembina, anggota, dan nilai ekskul',
            'permissions' => [
                ...self::STAFF_BASE,
                'students.view', 'classes.view',
                'extracurriculars.view', 'extracurriculars.assess', 'student_affairs.view', 'student_affairs.manage',
            ],
        ],
    ];

    public function up(): void
    {
        $now = now();

        foreach (self::ROLES as $name => $role) {
            DB::table('roles')->updateOrInsert(
                ['name' => $name],
                ['label' => $role['label'], 'description' => $role['description'], 'created_at' => $now, 'updated_at' => $now],
            );

            $roleId = DB::table('roles')->where('name', $name)->value('id');
            foreach (DB::table('permissions')->whereIn('name', $role['permissions'])->pluck('id') as $permissionId) {
                DB::table('permission_role')->insertOrIgnore(['permission_id' => $permissionId, 'role_id' => $roleId]);
            }
        }

        // Selaraskan label dengan jabatan di struktur organisasi.
        DB::table('roles')->where('name', 'waka')->update(['label' => 'Waka Kurikulum', 'updated_at' => $now]);
    }

    public function down(): void
    {
        $roleIds = DB::table('roles')->whereIn('name', array_keys(self::ROLES))->pluck('id');
        DB::table('permission_role')->whereIn('role_id', $roleIds)->delete();
        DB::table('role_user')->whereIn('role_id', $roleIds)->delete();
        DB::table('roles')->whereIn('id', $roleIds)->delete();

        DB::table('roles')->where('name', 'waka')->update(['label' => 'Wakil Kepala Sekolah', 'updated_at' => now()]);
    }
};
