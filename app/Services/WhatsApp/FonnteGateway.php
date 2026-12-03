<?php

namespace App\Services\WhatsApp;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

/**
 * Pengirim WhatsApp lewat Fonnte (https://fonnte.com). Token hanya dibaca dari .env.
 */
class FonnteGateway implements WhatsAppGateway
{
    public function __construct(
        private readonly string $token,
        private readonly string $endpoint,
    ) {}

    public function send(string $phone, string $message): bool
    {
        try {
            $response = Http::asForm()
                ->withHeaders(['Authorization' => $this->token])
                ->timeout(15)
                ->post($this->endpoint, [
                    'target' => $phone,
                    'message' => $message,
                    'countryCode' => '62',
                ]);
        } catch (ConnectionException $e) {
            throw new RuntimeException('Fonnte tidak bisa dihubungi: '.$e->getMessage(), previous: $e);
        }

        if ($response->serverError() || $response->status() === 429) {
            throw new RuntimeException("Fonnte membalas HTTP {$response->status()}");
        }

        if ($response->json('status') !== true) {
            // Ditolak permanen (nomor salah, token tidak valid, kuota habis): dicatat tanpa nomor lengkap.
            Log::warning('WhatsApp ditolak Fonnte', [
                'target' => PhoneNumber::mask($phone),
                'reason' => (string) $response->json('reason', $response->body()),
            ]);

            return false;
        }

        return true;
    }
}
