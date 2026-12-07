<?php

use App\Support\PermissionMigration;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Perpustakaan: role Pustakawan, katalog buku, absen kunjungan (digital & buku tamu),
 * dan peminjaman buku untuk siswa, guru, serta tendik.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('library_books', function (Blueprint $table) {
            $table->id();
            $table->string('code', 50)->unique();
            $table->string('title', 255);
            $table->string('author', 150)->nullable();
            $table->string('publisher', 150)->nullable();
            $table->unsignedSmallInteger('published_year')->nullable();
            $table->string('isbn', 20)->nullable();
            $table->string('category', 100)->nullable();
            $table->string('shelf', 50)->nullable();
            $table->unsignedSmallInteger('copies')->default(1);
            $table->string('notes', 500)->nullable();
            $table->timestamps();

            $table->index('title');
            $table->index('category');
        });

        Schema::create('library_visits', function (Blueprint $table) {
            $table->id();
            $table->enum('member_type', ['siswa', 'guru', 'tendik', 'tamu']);
            $table->foreignId('student_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('teacher_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('staff_id')->nullable()->constrained('staff')->nullOnDelete();
            // Nama & keterangan (kelas/jabatan/instansi) disalin agar riwayat tetap terbaca.
            $table->string('name', 150);
            $table->string('detail', 150)->nullable();
            $table->string('purpose', 100);
            $table->enum('method', ['digital', 'manual']);
            $table->dateTime('visited_at');
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index('visited_at');
            $table->index(['member_type', 'visited_at']);
            $table->index(['student_id', 'visited_at']);
        });

        Schema::create('library_loans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('library_book_id')->constrained()->restrictOnDelete();
            $table->enum('member_type', ['siswa', 'guru', 'tendik']);
            $table->foreignId('student_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('teacher_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('staff_id')->nullable()->constrained('staff')->nullOnDelete();
            $table->string('borrower_name', 150);
            $table->string('borrower_detail', 150)->nullable();
            $table->date('borrowed_on');
            $table->date('due_on');
            $table->date('returned_on')->nullable();
            $table->string('notes', 500)->nullable();
            $table->foreignId('lent_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('received_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['returned_on', 'due_on']);
            $table->index(['library_book_id', 'returned_on']);
            $table->index(['student_id', 'returned_on']);
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE library_books ADD CONSTRAINT library_books_copies_check CHECK (copies BETWEEN 1 AND 9999)');
            DB::statement('ALTER TABLE library_books ADD CONSTRAINT library_books_year_check CHECK (published_year IS NULL OR published_year BETWEEN 1800 AND 2100)');
            // Kolom pemilik (student/teacher/staff) tidak bisa diberi CHECK di MySQL karena
            // dipakai aksi ON DELETE SET NULL; kecocokannya dengan member_type dijaga LibraryMember.
            DB::statement('ALTER TABLE library_loans ADD CONSTRAINT library_loans_dates_check CHECK (due_on >= borrowed_on AND (returned_on IS NULL OR returned_on >= borrowed_on))');
        }

        $now = now();
        DB::table('roles')->updateOrInsert(
            ['name' => 'pustakawan'],
            ['label' => 'Pustakawan', 'description' => 'Perpustakaan: katalog buku, absen pengunjung, dan peminjaman buku', 'created_at' => $now, 'updated_at' => $now],
        );

        PermissionMigration::grant([
            'library.view' => ['library', 'Melihat Data Perpustakaan', ['pustakawan', 'kepala_sekolah', 'waka']],
            'library.manage' => ['library', 'Mengelola Buku, Absen Pengunjung, dan Peminjaman', ['pustakawan']],
        ]);

        // Izin umum yang dimiliki semua tendik.
        $roleId = DB::table('roles')->where('name', 'pustakawan')->value('id');
        $common = ['announcements.view', 'messages.view', 'messages.create', 'messages.delete', 'staff_attendance.self', 'documents.view', 'damage_reports.create'];
        foreach (DB::table('permissions')->whereIn('name', $common)->pluck('id') as $permissionId) {
            DB::table('permission_role')->insertOrIgnore(['permission_id' => $permissionId, 'role_id' => $roleId]);
        }
    }

    public function down(): void
    {
        PermissionMigration::revoke(['library.view', 'library.manage']);
        DB::table('roles')->where('name', 'pustakawan')->delete();

        Schema::dropIfExists('library_loans');
        Schema::dropIfExists('library_visits');
        Schema::dropIfExists('library_books');
    }
};
