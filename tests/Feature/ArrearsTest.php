<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\ArrearsLetter;
use App\Models\ArrearsReminder;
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
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ArrearsTest extends TestCase
{
    use RefreshDatabase;

    private SchoolClass $class;

    private FeeType $spp;

    private User $treasurer;

    private int $period = 0;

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

    private function student(string $nis, bool $withAccount = false): Student
    {
        return Student::create([
            'name' => "Siswa {$nis}",
            'nis' => $nis,
            'gender' => 'L',
            'status' => 'aktif',
            'class_id' => $this->class->id,
            'user_id' => $withAccount ? $this->userWithRole('murid')->id : null,
        ]);
    }

    private function parentOf(Student $child): User
    {
        $user = $this->userWithRole('orang_tua');
        $guardian = Guardian::create(['name' => 'H. Wali', 'user_id' => $user->id]);
        $guardian->students()->attach($child->id, ['relation' => 'ayah']);

        return $user;
    }

    private function invoiceFor(Student $student, int $amount, string $due): Invoice
    {
        $this->period++;

        return Invoice::create([
            'student_id' => $student->id,
            'fee_type_id' => $this->spp->id,
            'title' => "SPP {$this->period}",
            'period' => "2026-{$this->period}",
            'amount' => $amount,
            'due_date' => $due,
        ]);
    }

    public function test_recap_lists_only_overdue_balances_by_default(): void
    {
        $late = $this->student('1001');
        $this->invoiceFor($late, 250000, today()->subDays(20)->toDateString());
        $this->invoiceFor($late, 100000, today()->subDays(5)->toDateString());
        $notYet = $this->student('1002');
        $this->invoiceFor($notYet, 250000, today()->addDays(5)->toDateString());

        $this->actingAs($this->treasurer)->get('/keuangan/tunggakan')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('finance/arrears')
                ->where('summary.students', 1)
                ->where('summary.outstanding', 350000)
                ->has('rows.data', 1)
                ->where('rows.data.0.nis', '1001')
                ->where('rows.data.0.days_late', 20));

        $this->actingAs($this->treasurer)->get('/keuangan/tunggakan?cakupan=semua')
            ->assertInertia(fn (Assert $page) => $page->where('summary.students', 2));
    }

    public function test_recap_and_actions_are_limited_by_permission(): void
    {
        $student = $this->student('1001');

        $this->actingAs($this->userWithRole('guru'))->get('/keuangan/tunggakan')->assertForbidden();

        $headmaster = $this->userWithRole('kepala_sekolah');
        $this->actingAs($headmaster)->get('/keuangan/tunggakan')->assertOk();
        $this->actingAs($headmaster)->post('/keuangan/tunggakan/ingatkan', ['student_ids' => [$student->id]])->assertForbidden();
        $this->actingAs($headmaster)->post('/keuangan/tunggakan/surat', ['student_ids' => [$student->id], 'pay_by' => today()->addDays(7)->toDateString()])->assertForbidden();
    }

    public function test_export_neutralises_formula_cells(): void
    {
        $student = Student::create(['name' => '=HYPERLINK("x")', 'nis' => '1001', 'gender' => 'L', 'status' => 'aktif', 'class_id' => $this->class->id]);
        $this->invoiceFor($student, 250000, today()->subDays(3)->toDateString());

        $csv = $this->actingAs($this->treasurer)->get('/keuangan/tunggakan/ekspor')->assertOk()->streamedContent();

        $this->assertStringContainsString("'=HYPERLINK", $csv);
        $this->assertStringContainsString('250000', $csv);
    }

    public function test_reminder_reaches_guardian_and_student_once_per_day(): void
    {
        Notification::fake();
        $student = $this->student('1001', withAccount: true);
        $parent = $this->parentOf($student);
        $this->invoiceFor($student, 250000, today()->subDays(10)->toDateString());
        $clear = $this->student('1002', withAccount: true);

        $this->actingAs($this->treasurer)
            ->post('/keuangan/tunggakan/ingatkan', ['student_ids' => [$student->id, $clear->id]])
            ->assertSessionHas('success');

        Notification::assertSentTo($parent, FinanceNotice::class, fn (FinanceNotice $notice) => str_contains($notice->body, '250.000')
            && $notice->link === '/anak-saya/tagihan?anak='.$student->id);
        Notification::assertSentTo($student->user, FinanceNotice::class);
        Notification::assertNotSentTo($clear->user, FinanceNotice::class);
        $this->assertSame(2, ArrearsReminder::where('student_id', $student->id)->value('recipients'));

        $this->actingAs($this->treasurer)
            ->post('/keuangan/tunggakan/ingatkan', ['student_ids' => [$student->id]])
            ->assertSessionHas('error');
        $this->assertSame(1, ArrearsReminder::count());
    }

    public function test_letter_freezes_overdue_items_and_numbers_sequentially(): void
    {
        Notification::fake();
        $first = $this->student('1001');
        $parent = $this->parentOf($first);
        $this->invoiceFor($first, 250000, today()->subDays(30)->toDateString());
        $this->invoiceFor($first, 150000, today()->addDays(10)->toDateString());
        $second = $this->student('1002');
        $overdue = $this->invoiceFor($second, 300000, today()->subDays(2)->toDateString());

        $response = $this->actingAs($this->treasurer)->post('/keuangan/tunggakan/surat', [
            'student_ids' => [$first->id, $second->id],
            'pay_by' => today()->addDays(14)->toDateString(),
            'notify' => true,
        ]);

        $letters = ArrearsLetter::orderBy('sequence')->get();
        $this->assertCount(2, $letters);
        $response->assertRedirect('/keuangan/tunggakan/surat?ids='.$letters->pluck('id')->implode(','));

        $year = today()->year;
        $this->assertSame([1, 2], $letters->pluck('sequence')->all());
        $this->assertStringStartsWith('001/KEU/', $letters[0]->number);
        $this->assertStringEndsWith("/{$year}", $letters[0]->number);
        $this->assertSame(250000, $letters[0]->total_outstanding);
        $this->assertCount(1, $letters[0]->items, 'Tagihan yang belum jatuh tempo tidak masuk surat.');
        Notification::assertSentTo($parent, FinanceNotice::class, fn (FinanceNotice $notice) => str_contains($notice->title, $letters[0]->number));

        // Pembayaran setelah surat terbit tidak mengubah isi surat.
        $overdue->forceFill(['paid_amount' => 300000, 'status' => 'lunas'])->save();
        $this->actingAs($this->treasurer)->get('/keuangan/tunggakan/surat?ids='.$letters[1]->id)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('finance/arrears-letters')
                ->where('letters.0.total', 300000)
                ->where('letters.0.student.nis', '1002'));
    }

    public function test_resubmitting_on_the_same_day_does_not_issue_a_second_letter(): void
    {
        $student = $this->student('1001');
        $this->invoiceFor($student, 250000, today()->subDays(5)->toDateString());
        $payload = ['student_ids' => [$student->id], 'pay_by' => today()->addDays(14)->toDateString()];

        $this->actingAs($this->treasurer)->post('/keuangan/tunggakan/surat', $payload)->assertRedirect();
        $this->actingAs($this->treasurer)->post('/keuangan/tunggakan/surat', $payload)->assertSessionHas('error');

        $this->assertSame(1, ArrearsLetter::count());
    }

    public function test_letter_is_not_issued_without_overdue_balance(): void
    {
        $student = $this->student('1001');
        $this->invoiceFor($student, 250000, today()->addDays(3)->toDateString());

        $this->actingAs($this->treasurer)->post('/keuangan/tunggakan/surat', [
            'student_ids' => [$student->id],
            'pay_by' => today()->addDays(14)->toDateString(),
        ])->assertSessionHas('error');

        $this->assertSame(0, ArrearsLetter::count());
    }

    public function test_letter_rejects_past_pay_by_and_oversized_batches(): void
    {
        $student = $this->student('1001');

        $this->actingAs($this->treasurer)->post('/keuangan/tunggakan/surat', [
            'student_ids' => [$student->id],
            'pay_by' => today()->subDay()->toDateString(),
        ])->assertSessionHasErrors('pay_by');

        $this->actingAs($this->treasurer)->post('/keuangan/tunggakan/ingatkan', [
            'student_ids' => range(1, 101),
        ])->assertSessionHasErrors('student_ids');
    }

    public function test_cashier_pays_several_invoices_and_prints_one_receipt(): void
    {
        $student = $this->student('1001');
        $a = $this->invoiceFor($student, 250000, today()->subDays(10)->toDateString());
        $b = $this->invoiceFor($student, 100000, today()->addDays(10)->toDateString());

        $this->actingAs($this->treasurer)->get('/keuangan/kasir?cari=1001')
            ->assertInertia(fn (Assert $page) => $page->component('finance/cashier')
                ->where('results.0.id', $student->id)
                ->where('results.0.outstanding', 350000));

        $response = $this->actingAs($this->treasurer)->post("/keuangan/kasir/{$student->id}", [
            'items' => [
                ['invoice_id' => $a->id, 'amount' => 250000],
                ['invoice_id' => $b->id, 'amount' => 40000],
            ],
            'method' => 'tunai',
            'paid_on' => today()->toDateString(),
        ]);

        $ids = Payment::orderBy('id')->pluck('id')->implode(',');
        $response->assertRedirect('/kwitansi/gabungan?ids='.$ids);
        $this->assertSame('lunas', $a->fresh()->status);
        $this->assertSame('sebagian', $b->fresh()->status);

        $this->actingAs($this->treasurer)->get('/kwitansi/gabungan?ids='.$ids)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('finance/receipt-combined')
                ->where('receipt.total', 290000)
                ->has('receipt.lines', 2)
                ->where('receipt.lines.1.remaining', 60000));
    }

    public function test_cashier_rolls_back_everything_when_one_amount_is_too_large(): void
    {
        $student = $this->student('1001');
        $a = $this->invoiceFor($student, 250000, today()->subDays(10)->toDateString());
        $b = $this->invoiceFor($student, 100000, today()->addDays(10)->toDateString());

        $this->actingAs($this->treasurer)->post("/keuangan/kasir/{$student->id}", [
            'items' => [
                ['invoice_id' => $a->id, 'amount' => 250000],
                ['invoice_id' => $b->id, 'amount' => 999999],
            ],
            'method' => 'tunai',
            'paid_on' => today()->toDateString(),
        ])->assertSessionHasErrors('items.1.amount');

        $this->assertSame(0, Payment::count());
        $this->assertSame('belum', $a->fresh()->status);
    }

    public function test_cashier_rejects_invoice_of_another_student(): void
    {
        $student = $this->student('1001');
        $other = $this->invoiceFor($this->student('1002'), 250000, today()->subDays(1)->toDateString());

        $this->actingAs($this->treasurer)->post("/keuangan/kasir/{$student->id}", [
            'items' => [['invoice_id' => $other->id, 'amount' => 1000]],
            'method' => 'tunai',
            'paid_on' => today()->toDateString(),
        ])->assertSessionHasErrors('items.0.invoice_id');

        $this->assertSame(0, Payment::count());
    }

    public function test_combined_receipt_is_scoped_to_one_student_and_its_parent(): void
    {
        $first = $this->student('1001');
        $second = $this->student('1002');
        $parent = $this->parentOf($first);
        $paymentA = $this->pay($this->invoiceFor($first, 250000, today()->subDay()->toDateString()));
        $paymentB = $this->pay($this->invoiceFor($first, 100000, today()->subDay()->toDateString()));
        $foreign = $this->pay($this->invoiceFor($second, 100000, today()->subDay()->toDateString()));

        $this->actingAs($parent)->get("/kwitansi/gabungan?ids={$paymentA->id},{$paymentB->id}")->assertOk();
        $this->actingAs($parent)->get("/kwitansi/gabungan?ids={$foreign->id}")->assertForbidden();
        $this->actingAs($this->treasurer)->get("/kwitansi/gabungan?ids={$paymentA->id},{$foreign->id}")->assertNotFound();

        $verify = URL::signedRoute('receipts.verify-batch', ['ids' => "{$paymentA->id},{$paymentB->id}"]);
        $this->get($verify)->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('valid', true)
            ->where('receipt.amount', 350000));
        $this->get('/kwitansi/gabungan/verifikasi?ids='.$paymentA->id)->assertForbidden();
    }

    public function test_scheduled_reminder_also_reaches_student_account(): void
    {
        Notification::fake();
        $student = $this->student('1001', withAccount: true);
        $this->invoiceFor($student, 250000, today()->toDateString());

        $this->artisan('finance:send-invoice-reminders')->assertSuccessful();

        Notification::assertSentTo($student->user, FinanceNotice::class, fn (FinanceNotice $notice) => $notice->link === '/dashboard');
    }

    private function pay(Invoice $invoice): Payment
    {
        $this->actingAs($this->treasurer)->post("/keuangan/tagihan/{$invoice->id}/pembayaran", [
            'amount' => $invoice->amount,
            'method' => 'tunai',
            'paid_on' => today()->toDateString(),
        ]);

        return Payment::where('invoice_id', $invoice->id)->firstOrFail();
    }
}
