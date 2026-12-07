<?php

use App\Support\PermissionMigration;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Bidang kesiswaan (Waka Kesiswaan): ekstrakurikuler & organisasi siswa (OSIS/MPK),
 * prestasi siswa, dan beasiswa/PIP — mengacu Permendikbud 39/2008 (pembinaan kesiswaan),
 * Permendikbud 62/2014 (ekstrakurikuler; Pramuka wajib) dan Permendikbud 10/2020 (PIP).
 */
return new class extends Migration
{
    private const ROLE = [
        'name' => 'waka_kesiswaan',
        'label' => 'Waka Kesiswaan',
        'description' => 'Pembinaan kesiswaan: tata tertib & kedisiplinan, ekstrakurikuler & OSIS, prestasi, beasiswa/PIP, dan pemantauan kehadiran siswa',
    ];

    /** Izin yang sudah ada, diberikan ke peran baru. */
    private const EXISTING_FOR_ROLE = [
        'students.view', 'classes.view', 'majors.view', 'academic_years.view', 'attendances.view',
        'discipline.view', 'discipline.create', 'discipline.update',
        'violation_types.view', 'violation_types.create', 'violation_types.update', 'violation_types.delete',
        'student_notes.view',
        'announcements.view', 'announcements.create', 'announcements.update', 'announcements.delete',
        'calendar.view', 'calendar.create', 'calendar.update', 'calendar.delete',
        'bkk.view', 'documents.view', 'staff_attendance.self', 'damage_reports.create',
        'messages.view', 'messages.create', 'messages.delete',
    ];

    public function up(): void
    {
        Schema::create('extracurriculars', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120)->unique();
            $table->enum('category', ['wajib', 'pilihan', 'organisasi'])->default('pilihan');
            $table->foreignId('coach_teacher_id')->nullable()->constrained('teachers')->nullOnDelete();
            $table->string('schedule', 120)->nullable();
            $table->string('location', 120)->nullable();
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index('coach_teacher_id');
        });

        Schema::create('extracurricular_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('extracurricular_id')->constrained()->cascadeOnDelete();
            $table->foreignId('student_id')->constrained()->cascadeOnDelete();
            $table->foreignId('academic_year_id')->constrained()->restrictOnDelete();
            $table->string('position', 60)->nullable();
            $table->enum('predicate', ['SB', 'B', 'C', 'K'])->nullable();
            $table->string('description', 255)->nullable();
            $table->timestamps();

            $table->unique(['extracurricular_id', 'student_id', 'academic_year_id'], 'extracurricular_member_unique');
            $table->index(['student_id', 'academic_year_id']);
        });

        Schema::create('student_achievements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained()->cascadeOnDelete();
            $table->foreignId('academic_year_id')->constrained()->restrictOnDelete();
            $table->foreignId('extracurricular_id')->nullable()->constrained()->nullOnDelete();
            $table->string('title', 200);
            $table->enum('field', ['akademik', 'non_akademik']);
            $table->enum('level', ['sekolah', 'kecamatan', 'kabupaten', 'provinsi', 'nasional', 'internasional']);
            $table->string('rank', 60);
            $table->string('organizer', 150)->nullable();
            $table->date('achieved_on');
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['academic_year_id', 'achieved_on']);
            $table->index('student_id');
        });

        Schema::create('scholarships', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained()->cascadeOnDelete();
            $table->foreignId('academic_year_id')->constrained()->restrictOnDelete();
            $table->enum('program', ['pip', 'pemda', 'yayasan', 'swasta', 'lainnya']);
            $table->string('provider', 150)->nullable();
            $table->decimal('amount', 12, 2)->nullable();
            $table->enum('status', ['diusulkan', 'ditetapkan', 'dicairkan', 'ditolak'])->default('diusulkan');
            $table->date('decided_on')->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['academic_year_id', 'status']);
            $table->index('student_id');
        });

        $now = now();
        DB::table('roles')->updateOrInsert(
            ['name' => self::ROLE['name']],
            ['label' => self::ROLE['label'], 'description' => self::ROLE['description'], 'created_at' => $now, 'updated_at' => $now],
        );

        $roleId = DB::table('roles')->where('name', self::ROLE['name'])->value('id');
        foreach (DB::table('permissions')->whereIn('name', self::EXISTING_FOR_ROLE)->pluck('id') as $permissionId) {
            DB::table('permission_role')->insertOrIgnore(['permission_id' => $permissionId, 'role_id' => $roleId]);
        }

        PermissionMigration::grant([
            'student_affairs.view' => ['student_affairs', 'Melihat Rekap Kesiswaan, Prestasi & Beasiswa', ['waka_kesiswaan', 'kepala_sekolah', 'operator']],
            'student_affairs.manage' => ['student_affairs', 'Mengelola Ekskul/OSIS, Prestasi & Beasiswa', ['waka_kesiswaan', 'operator']],
            'extracurriculars.view' => ['student_affairs', 'Melihat Ekstrakurikuler & Organisasi Siswa', ['waka_kesiswaan', 'kepala_sekolah', 'operator', 'guru']],
            'extracurriculars.assess' => ['student_affairs', 'Mengisi Anggota & Nilai Ekskul Binaan', ['waka_kesiswaan', 'operator', 'guru']],
        ]);
    }

    public function down(): void
    {
        PermissionMigration::revoke(['student_affairs.view', 'student_affairs.manage', 'extracurriculars.view', 'extracurriculars.assess']);
        DB::table('roles')->where('name', self::ROLE['name'])->delete();

        Schema::dropIfExists('scholarships');
        Schema::dropIfExists('student_achievements');
        Schema::dropIfExists('extracurricular_members');
        Schema::dropIfExists('extracurriculars');
    }
};
