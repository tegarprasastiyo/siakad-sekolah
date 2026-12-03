<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PwaTest extends TestCase
{
    use RefreshDatabase;

    public function test_pages_link_the_manifest_and_assets_exist(): void
    {
        $this->get('/login')
            ->assertOk()
            ->assertSee('<link rel="manifest" href="/manifest.webmanifest">', false)
            ->assertSee('<meta name="theme-color" content="#e54728">', false);

        $manifest = json_decode((string) file_get_contents(public_path('manifest.webmanifest')), true, flags: JSON_THROW_ON_ERROR);
        $this->assertSame('standalone', $manifest['display']);

        foreach ($manifest['icons'] as $icon) {
            $this->assertFileExists(public_path(ltrim($icon['src'], '/')));
        }

        $this->assertFileExists(public_path('offline.html'));
    }

    public function test_service_worker_never_caches_pages(): void
    {
        $worker = (string) file_get_contents(public_path('sw.js'));

        // Navigasi harus network-only (data pribadi), hanya aset build yang di-cache.
        $this->assertStringContainsString("request.mode === 'navigate'", $worker);
        $this->assertStringContainsString("url.pathname.startsWith('/build/assets/')", $worker);
    }
}
