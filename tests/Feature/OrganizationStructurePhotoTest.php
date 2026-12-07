<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\SchoolSetting;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class OrganizationStructurePhotoTest extends TestCase
{
    use RefreshDatabase;

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    public function test_admin_and_operator_can_upload_and_remove_structure_photos(): void
    {
        $this->seed(RolePermissionSeeder::class);
        Storage::fake('public');

        foreach (['admin_sistem', 'operator'] as $role) {
            $user = $this->userWithRole($role);

            $this->actingAs($user)->get('/struktur-organisasi')
                ->assertInertia(fn (Assert $page) => $page->where('canEdit', true));

            $this->actingAs($user)->post('/struktur-organisasi/foto', [
                'path' => 'committee',
                'photo' => UploadedFile::fake()->image('komite.jpg', 300, 300),
            ])->assertRedirect()->assertSessionHas('success');

            $photo = SchoolSetting::current()->fresh()->organization_structure['committee']['photo_path'] ?? null;
            $this->assertNotNull($photo, $role);
            Storage::disk('public')->assertExists($photo);

            $this->actingAs($user)->delete('/struktur-organisasi/foto', ['path' => 'committee'])
                ->assertRedirect();
            Storage::disk('public')->assertMissing($photo);
        }
    }

    public function test_other_roles_cannot_change_structure_photos(): void
    {
        $this->seed(RolePermissionSeeder::class);
        Storage::fake('public');
        $guru = $this->userWithRole('guru');

        $this->actingAs($guru)->get('/struktur-organisasi')
            ->assertInertia(fn (Assert $page) => $page->where('canEdit', false));

        $this->actingAs($guru)->post('/struktur-organisasi/foto', [
            'path' => 'committee',
            'photo' => UploadedFile::fake()->image('komite.jpg'),
        ])->assertForbidden();
    }
}
