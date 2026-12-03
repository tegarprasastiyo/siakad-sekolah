/**
 * Daftarkan service worker PWA. Hanya di build produksi: saat `npm run dev` aset datang
 * dari server Vite sehingga cache tidak berguna dan bisa membingungkan.
 */
export function registerServiceWorker(): void {
    if (
        !import.meta.env.PROD ||
        typeof window === 'undefined' ||
        !('serviceWorker' in navigator)
    ) {
        return;
    }

    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {
            // Gagal mendaftar tidak mengganggu aplikasi; cukup tanpa mode offline.
        });
    });
}
