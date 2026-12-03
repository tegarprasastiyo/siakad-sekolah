<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\FeeType;
use App\Models\Guardian;
use App\Models\Invoice;
use App\Models\Major;
use App\Models\Payment;
use App\Models\Role;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\User;
use App\Notifications\FinanceNotice;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class FinanceTest extends TestCase
{
    use RefreshDatabase;

    private SchoolClass $class;

    private FeeType $spp;

    private User $treasurer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $year = AcademicYear::create(['name' => '2026/2027', 'semester' => 'ganjil', 'is_active' => true]);
        $major = Major::create(['code' => 'TKJ', 'name' => 'TKJ']);
        $this->class = SchoolClass::create(['name' => 'X TKJ 1', 'major_id' => $major->id, 'academic_year_id' => $year->id]);
        $this->spp = FeeType::create(['name' => 'SPP', 'billing_cycle' => 'bulanan', 'amount' => 250000, 'is_active' => true]);
        $this->treasurer = $this->userWithRole('bendahara');
    }

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    private function student(string $nis): Student
    {
        return Student::create(['name' => "Siswa {$nis}", 'nis' => $nis, 'gender' => 'L', 'status' => 'aktif', 'class_id' => $this->class->id]);
    }

    private function parentOf(Student $child): User
    {
        $user = $this->userWithRole('orang_tua');
        $guardian = Guardian::create(['name' => $user->name, 'user_id' => $user->id]);
        $guardian->students()->attach($child->id, ['relation' => 'ibu']);

        return $user;
    }

    private function invoiceFor(Student $student, int $amount = 250000, string $due = '2026-12-10'): Invoice
    {
        return Invoice::create([
            'student_id' => $student->id,
            'fee_type_id' => $this->spp->id,
            'title' => 'SPP Desember 2026',
            'period' => '2026-12',
            'amount' => $amount,
            'due_date' => $due,
        ]);
    }

    public function test_bulk_generation_is_idempotent_per_period(): void
    {
        $this->student('F001');
        $this->student('F002');
        Student::create(['name' => 'Lulus', 'nis' => 'F003', 'gender' => 'P', 'status' => 'lulus', 'class_id' => $this->class->id]);

        $payload = ['fee_type_id' => $this->spp->id, 'class_ids' => [$this->class->id], 'period' => '2026-12', 'due_date' => '2026-12-10'];

        $this->actingAs($this->treasurer)->post(route('invoices.generate'), $payload)->assertSessionHas('success', '2 tagihan dibuat.');
        $this->actingAs($this->treasurer)->post(route('invoices.generate'), $payload)->assertSessionHas('success');

        $this->assertSame(2, Invoice::count());
        $this->assertDatabaseHas('invoices', ['title' => 'SPP Desember 2026', 'amount' => 250000, 'status' => 'belum']);

        $this->actingAs($this->treasurer)->post(route('invoices.generate'), [...$payload, 'period' => 'Desember'])
            ->assertSessionHasErrors('period');
    }

    public function test_parent_uploads_proof_and_treasurer_verifies(): void
    {
        Storage::fake('local');
        Notification::fake();

        $child = $this->student('F001');
        $parent = $this->parentOf($child);
        $invoice = $this->invoiceFor($child);

        $this->actingAs($parent)->post(route('parent.invoices.pay', $invoice), [
            'amount' => 300000,
            'paid_on' => now()->toDateString(),
            'proof' => UploadedFile::fake()->image('bukti.jpg'),
        ])->assertSessionHasErrors('amount');

        $this->actingAs($parent)->post(route('parent.invoices.pay', $invoice), [
            'amount' => 100000,
            'paid_on' => now()->toDateString(),
            'proof' => UploadedFile::fake()->image('bukti.jpg'),
        ])->assertSessionHas('success');

        $payment = Payment::firstOrFail();
        $this->assertSame('menunggu', $payment->status);
        Storage::disk('local')->assertExists($payment->proof_path);
        Notification::assertSentTo($this->treasurer, FinanceNotice::class);
        $this->assertSame(0, (int) $invoice->fresh()->paid_amount);

        $this->actingAs($parent)->get(route('payments.proof', $payment))->assertOk();
        $this->actingAs($this->userWithRole('orang_tua'))->get(route('payments.proof', $payment))->assertForbidden();

        $this->actingAs($this->treasurer)->post(route('payments.accept', $payment))->assertSessionHas('success');
        $this->actingAs($this->treasurer)->post(route('payments.accept', $payment))->assertSessionHasErrors('payment');

        $invoice->refresh();
        $this->assertSame(100000, $invoice->paid_amount);
        $this->assertSame('sebagian', $invoice->status);
        Notification::assertSentTo($parent, FinanceNotice::class);

        $this->actingAs($parent)->get(route('payments.receipt', $payment))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('finance/receipt')->where('receipt.remaining', 150000));
    }

    public function test_parent_cannot_pay_or_see_another_family_invoice(): void
    {
        Storage::fake('local');
        $mine = $this->student('F001');
        $other = $this->student('F002');
        $parent = $this->parentOf($mine);
        $foreign = $this->invoiceFor($other);

        $this->actingAs($parent)->post(route('parent.invoices.pay', $foreign), [
            'amount' => 1000,
            'paid_on' => now()->toDateString(),
            'proof' => UploadedFile::fake()->image('bukti.jpg'),
        ])->assertForbidden();

        $this->actingAs($parent)->get(route('parent.invoices', ['anak' => $other->id]))->assertForbidden();
        $this->assertSame(0, Payment::count());
    }

    public function test_cash_payment_discount_and_cancellation_rules(): void
    {
        $child = $this->student('F001');
        $invoice = $this->invoiceFor($child);

        $this->actingAs($this->treasurer)->post(route('payments.store', $invoice), [
            'amount' => 260000, 'method' => 'tunai', 'paid_on' => now()->toDateString(),
        ])->assertSessionHasErrors('amount');

        $this->actingAs($this->treasurer)->put(route('invoices.update', $invoice), [
            'discount' => 50000, 'discount_reason' => 'Saudara kandung', 'due_date' => '2026-12-15',
        ])->assertSessionHas('success');

        $this->actingAs($this->treasurer)->post(route('payments.store', $invoice), [
            'amount' => 200000, 'method' => 'tunai', 'paid_on' => now()->toDateString(),
        ])->assertSessionHas('success');

        $invoice->refresh();
        $this->assertSame('lunas', $invoice->status);
        $this->assertSame(0, $invoice->remaining());

        $this->actingAs($this->treasurer)->put(route('invoices.update', $invoice), [
            'discount' => 100000, 'discount_reason' => 'Beasiswa', 'due_date' => '2026-12-15',
        ])->assertSessionHasErrors('discount');

        $this->actingAs($this->treasurer)->post(route('invoices.cancel', $invoice), ['reason' => 'Salah input'])
            ->assertSessionHasErrors('reason');

        $fresh = $this->invoiceFor($this->student('F002'));
        $this->actingAs($this->treasurer)->post(route('invoices.cancel', $fresh), ['reason' => 'Pindah sekolah'])
            ->assertSessionHas('success');
        $this->assertSame('batal', $fresh->fresh()->status);
    }

    public function test_receipt_verification_requires_signature_and_masks_name(): void
    {
        $child = $this->student('F001');
        $invoice = $this->invoiceFor($child);
        $this->actingAs($this->treasurer)->post(route('payments.store', $invoice), [
            'amount' => 250000, 'method' => 'transfer', 'paid_on' => now()->toDateString(),
        ]);
        $payment = Payment::firstOrFail();
        auth()->logout();

        $this->get(route('receipts.verify', $payment))->assertForbidden();

        $this->get(URL::signedRoute('receipts.verify', ['payment' => $payment->id]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('finance/receipt-verify')
                ->where('valid', true)
                ->where('receipt.student', 'Siswa F.'));
    }

    public function test_other_roles_are_denied_and_logged(): void
    {
        $teacher = $this->userWithRole('guru');
        $invoice = $this->invoiceFor($this->student('F001'));

        $this->actingAs($teacher)->get(route('invoices.index'))->assertForbidden();
        $this->actingAs($teacher)->get(route('payments.index'))->assertForbidden();
        $this->actingAs($teacher)->get(route('invoices.show', $invoice))->assertForbidden();

        $this->assertDatabaseHas('activity_logs', ['action' => 'access_denied', 'module' => 'invoices', 'user_id' => $teacher->id]);
        $this->assertDatabaseHas('activity_logs', ['action' => 'access_denied', 'module' => 'payments', 'user_id' => $teacher->id]);
    }

    public function test_reminders_follow_schedule_and_portal_shows_outstanding(): void
    {
        Notification::fake();
        $this->travelTo('2026-12-07 07:00:00');

        $child = $this->student('F001');
        $parent = $this->parentOf($child);
        $this->invoiceFor($child, due: '2026-12-10');
        $this->invoiceFor($this->student('F002'), due: '2026-12-09');
        $this->parentOf(Student::where('nis', 'F002')->firstOrFail());

        $this->artisan('finance:send-invoice-reminders')->assertSuccessful();

        Notification::assertSentTo($parent, FinanceNotice::class);
        Notification::assertCount(1);

        $this->actingAs($parent)->get(route('parent.children'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('extra.invoices.outstanding', 250000)
                ->has('extra.invoices.items', 1));
    }
}
