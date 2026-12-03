<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private const PERMISSIONS = [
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
        'settings.view', 'pmb.view', 'pmb.update',
        'letters.view', 'letters.create', 'letters.update', 'letters.delete',
    ];

    public function up(): void
    {
        $roleId = DB::table('roles')->where('name', 'operator')->value('id');

        if ($roleId === null) {
            return;
        }

        $permissionIds = DB::table('permissions')
            ->whereIn('name', self::PERMISSIONS)
            ->pluck('id');

        DB::table('permission_role')->where('role_id', $roleId)->delete();

        foreach ($permissionIds as $permissionId) {
            DB::table('permission_role')->insert([
                'role_id' => $roleId,
                'permission_id' => $permissionId,
            ]);
        }
    }

    public function down(): void
    {
        // Keep the restricted permission set; restoring global access would be unsafe.
    }
};
