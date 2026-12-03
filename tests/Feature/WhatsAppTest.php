<?php

namespace Tests\Feature;

use App\Jobs\SendWhatsAppMessage;
use App\Models\Guardian;
use App\Models\Role;
use App\Models\User;
use App\Notifications\FinanceNotice;
use App\Notifications\PortalNotice;
use App\Services\WhatsApp\FonnteGateway;
use App\Services\WhatsApp\PhoneNumber;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use RuntimeException;
use Tests\TestCase;

class WhatsAppTest extends TestCase
{
    use RefreshDatabase;

    private function parentWithPhone(?string $phone): User
    {
        $this->seed(RolePermissionSeeder::class);
        $user = User::factory()->create();
        $user->roles()->attach(Role::where('name', 'orang_tua')->value('id'));
        Guardian::create(['name' => $user->name, 'user_id' => $user->id, 'phone' => $phone]);

        return $user;
    }

    public function test_phone_numbers_are_normalized(): void
    {
        $this->assertSame('6281234567890', PhoneNumber::normalize('0812-3456-7890'));
        $this->assertSame('6281234567890', PhoneNumber::normalize('+62 812 3456 7890'));
        $this->assertSame('6281234567890', PhoneNumber::normalize('81234567890'));
        $this->assertNull(PhoneNumber::normalize('021-555-1234'), 'Nomor telepon rumah bukan WhatsApp.');
        $this->assertNull(PhoneNumber::normalize(null));
        $this->assertSame('6281******890', PhoneNumber::mask('6281234567890'));
    }

    public function test_finance_notice_queues_whatsapp_when_enabled(): void
    {
        config(['services.whatsapp.driver' => 'log']);
        Queue::fake();
        $parent = $this->parentWithPhone('0812 3456 7890');

        $parent->notify(new FinanceNotice('Pembayaran diterima', 'Pembayaran SPP Juli sudah diverifikasi.', '/anak-saya/tagihan'));

        Queue::assertPushed(SendWhatsAppMessage::class, fn (SendWhatsAppMessage $job) => $job->phone === '6281234567890'
            && str_contains($job->message, '*Pembayaran diterima*'));
    }

    public function test_no_whatsapp_when_disabled_unrequested_or_without_phone(): void
    {
        Queue::fake();
        $parent = $this->parentWithPhone('081234567890');

        config(['services.whatsapp.driver' => 'off']);
        $parent->notify(new FinanceNotice('A', 'B', '/x'));

        config(['services.whatsapp.driver' => 'log']);
        $parent->notify(new PortalNotice('Info umum', 'Tidak penting', '/x'));

        $other = User::factory()->create();
        Guardian::create(['name' => $other->name, 'user_id' => $other->id, 'phone' => null]);
        $other->notify(new FinanceNotice('A', 'B', '/x'));

        Queue::assertNothingPushed();
        $this->assertSame(3, \DB::table('notifications')->count(), 'Lonceng notifikasi tetap terisi.');
    }

    public function test_fonnte_gateway_handles_responses(): void
    {
        Http::fake([
            'api.fonnte.test/ok' => Http::response(['status' => true]),
            'api.fonnte.test/rejected' => Http::response(['status' => false, 'reason' => 'target invalid']),
            'api.fonnte.test/down' => Http::response('', 503),
        ]);

        $this->assertTrue((new FonnteGateway('token-uji', 'https://api.fonnte.test/ok'))->send('6281234567890', 'halo'));
        Http::assertSent(fn ($request) => $request->hasHeader('Authorization', 'token-uji')
            && $request['target'] === '6281234567890');

        $this->assertFalse((new FonnteGateway('token-uji', 'https://api.fonnte.test/rejected'))->send('6281234567890', 'halo'));

        $this->expectException(RuntimeException::class);
        (new FonnteGateway('token-uji', 'https://api.fonnte.test/down'))->send('6281234567890', 'halo');
    }
}
