<?php

namespace App\Services\Payments;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Midtrans Snap (redirect). Server key hanya dari .env dan tidak pernah dikirim ke browser.
 * Dokumentasi: https://docs.midtrans.com/reference/snap-api
 */
class MidtransGateway
{
    /** Kanal yang ditawarkan: VA bank, QRIS, dan e-wallet. */
    public const ENABLED_PAYMENTS = [
        'bca_va', 'bni_va', 'bri_va', 'permata_va', 'echannel', 'cimb_va', 'other_va',
        'qris', 'gopay', 'shopeepay',
    ];

    /** Batas waktu bayar sebuah pesanan. */
    public const EXPIRY_HOURS = 24;

    public function __construct(
        private readonly string $serverKey,
        private readonly bool $production,
    ) {}

    public function enabled(): bool
    {
        return $this->serverKey !== '';
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array{token: string, redirect_url: string}
     */
    public function createTransaction(array $payload): array
    {
        $url = $this->production
            ? 'https://app.midtrans.com/snap/v1/transactions'
            : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

        try {
            $response = Http::withBasicAuth($this->serverKey, '')
                ->acceptJson()
                ->asJson()
                ->timeout(20)
                ->post($url, $payload);
        } catch (ConnectionException $e) {
            throw new RuntimeException('Midtrans tidak bisa dihubungi.', previous: $e);
        }

        if (! $response->successful() || ! is_string($response->json('token')) || ! is_string($response->json('redirect_url'))) {
            throw new RuntimeException('Midtrans menolak permintaan (HTTP '.$response->status().'): '.implode('; ', (array) $response->json('error_messages', [])));
        }

        return ['token' => $response->json('token'), 'redirect_url' => $response->json('redirect_url')];
    }

    /**
     * Tanda tangan notifikasi: SHA512(order_id + status_code + gross_amount + server_key).
     *
     * @param  array<string, mixed>  $payload
     */
    public function hasValidSignature(array $payload): bool
    {
        if (! $this->enabled()) {
            return false;
        }

        foreach (['order_id', 'status_code', 'gross_amount', 'signature_key'] as $key) {
            if (! isset($payload[$key]) || ! is_string($payload[$key])) {
                return false;
            }
        }

        $expected = hash('sha512', $payload['order_id'].$payload['status_code'].$payload['gross_amount'].$this->serverKey);

        return hash_equals($expected, strtolower($payload['signature_key']));
    }
}
