<?php

namespace App\Services\WhatsApp;

class WhatsApp
{
    public static function enabled(): bool
    {
        return in_array(config('services.whatsapp.driver'), ['fonnte', 'log'], true);
    }
}
