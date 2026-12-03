<?php

use App\Support\PermissionMigration;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * BKK (P2): mitra industri, penempatan PKL, dan penelusuran alumni (keterserapan kerja).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('industry_partners', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150)->unique();
            $table->string('sector', 100)->nullable();
            $table->string('address', 500)->nullable();
            $table->string('contact_person', 100)->nullable();
            $table->string('phone', 30)->nullable();
            $table->string('email', 150)->nullable();
            $table->string('mou_number', 100)->nullable();
            $table->date('mou_until')->nullable();
            $table->boolean('is_active')->default(true);
            $table->string('notes', 500)->nullable();
            $table->timestamps();
        });

        Schema::create('internships', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained()->cascadeOnDelete();
            $table->foreignId('industry_partner_id')->constrained()->restrictOnDelete();
            $table->foreignId('academic_year_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('supervisor_id')->nullable()->constrained('teachers')->nullOnDelete();
            $table->string('mentor_name', 100)->nullable();
            $table->date('start_date');
            $table->date('end_date');
            $table->enum('status', ['direncanakan', 'berjalan', 'selesai', 'batal'])->default('direncanakan');
            $table->decimal('score', 5, 2)->nullable();
            $table->string('notes', 500)->nullable();
            $table->timestamps();

            $table->index(['status', 'start_date']);
            $table->index(['student_id', 'start_date']);
        });

        Schema::create('alumni', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->nullable()->unique()->constrained()->nullOnDelete();
            $table->string('name', 150);
            $table->string('nis', 30)->nullable();
            $table->foreignId('major_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedSmallInteger('graduation_year');
            $table->string('phone', 30)->nullable();
            $table->enum('activity', ['belum_terdata', 'bekerja', 'kuliah', 'wirausaha', 'mencari_kerja', 'lainnya'])->default('belum_terdata');
            $table->string('institution', 150)->nullable();
            $table->string('position', 100)->nullable();
            $table->foreignId('industry_partner_id')->nullable()->constrained()->nullOnDelete();
            $table->boolean('is_linear')->nullable();
            $table->date('traced_at')->nullable();
            $table->string('notes', 500)->nullable();
            $table->timestamps();

            $table->index(['graduation_year', 'activity']);
            $table->index('name');
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE internships ADD CONSTRAINT internships_dates_check CHECK (end_date >= start_date)');
            DB::statement('ALTER TABLE internships ADD CONSTRAINT internships_score_check CHECK (score IS NULL OR score BETWEEN 0 AND 100)');
            DB::statement('ALTER TABLE alumni ADD CONSTRAINT alumni_year_check CHECK (graduation_year BETWEEN 1950 AND 2100)');
        }

        PermissionMigration::grant([
            'bkk.view' => ['bkk', 'Melihat Data BKK (Mitra, PKL, Alumni)', ['bkk', 'kepala_sekolah', 'waka']],
            'bkk.manage' => ['bkk', 'Mengelola Mitra Industri, PKL, dan Alumni', ['bkk']],
        ]);
    }

    public function down(): void
    {
        PermissionMigration::revoke(['bkk.view', 'bkk.manage']);

        Schema::dropIfExists('alumni');
        Schema::dropIfExists('internships');
        Schema::dropIfExists('industry_partners');
    }
};
