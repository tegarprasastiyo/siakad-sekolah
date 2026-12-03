<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('teaching_assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('study_group_id')->constrained()->cascadeOnDelete();
            $table->foreignId('subject_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('teacher_id')->nullable()->constrained('teachers')->nullOnDelete();
            $table->string('subject_code')->nullable();
            $table->string('nuptk')->nullable();
            $table->string('ptk_induk')->nullable();
            $table->string('kepegawaian')->nullable();
            $table->unsignedSmallInteger('jjm')->nullable();
            $table->unsignedSmallInteger('student_count')->nullable();
            $table->date('sk_date')->nullable();
            $table->string('sk_number')->nullable();
            $table->string('curriculum_status')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('teaching_assignments');
    }
};
