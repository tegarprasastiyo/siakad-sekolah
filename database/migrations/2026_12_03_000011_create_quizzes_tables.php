<?php

use App\Support\PermissionMigration;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * AK-04: kuis daring sederhana — pilihan ganda & isian singkat, jendela waktu dan
 * durasi per percobaan, penilaian otomatis. Satu percobaan per siswa per kuis.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('quizzes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('teacher_id')->constrained()->cascadeOnDelete();
            $table->foreignId('class_id')->constrained()->cascadeOnDelete();
            $table->foreignId('subject_id')->constrained()->cascadeOnDelete();
            $table->foreignId('academic_year_id')->constrained()->cascadeOnDelete();
            $table->string('title', 150);
            $table->text('instructions')->nullable();
            $table->dateTime('opens_at');
            $table->dateTime('closes_at');
            $table->unsignedSmallInteger('duration_minutes');
            $table->boolean('show_score')->default(true);
            // null = draf; soal hanya bisa diubah selama belum ada percobaan.
            $table->timestamp('published_at')->nullable();
            $table->enum('grade_type', ['harian', 'tugas', 'uts', 'uas', 'praktek'])->nullable();
            $table->timestamp('grades_pushed_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['class_id', 'opens_at']);
            $table->index(['teacher_id', 'created_at']);
        });

        Schema::create('quiz_questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('quiz_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('position');
            $table->enum('type', ['pg', 'isian']);
            $table->text('prompt');
            // PG: daftar pilihan + indeks jawaban benar. Isian: daftar jawaban yang diterima.
            $table->json('options')->nullable();
            $table->unsignedTinyInteger('correct_option')->nullable();
            $table->json('accepted_answers')->nullable();
            $table->unsignedTinyInteger('points')->default(1);
            $table->timestamps();

            $table->index(['quiz_id', 'position']);
        });

        Schema::create('quiz_attempts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('quiz_id')->constrained()->cascadeOnDelete();
            $table->foreignId('student_id')->constrained()->cascadeOnDelete();
            $table->dateTime('started_at');
            $table->dateTime('deadline_at');
            $table->dateTime('submitted_at')->nullable();
            $table->unsignedSmallInteger('earned_points')->nullable();
            $table->unsignedSmallInteger('max_points')->nullable();
            $table->decimal('score', 5, 2)->nullable();
            $table->boolean('needs_review')->default(false);
            $table->timestamps();

            $table->unique(['quiz_id', 'student_id']);
            $table->index(['student_id', 'submitted_at']);
        });

        Schema::create('quiz_answers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('quiz_attempt_id')->constrained()->cascadeOnDelete();
            $table->foreignId('quiz_question_id')->constrained()->cascadeOnDelete();
            $table->string('answer', 500)->nullable();
            $table->boolean('is_correct')->nullable();
            $table->unsignedTinyInteger('points_awarded')->nullable();
            $table->boolean('reviewed')->default(false);
            $table->timestamps();

            $table->unique(['quiz_attempt_id', 'quiz_question_id']);
            $table->index('quiz_question_id');
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE quizzes ADD CONSTRAINT quizzes_window_check CHECK (closes_at > opens_at)');
            DB::statement('ALTER TABLE quizzes ADD CONSTRAINT quizzes_duration_check CHECK (duration_minutes BETWEEN 1 AND 600)');
            DB::statement('ALTER TABLE quiz_questions ADD CONSTRAINT quiz_questions_points_check CHECK (points > 0)');
            DB::statement('ALTER TABLE quiz_attempts ADD CONSTRAINT quiz_attempts_deadline_check CHECK (deadline_at >= started_at)');
            DB::statement('ALTER TABLE quiz_attempts ADD CONSTRAINT quiz_attempts_score_check CHECK (score IS NULL OR (score >= 0 AND score <= 100))');
        }

        PermissionMigration::grant([
            'quizzes.view' => ['quizzes', 'Melihat Kuis', ['guru', 'waka', 'kepala_sekolah']],
            'quizzes.manage' => ['quizzes', 'Membuat & Mengelola Kuis', ['guru']],
            'quizzes.take' => ['quizzes', 'Mengerjakan Kuis', ['murid']],
        ]);
    }

    public function down(): void
    {
        PermissionMigration::revoke(['quizzes.view', 'quizzes.manage', 'quizzes.take']);

        Schema::dropIfExists('quiz_answers');
        Schema::dropIfExists('quiz_attempts');
        Schema::dropIfExists('quiz_questions');
        Schema::dropIfExists('quizzes');
    }
};
