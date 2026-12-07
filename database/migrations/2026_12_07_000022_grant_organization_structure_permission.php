<?php

use App\Support\PermissionMigration;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        PermissionMigration::grant([
            'organization_structure.update' => ['settings', 'Mengubah Struktur Organisasi & Foto Personel', ['admin_sistem', 'operator']],
        ]);
    }

    public function down(): void
    {
        PermissionMigration::revoke(['organization_structure.update']);
    }
};
