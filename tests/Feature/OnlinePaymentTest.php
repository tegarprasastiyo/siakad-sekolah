<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\FeeType;
use App\Models\Guardian;
use App\Models\Invoice;
use App\Models\Major;
use App\Models\OnlinePayment;
use App\Models\Payment;
use App\Models\Role;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\User;
use App\Notifications\FinanceNotice;
use App\Services\InvoiceLedger;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class OnlinePaymentTest extends TestCase
{
    use RefreshDatabase;

    private const SERVER_KEY = 'SB-Mid-server-UJI';

    private Student $student;

    private User $parent;

    private Invoice $invoice;

    protected function setUp(): void
    {
        parent::setUp();

        config(['services.midtrans.server_key' => self::SERVER_KEY, 'services.midtrans.is_production' => false]);
        $this->seed(RolePermissionSeeder::class);

        $year = AcademicYear::create(['name' => '2026/2027', 'semester' => 'ganjil', 'is_active' => true]);
        $major = Major::create(['code' => 'TKJ', 'name' => 'TKJ']);
        $class = SchoolClass::create(['name' => 'X TKJ 1', 'major_id' => $major->id, 'academic_year_id' => $year->id]);
        $fee = FeeType::create(['name' => 'SPP', 'billing_cycle' => 'bulanan', 'amount' => 250000, 'is_active' => true]);
        $this->student = Student::create(['name' => 'Siswa A', 'nis' => 'P001', 'gender' => 'L', 'status' => 'aktif', 'class_id' => $class->id]);

        $this->parent = User::factory()->create();
        $this->parent->roles()->attach(Role::where('name', 'orang_tua')->value('id'));
        $guardian = Guardian::create(['name' => $this->parent->name, 'user_id' => $this->parent->id]);
        $guardian->students()->attach($this->student->id, ['relation' => 'ibu']);

        $this->invoice = Invoice::create([
            'student_id' => $this->student->id, 'fee_type_id' => $fee->id, 'title' => 'SPP Desember 2026',
            'period' => '2026-12', 'amount' => 250000, 'due_date' => '2026-12-10',
        ]);
    }

    private function fakeSnap(): void
    {
        Http::fake([
            'app.sandbox.midtrans.com/snap/v1/transactions' => Http::response([
                'token' => 'snap-token-uji',
                'redirect_url' => 'https://app.sandbox.midtrans.com/snap/v4/redirection/snap-token-uji',
            ], 201),
        ]);
    }

    /** @return array<string, string> */
    private function notification(OnlinePayment $order, string $status, string $statusCode = '200', ?string $gross = null): array
    {
        $gross ??= number_format($order->amount, 2, '.', '');

        return [
            'order_id' => $order->order_id,
            'status_code' => $statusCode,
            'gross_amount' => $gross,
            'transaction_status' => $status,
            'payment_type' => 'bank_transfer',
            'transaction_id' => 'trx-123',
            'fraud_status' => 'accept',
            'signature_key' => hash('sha512', $order->order_id.$statusCode.$gross.self::SERVER_KEY),
        ];
    }

    private function createOrder(): OnlinePayment
    {
        $this->fakeSnap();
        $this->actingAs($this->parent)
            ->post("/anak-saya/tagihan/{$this->invoice->id}/bayar-online", [], ['X-Inertia' => 'true'])
            ->assertStatus(409)
            ->assertHeader('X-Inertia-Location', 'https://app.sandbox.midtrans.com/snap/v4/redirection/snap-token-uji');

        return OnlinePayment::firstOrFail();
    }

    public function test_parent_creates_snap_order_for_remaining_amount_and_reuses_it(): void
    {
        $order = $this->createOrder();

        $this->assertSame(250000, $order->amount);
        $this->assertSame('pending', $order->status);
        Http::assertSent(fn ($request) => $request['transaction_details']['gross_amount'] === 250000
            && ! isset($request['customer_details']['email'])
            && $request->hasHeader('Authorization', 'Basic '.base64_encode(self::SERVER_KEY.':')));

        // Klik kedua memakai pesanan yang sama, tidak membuat transaksi baru di Midtrans.
        $this->actingAs($this->parent)->post("/anak-saya/tagihan/{$this->invoice->id}/bayar-online", [], ['X-Inertia' => 'true'])->assertStatus(409);
        $this->assertSame(1, OnlinePayment::count());
        Http::assertSentCount(1);
    }

    public function test_other_parents_cannot_pay(): void
    {
        $stranger = User::factory()->create();
        $stranger->roles()->attach(Role::where('name', 'orang_tua')->value('id'));
        Guardian::create(['name' => $stranger->name, 'user_id' => $stranger->id]);
        $this->actingAs($stranger)->post("/anak-saya/tagihan/{$this->invoice->id}/bayar-online")->assertForbidden();
        $this->assertSame(0, OnlinePayment::count());
    }

    public function test_feature_is_off_without_server_key(): void
    {
        config(['services.midtrans.server_key' => '']);

        $this->actingAs($this->parent)->post("/anak-saya/tagihan/{$this->invoice->id}/bayar-online")->assertNotFound();
        $this->postJson('/midtrans/notifikasi', ['order_id' => 'x', 'status_code' => '200', 'gross_amount' => '1.00', 'signature_key' => hash('sha512', 'x2001.00')])->assertForbidden();
        $this->assertSame(0, OnlinePayment::count());
    }

    public function test_valid_settlement_records_payment_once(): void
    {
        Notification::fake();
        $order = $this->createOrder();
        $payload = $this->notification($order, 'settlement');

        $this->postJson('/midtrans/notifikasi', $payload)->assertOk();
        $this->postJson('/midtrans/notifikasi', $payload)->assertOk();

        $this->assertSame(1, Payment::count());
        $payment = Payment::firstOrFail();
        $this->assertSame('online', $payment->method);
        $this->assertSame('diterima', $payment->status);
        $this->assertSame('lunas', $this->invoice->fresh()->status);
        $this->assertSame($payment->id, $order->fresh()->payment_id);
        Notification::assertSentToTimes($this->parent, FinanceNotice::class, 1);
    }

    public function test_rejects_forged_or_tampered_notifications(): void
    {
        $order = $this->createOrder();

        $forged = $this->notification($order, 'settlement');
        $forged['signature_key'] = hash('sha512', $order->order_id.'200'.$forged['gross_amount'].'kunci-palsu');
        $this->postJson('/midtrans/notifikasi', $forged)->assertForbidden();

        // Tanda tangan valid untuk nominal lain tetap ditolak karena tidak cocok dengan pesanan.
        $this->postJson('/midtrans/notifikasi', $this->notification($order, 'settlement', gross: '1000.00'))->assertStatus(422);

        $this->assertSame(0, Payment::count());
        $this->assertSame('belum', $this->invoice->fresh()->status);
    }

    public function test_expiry_and_late_settlement_after_invoice_paid_is_flagged(): void
    {
        Notification::fake();
        $order = $this->createOrder();

        $this->postJson('/midtrans/notifikasi', $this->notification($order, 'expire', '407'))->assertOk();
        $this->assertSame('expired', $order->fresh()->status);

        // Tagihan dilunasi tunai sementara pesanan online tetap dibayar: uang tidak dibukukan ganda.
        $treasurer = User::factory()->create();
        $treasurer->roles()->attach(Role::where('name', 'bendahara')->value('id'));
        app(InvoiceLedger::class)->recordDirect($this->invoice, 250000, 'tunai', '2026-12-03', $treasurer);

        $this->postJson('/midtrans/notifikasi', $this->notification($order, 'settlement'))->assertOk();

        $this->assertSame(1, Payment::count());
        $this->assertTrue($order->fresh()->needs_review);
        Notification::assertSentTo($treasurer, FinanceNotice::class);
    }
}
