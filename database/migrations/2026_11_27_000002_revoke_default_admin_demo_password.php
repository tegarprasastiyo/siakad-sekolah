<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        $user = DB::table('users')
            ->where('email', 'admin@sekolah.id')
            ->first(['id', 'password']);

        if ($user === null || ! Hash::check('password', $user->password)) {
            return;
        }

        DB::table('users')->where('id', $user->id)->update([
            'password' => Hash::make(Str::random(64)),
            'updated_at' => now(),
        ]);
    }

    public function down(): void
    {
        // A revoked demo password must never be restored by rollback.
    }
};
