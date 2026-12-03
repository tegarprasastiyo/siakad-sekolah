<?php

namespace App\Jobs;

use App\Services\WhatsApp\WhatsAppGateway;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

/**
 * Pengiriman WhatsApp lewat antrean agar halaman tidak menunggu API pihak ketiga.
 */
class SendWhatsAppMessage implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    /** @var array<int, int> */
    public array $backoff = [60, 300];

    public function __construct(
        public string $phone,
        public string $message,
    ) {
        $this->afterCommit();
    }

    public function handle(WhatsAppGateway $gateway): void
    {
        $gateway->send($this->phone, $this->message);
    }
}
