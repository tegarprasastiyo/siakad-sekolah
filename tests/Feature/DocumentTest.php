<?php

namespace Tests\Feature;

use App\Models\Document;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DocumentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);
        Storage::fake('local');
    }

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    private function document(string $audience, array $roles = [], string $name = 'berkas.pdf', string $mime = 'application/pdf'): Document
    {
        $path = 'documents/'.uniqid().'.bin';
        Storage::disk('local')->put($path, 'isi');

        $document = new Document([
            'title' => "Dokumen {$audience}",
            'category' => 'sop',
            'audience' => $audience,
        ]);
        $document->forceFill([
            'file_path' => $path,
            'original_name' => $name,
            'mime_type' => $mime,
            'size' => 3,
        ])->save();
        $document->roles()->sync(Role::whereIn('name', $roles)->pluck('id'));

        return $document;
    }

    public function test_visibility_follows_audience(): void
    {
        $gtk = $this->document('gtk');
        $all = $this->document('semua');
        $bkOnly = $this->document('peran', ['bk']);

        $teacher = $this->userWithRole('guru');
        $this->actingAs($teacher)->get('/dokumen')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('documents/index')
                ->where('can_manage', false)
                ->has('documents.data', 2));

        $student = $this->userWithRole('murid');
        $this->actingAs($student)->get('/dokumen')
            ->assertInertia(fn (Assert $page) => $page
                ->has('documents.data', 1)
                ->where('documents.data.0.id', $all->id));
        $this->actingAs($student)->get("/dokumen/{$gtk->id}/unduh")->assertNotFound();
        $this->actingAs($student)->get("/dokumen/{$all->id}/unduh")->assertOk();

        $counselor = $this->userWithRole('bk');
        $this->actingAs($counselor)->get("/dokumen/{$bkOnly->id}/unduh")->assertOk();
        $this->actingAs($teacher)->get("/dokumen/{$bkOnly->id}/unduh")->assertNotFound();
    }

    public function test_preview_only_for_safe_types_and_file_path_is_hidden(): void
    {
        $pdf = $this->document('semua');
        $docx = $this->document('semua', name: 'rapat.docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        $teacher = $this->userWithRole('guru');

        $this->actingAs($teacher)->get("/dokumen/{$pdf->id}/lihat")
            ->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->actingAs($teacher)->get("/dokumen/{$docx->id}/lihat")->assertNotFound();

        $this->actingAs($teacher)->get('/dokumen')
            ->assertInertia(fn (Assert $page) => $page->missing('documents.data.0.file_path'));
    }

    public function test_manager_uploads_updates_and_deletes(): void
    {
        $operator = $this->userWithRole('operator');
        $bkRole = (string) Role::where('name', 'bk')->value('id');

        $this->actingAs($operator)->post('/dokumen', [
            'title' => 'SOP Konseling',
            'category' => 'sop',
            'audience' => 'peran',
            'role_ids' => [$bkRole],
            'file' => UploadedFile::fake()->create('sop.pdf', 100, 'application/pdf'),
        ])->assertRedirect()->assertSessionHasNoErrors();

        $document = Document::firstOrFail();
        $this->assertSame(['bk'], $document->roles()->pluck('name')->all());
        Storage::disk('local')->assertExists($document->file_path);
        $oldPath = $document->file_path;

        $this->actingAs($operator)->post("/dokumen/{$document->id}", [
            '_method' => 'put',
            'title' => 'SOP Konseling 2027',
            'category' => 'sop',
            'audience' => 'semua',
            'file' => UploadedFile::fake()->create('sop-baru.pdf', 50, 'application/pdf'),
        ])->assertRedirect()->assertSessionHasNoErrors();

        $document->refresh();
        $this->assertSame('SOP Konseling 2027', $document->title);
        $this->assertSame(0, $document->roles()->count());
        Storage::disk('local')->assertMissing($oldPath);
        Storage::disk('local')->assertExists($document->file_path);

        $this->actingAs($operator)->delete("/dokumen/{$document->id}")->assertRedirect();
        $this->assertDatabaseMissing('documents', ['id' => $document->id]);
        Storage::disk('local')->assertMissing($document->file_path);
    }

    public function test_rejects_disallowed_files_and_non_managers(): void
    {
        $operator = $this->userWithRole('operator');
        $this->actingAs($operator)->post('/dokumen', [
            'title' => 'Skrip',
            'category' => 'lainnya',
            'audience' => 'gtk',
            'file' => UploadedFile::fake()->create('jahat.html', 10, 'text/html'),
        ])->assertSessionHasErrors('file');

        $this->actingAs($operator)->post('/dokumen', [
            'title' => 'Tanpa peran',
            'category' => 'lainnya',
            'audience' => 'peran',
            'file' => UploadedFile::fake()->create('a.pdf', 10, 'application/pdf'),
        ])->assertSessionHasErrors('role_ids');

        $teacher = $this->userWithRole('guru');
        $this->actingAs($teacher)->post('/dokumen', [
            'title' => 'Coba',
            'category' => 'sop',
            'audience' => 'gtk',
            'file' => UploadedFile::fake()->create('a.pdf', 10, 'application/pdf'),
        ])->assertForbidden();

        $this->assertSame(0, Document::count());
    }
}
