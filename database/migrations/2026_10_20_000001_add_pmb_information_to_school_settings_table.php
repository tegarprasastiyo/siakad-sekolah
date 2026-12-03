<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('school_settings', function (Blueprint $table) {
            $table->date('pmb_open_date')->nullable();
            $table->date('pmb_close_date')->nullable();
            $table->unsignedInteger('pmb_quota')->nullable();
            $table->unsignedBigInteger('pmb_fee')->nullable();
            $table->json('pmb_requirements')->nullable();
            $table->string('pmb_contact_name')->nullable();
            $table->string('pmb_contact_phone', 30)->nullable();
            $table->string('pmb_contact_email')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('school_settings', function (Blueprint $table) {
            $table->dropColumn([
                'pmb_open_date', 'pmb_close_date', 'pmb_quota', 'pmb_fee',
                'pmb_requirements', 'pmb_contact_name', 'pmb_contact_phone', 'pmb_contact_email',
            ]);
        });
    }
};
