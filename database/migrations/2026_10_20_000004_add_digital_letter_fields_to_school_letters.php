<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('school_letters', function (Blueprint $table) {
            $table->string('template_key', 60)->nullable()->after('type');
            $table->json('letter_data')->nullable()->after('attachment_name');
        });
    }

    public function down(): void
    {
        Schema::table('school_letters', function (Blueprint $table) {
            $table->dropColumn(['template_key', 'letter_data']);
        });
    }
};
