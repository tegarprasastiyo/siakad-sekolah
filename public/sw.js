/*
 * Service worker SIAKAD (PWA).
 * Halaman & data TIDAK disimpan di cache: isinya pribadi (nilai, tagihan, konseling) dan
 * perangkat bisa dipakai bergantian. Yang di-cache hanya aset build Vite (nama berhash,
 * tidak pernah berubah isinya) dan halaman offline.
 */
const VERSION = 'v1';
const ASSET_CACHE = `siakad-assets-${VERSION}`;
const SHELL_CACHE = `siakad-shell-${VERSION}`;
const OFFLINE_URL = '/offline.html';
const SHELL = [OFFLINE_URL, '/icons/icon-192.png', '/favicon.svg'];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(SHELL_CACHE)
            .then((cache) => cache.addAll(SHELL))
            .then(() => self.skipWaiting()),
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) =>
                Promise.all(
                    keys
                        .filter(
                            (key) =>
                                key.startsWith('siakad-') &&
                                key !== ASSET_CACHE &&
                                key !== SHELL_CACHE,
                        )
                        .map((key) => caches.delete(key)),
                ),
            )
            .then(() => self.clients.claim()),
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    // Navigasi halaman: selalu dari jaringan; bila offline tampilkan halaman offline.
    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request).catch(() => caches.match(OFFLINE_URL)),
        );
        return;
    }

    // Aset build berhash: cache-first.
    if (url.pathname.startsWith('/build/assets/')) {
        event.respondWith(
            caches.open(ASSET_CACHE).then(async (cache) => {
                const cached = await cache.match(request);
                if (cached) return cached;

                const response = await fetch(request);
                if (response.ok) cache.put(request, response.clone());

                return response;
            }),
        );
    }
});
