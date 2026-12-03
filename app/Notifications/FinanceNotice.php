<?php

namespace App\Notifications;

/**
 * KEU-05/06: kabar keuangan (bukti transfer masuk, pembayaran diterima/ditolak, pengingat jatuh tempo).
 * Isi pesan sengaja ringkas: tanpa nomor rekening atau data pembayaran lain.
 */
class FinanceNotice extends PortalNotice
{
    public function __construct(string $title, string $body, string $link, bool $mail = true)
    {
        parent::__construct($title, $body, $link, $mail, 'keuangan', whatsapp: true);
    }
}
