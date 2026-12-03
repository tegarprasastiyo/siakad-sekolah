<?php

namespace Tests\Feature;

use App\Models\News;
use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class NewsTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        $role = Role::firstOrCreate(['name' => 'admin_sistem'], ['label' => 'Administrator Sistem']);
        $user = User::factory()->create(['name' => 'Redaktur Berita']);
        $user->roles()->attach($role->id);

        return $user;
    }

    private function viewer(): User
    {
        $role = Role::firstOrCreate(['name' => 'kepala_sekolah'], ['label' => 'Kepala Sekolah']);
        Permission::firstOrCreate(
            ['name' => 'settings.view'],
            ['module' => 'settings', 'label' => 'Melihat pengaturan'],
        );
        $role->permissions()->sync([
            Permission::where('name', 'settings.view')->value('id'),
        ]);

        $user = User::factory()->create(['name' => 'Kepala Sekolah']);
        $user->roles()->attach($role->id);

        return $user;
    }

    private function makeNews(array $attributes = []): News
    {
        return News::create(array_merge([
            'title' => 'Prestasi LKS Tingkat Provinsi',
            'slug' => 'prestasi-lks-tingkat-provinsi',
            'excerpt' => 'Tim siswa meraih juara.',
            'body' => '<p>Isi berita sekolah.</p>',
            'is_published' => true,
            'published_at' => now()->subDay(),
        ], $attributes));
    }

    public function test_guests_are_redirected_to_login(): void
    {
        $this->get(route('settings.berita.index'))->assertRedirect(route('login'));
    }

    public function test_users_without_permission_cannot_view_berita(): void
    {
        $this->actingAs(User::factory()->create())
            ->get(route('settings.berita.index'))
            ->assertForbidden();
    }

    public function test_users_without_permission_cannot_create_berita(): void
    {
        $this->actingAs(User::factory()->create())
            ->post(route('settings.berita.store'), ['title' => 'Judul'])
            ->assertForbidden();
    }

    public function test_users_with_view_permission_can_open_the_index(): void
    {
        $this->makeNews();

        $this->actingAs($this->viewer())
            ->get(route('settings.berita.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('settings/berita')
                ->has('news', 1)
                ->where('news.0.slug', 'prestasi-lks-tingkat-provinsi')
                ->where('can.create', false)
                ->where('can.update', false));
    }

    public function test_users_with_view_permission_cannot_create_berita(): void
    {
        $this->actingAs($this->viewer())
            ->post(route('settings.berita.store'), ['title' => 'Judul Baru'])
            ->assertForbidden();
    }

    public function test_admin_can_view_the_index(): void
    {
        $this->makeNews(['category' => 'Prestasi']);
        $this->makeNews([
            'title' => 'Kegiatan Jumat Bersih',
            'slug' => 'kegiatan-jumat-bersih',
            'is_published' => false,
            'published_at' => null,
        ]);

        $this->actingAs($this->admin())
            ->get(route('settings.berita.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('settings/berita')
                ->has('news', 2)
                ->where('can.create', true)
                ->where('can.delete', true)
                ->has('categories', 1)
                ->where('categories.0', 'Prestasi'));
    }

    public function test_admin_can_create_news(): void
    {
        $this->actingAs($this->admin())
            ->post(route('settings.berita.store'), [
                'title' => 'Gerakan Literasi Sekolah',
                'category' => 'Kegiatan',
                'excerpt' => 'Program membaca bulanan.',
                'body' => '<p>Program literasi dijalankan setiap Sabtu.</p>',
                'is_published' => true,
                'published_at' => now()->toDateString(),
            ])
            ->assertSessionHas('success');

        $this->assertDatabaseHas('news', [
            'slug' => 'gerakan-literasi-sekolah',
            'category' => 'Kegiatan',
            'is_published' => true,
        ]);

        $news = News::where('slug', 'gerakan-literasi-sekolah')->firstOrFail();
        $this->assertNotNull($news->author_id);
        $this->assertSame($this->latestAdminId(), $news->author_id);
    }

    public function test_duplicate_titles_produce_unique_slugs(): void
    {
        $this->actingAs($this->admin())->post(route('settings.berita.store'), [
            'title' => 'Pengumuman Libur',
            'body' => '<p>Isi</p>',
        ]);

        $this->actingAs($this->admin())->post(route('settings.berita.store'), [
            'title' => 'Pengumuman Libur',
            'body' => '<p>Isi kedua</p>',
        ]);

        $this->assertDatabaseHas('news', ['slug' => 'pengumuman-libur']);
        $this->assertDatabaseHas('news', ['slug' => 'pengumuman-libur-2']);
        $this->assertSame(2, News::count());
    }

    public function test_admin_can_update_news(): void
    {
        $news = $this->makeNews();

        $this->actingAs($this->admin())
            ->put(route('settings.berita.update', $news->slug), [
                'title' => 'Prestasi LKS Tingkat Provinsi 2026',
                'excerpt' => 'Diperbarui redaksi.',
                'body' => '<p>Isi terbaru.</p>',
                'is_published' => false,
            ])
            ->assertSessionHas('success');

        $news->refresh();

        $this->assertSame('prestasi-lks-tingkat-provinsi', $news->slug);
        $this->assertSame('Prestasi LKS Tingkat Provinsi 2026', $news->title);
        $this->assertSame('Diperbarui redaksi.', $news->excerpt);
        $this->assertFalse($news->is_published);
    }

    public function test_admin_can_delete_news(): void
    {
        $news = $this->makeNews();

        $this->actingAs($this->admin())
            ->delete(route('settings.berita.destroy', $news->slug))
            ->assertSessionHas('success');

        $this->assertDatabaseMissing('news', ['id' => $news->id]);
    }

    public function test_cover_is_stored_serialized_and_removable(): void
    {
        Storage::fake('public');

        $this->actingAs($this->admin())->post(route('settings.berita.store'), [
            'title' => 'Berita Dengan Sampul',
            'body' => '<p>Isi</p>',
            'is_published' => true,
            'cover' => UploadedFile::fake()->create('cover.jpg', 120, 'image/jpeg'),
        ])->assertSessionHas('success');

        $news = News::where('slug', 'berita-dengan-sampul')->firstOrFail();

        $this->assertNotNull($news->cover_path);
        $this->assertStringStartsWith('news/', $news->cover_path);
        $this->assertSame('/storage/'.$news->cover_path, $news->cover_url);
        Storage::disk('public')->assertExists($news->cover_path);

        $this->actingAs($this->admin())
            ->put(route('settings.berita.update', $news->slug), [
                'title' => 'Berita Dengan Sampul',
                'remove_cover' => '1',
            ])
            ->assertSessionHas('success');

        $news->refresh();

        $this->assertNull($news->cover_path);
        $this->assertNull($news->cover_url);
    }

    public function test_public_index_only_lists_published_news(): void
    {
        $this->makeNews();
        $this->makeNews([
            'title' => 'Masih Draf',
            'slug' => 'masih-draf',
            'is_published' => false,
            'published_at' => null,
        ]);
        $this->makeNews([
            'title' => 'Belum Waktunya',
            'slug' => 'belum-waktunya',
            'published_at' => now()->addDay(),
        ]);

        $this->get(route('news.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('berita/index')
                ->has('news.data', 1)
                ->where('news.data.0.slug', 'prestasi-lks-tingkat-provinsi'));
    }

    public function test_public_detail_shows_published_news(): void
    {
        $news = $this->makeNews();

        $this->get(route('news.show', $news->slug))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('berita/show')
                ->where('article.slug', $news->slug)
                ->where('article.body', '<p>Isi berita sekolah.</p>')
                ->has('related', 0));
    }

    public function test_public_detail_returns_404_for_drafts(): void
    {
        $news = $this->makeNews([
            'is_published' => false,
            'published_at' => null,
        ]);

        $this->get(route('news.show', $news->slug))->assertNotFound();
    }

    public function test_public_detail_returns_404_for_future_news(): void
    {
        $news = $this->makeNews(['published_at' => now()->addDay()]);

        $this->get(route('news.show', $news->slug))->assertNotFound();
    }

    public function test_landing_page_receives_latest_published_news(): void
    {
        $this->makeNews(['published_at' => now()->subDay(), 'title' => 'Terbaru']);
        $this->makeNews([
            'title' => 'Lebih Lama',
            'slug' => 'lebih-lama',
            'published_at' => now()->subDays(5),
        ]);
        $this->makeNews([
            'title' => 'Tidak Terbit',
            'slug' => 'tidak-terbit',
            'is_published' => false,
            'published_at' => null,
        ]);

        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('welcome')
                ->has('latestNews', 2)
                ->where('latestNews.0.title', 'Terbaru')
                ->where('latestNews.1.title', 'Lebih Lama'));
    }

    public function test_landing_page_falls_back_to_an_empty_news_list(): void
    {
        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('welcome')
                ->has('latestNews', 0));
    }

    private function latestAdminId(): int
    {
        return User::where('name', 'Redaktur Berita')->first()->id;
    }
}
