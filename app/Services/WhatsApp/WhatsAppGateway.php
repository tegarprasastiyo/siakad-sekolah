<?php

namespace App\Services\WhatsApp;

interface WhatsAppGateway
{
    /**
     * Kirim satu pesan teks. Melempar exception bila gagal sementara (agar job dicoba ulang),
     * dan mengembalikan false bila ditolak permanen (mis. nomor tidak terdaftar WhatsApp).
     */
    public function send(string $phone, string $message): bool;
}
