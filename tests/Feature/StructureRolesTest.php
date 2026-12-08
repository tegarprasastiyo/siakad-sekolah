<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class StructureRolesTest extends TestCase
{
    use RefreshDatabase;

    private const NEW_ROLES = ['ketua_yayasan', 'komite_sekolah', 'penjamin_mutu', 'waka_sarpras', 'koor_ekskul'];

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    /** @return array<string, array<int, string>> */
    private function grants(): array
    {
        return DB::table('roles')
            ->join('permission_role', 'roles.id', '=', 'permission_role.role_id')
            ->join('permissions', 'permissions.id', '=', 'permission_role.permission_id')
            ->whereIn('roles.name', self::NEW_ROLES)
            ->get(['roles.name as role', 'permissions.name as permission'])
            ->groupBy('role')
            ->map(fn ($rows) => $rows->pluck('permission')->sort()->values()->all())
            ->all();
    }

    public function test_migration_and_seeder_grant_the_same_permissions(): void
    {
        // Database berjalan sudah punya semua izin dasar; migrasi lalu menempelkannya ke peran baru.
        $this->seed(RolePermissionSeeder::class);
        $fromSeeder = $this->grants();
        $this->assertCount(5, $fromSeeder);

        $roleIds = DB::table('roles')->whereIn('name', self::NEW_ROLES)->pluck('id');
        DB::table('permission_role')->whereIn('role_id', $roleIds)->delete();
        $migration = require database_path('migrations/2026_12_08_000023_create_structure_roles.php');
        $migration->up();

        $this->assertEquals($fromSeeder, $this->grants());
        $this->assertSame('Waka Kurikulum', Role::where('name', 'waka')->value('label'));
    }

    public function test_each_new_role_reaches_its_own_pages_only(): void
    {
        $this->seed(RolePermissionSeeder::class);

        $yayasan = $this->userWithRole('ketua_yayasan');
        $this->actingAs($yayasan)->get('/reports/eksekutif')->assertOk();
        $this->actingAs($yayasan)->get('/keuangan/laporan')->assertOk();
        $this->actingAs($yayasan)->get('/keuangan/kasir')->assertForbidden();

        $komite = $this->userWithRole('komite_sekolah');
        $this->actingAs($komite)->get('/kalender')->assertOk();
        $this->actingAs($komite)->get('/keuangan/laporan')->assertForbidden();
        $this->actingAs($komite)->get('/reports/eksekutif')->assertForbidden();

        $mutu = $this->userWithRole('penjamin_mutu');
        $this->actingAs($mutu)->get('/journals')->assertOk();
        $this->actingAs($mutu)->get('/rapor')->assertOk();
        $this->actingAs($mutu)->get('/grades')->assertForbidden();

        $sarpras = $this->userWithRole('waka_sarpras');
        $this->actingAs($sarpras)->get('/sarpras/inventaris')->assertOk();
        $this->actingAs($sarpras)->post('/sarpras/ruang', [])->assertSessionHasErrors();
        $this->actingAs($sarpras)->get('/keuangan/laporan')->assertForbidden();

        $ekskul = $this->userWithRole('koor_ekskul');
        $this->actingAs($ekskul)->get('/kesiswaan/ekskul')->assertOk();
        $this->actingAs($ekskul)->post('/kesiswaan/ekskul', [])->assertSessionHasErrors();
        $this->actingAs($ekskul)->get('/sarpras/inventaris')->assertForbidden();
    }
}
