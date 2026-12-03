<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Add the two staff roles without reseeding or changing existing role permissions.
     */
    public function up(): void
    {
        $now = now();
        $moduleLabels = [
            'teachers' => 'Guru',
            'staff' => 'Tendik',
            'students' => 'Siswa',
            'classes' => 'Kelas',
            'majors' => 'Jurusan',
            'academic_years' => 'Tahun Ajaran',
            'announcements' => 'Pengumuman',
            'messages' => 'Pesan',
        ];
        $actionLabels = [
            'view' => 'Melihat',
            'create' => 'Menambah',
            'update' => 'Mengubah',
            'delete' => 'Menghapus',
        ];
        $roles = [
            'kepegawaian' => [
                'label' => 'Kepegawaian',
                'description' => 'Pengelolaan data guru dan tenaga kependidikan',
                'permissions' => [
                    'teachers.view', 'teachers.create', 'teachers.update',
                    'staff.view', 'staff.create', 'staff.update',
                    'announcements.view', 'messages.view', 'messages.create', 'messages.delete',
                ],
            ],
            'bkk' => [
                'label' => 'BKK',
                'description' => 'Bursa Kerja Khusus: akses data siswa, kelas, dan jurusan untuk layanan karier',
                'permissions' => [
                    'students.view', 'classes.view', 'majors.view', 'academic_years.view',
                    'announcements.view', 'messages.view', 'messages.create', 'messages.delete',
                ],
            ],
        ];

        foreach ($roles as $name => $definition) {
            $roleId = DB::table('roles')->where('name', $name)->value('id');

            if ($roleId === null) {
                $roleId = DB::table('roles')->insertGetId([
                    'name' => $name,
                    'label' => $definition['label'],
                    'description' => $definition['description'],
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            } else {
                DB::table('roles')->where('id', $roleId)->update([
                    'label' => $definition['label'],
                    'description' => $definition['description'],
                    'updated_at' => $now,
                ]);
            }

            foreach ($definition['permissions'] as $permissionName) {
                [$module, $action] = explode('.', $permissionName, 2);
                $permissionId = DB::table('permissions')->where('name', $permissionName)->value('id');

                if ($permissionId === null) {
                    $permissionId = DB::table('permissions')->insertGetId([
                        'name' => $permissionName,
                        'module' => $module,
                        'label' => ($actionLabels[$action] ?? ucfirst($action)).' '.($moduleLabels[$module] ?? $module),
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }

                DB::table('permission_role')->insertOrIgnore([
                    'role_id' => $roleId,
                    'permission_id' => $permissionId,
                ]);
            }
        }
    }

    public function down(): void
    {
        DB::table('roles')->whereIn('name', ['kepegawaian', 'bkk'])->delete();
    }
};
