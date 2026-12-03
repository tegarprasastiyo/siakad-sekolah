<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\Guardian;
use App\Models\Major;
use App\Models\Role;
use App\Models\SchoolClass;
use App\Models\SchoolLetter;
use App\Models\ServiceRequest;
use App\Models\Student;
use App\Models\User;
use App\Notifications\PortalNotice;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ServiceRequestTest extends TestCase
{
    use RefreshDatabase;

    private SchoolClass $class;

    private User $clerk;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $year = AcademicYear::create(['name' => '2026/2027', 'semester' => 'ganjil', 'is_active' => true]);
        $major = Major::create(['code' => 'TKJ', 'name' => 'TKJ']);
        $this->class = SchoolClass::create(['name' => 'X TKJ 1', 'major_id' => $major->id, 'academic_year_id' => $year->id]);
        $this->clerk = $this->userWithRole('tata_usaha');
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

    private function letterPayload(Student $student, ServiceRequest $item): array
    {
        return [
            'service_request_id' => $item->id,
            'template_code' => 'keterangan_aktif',
            'student_id' => $student->id,
            'letter_date' => '2026-12-03',
            'paper_size' => 'legal',
            'numbering_mode' => 'automatic',
            'classification_code' => '400.3.5.09',
            'unit_code' => 'SMK AS SYIFA',
            'purpose' => $item->purpose,
            'signer_name' => 'Kepala Sekolah',
            'signer_title' => 'Kepala Sekolah',
        ];
    }

    public function test_parent_requests_only_for_own_child_and_cannot_duplicate_open_request(): void
    {
        Notification::fake();
        $child = $this->student('7001');
        $other = $this->student('7002');
        $parent = $this->parentOf($child);

        $this->actingAs($parent)
            ->post('/layanan', ['student_id' => $other->id, 'type' => 'keterangan_aktif', 'purpose' => 'beasiswa'])
            ->assertForbidden();

        $this->actingAs($parent)
            ->post('/layanan', ['student_id' => $child->id, 'type' => 'keterangan_aktif', 'purpose' => 'beasiswa'])
            ->assertSessionHasNoErrors();

        $this->actingAs($parent)
            ->post('/layanan', ['student_id' => $child->id, 'type' => 'keterangan_aktif', 'purpose' => 'lomba'])
            ->assertSessionHasErrors('type');

        $this->assertSame(1, ServiceRequest::count());
        Notification::assertSentTo($this->clerk, PortalNotice::class);

        $this->actingAs($parent)
            ->get('/layanan')
            ->assertInertia(fn (Assert $page) => $page
                ->component('services/index')
                ->has('requests', 1)
                ->where('requests.0.requester', null));

        // Pemohon tidak boleh membuka antrean TU.
        $this->actingAs($parent)->get('/layanan/kelola')->assertForbidden();
    }

    public function test_clerk_issues_letter_and_requester_downloads_it(): void
    {
        Notification::fake();
        $child = $this->student('7003');
        $parent = $this->parentOf($child);
        $item = ServiceRequest::create(['student_id' => $child->id, 'requested_by' => $parent->id, 'type' => 'keterangan_aktif', 'purpose' => 'beasiswa']);

        $this->actingAs($this->clerk)
            ->get('/layanan/kelola')
            ->assertInertia(fn (Assert $page) => $page
                ->component('services/manage')
                ->where('requests.data.0.compose_url', '/letters/buat?layanan='.$item->id));

        // Siswa lain tidak boleh dipakai untuk surat pengajuan ini.
        $stranger = $this->student('7004');
        $this->actingAs($this->clerk)
            ->post('/letters/buat', $this->letterPayload($stranger, $item))
            ->assertSessionHasErrors('student_id');
        $this->assertSame(0, SchoolLetter::count());

        $this->actingAs($this->clerk)
            ->post('/letters/buat', $this->letterPayload($child, $item))
            ->assertRedirect();

        $item->refresh();
        $letter = SchoolLetter::sole();
        $this->assertSame($letter->id, $item->school_letter_id);
        $this->assertSame('diproses', $item->status);

        // Belum diterbitkan: belum bisa diselesaikan, pemohon belum bisa mengunduh.
        $this->actingAs($this->clerk)->post("/layanan/{$item->id}/selesai")->assertSessionHasErrors('note');
        $this->actingAs($parent)->get("/layanan/{$item->id}/surat")->assertNotFound();

        $letter->update(['status' => 'terkirim']);
        $this->actingAs($this->clerk)->post("/layanan/{$item->id}/selesai")->assertSessionHasNoErrors();
        $this->assertSame('selesai', $item->fresh()->status);
        Notification::assertSentTo($parent, PortalNotice::class);

        $this->actingAs($parent)
            ->get("/layanan/{$item->id}/surat")
            ->assertInertia(fn (Assert $page) => $page
                ->component('letters/print')
                ->where('backUrl', '/layanan')
                ->where('verify_url', fn ($url) => is_string($url) && str_contains($url, 'signature=')));

        // Orang tua lain tidak bisa mengunduh surat anak orang lain.
        $otherParent = $this->parentOf($this->student('7005'));
        $this->actingAs($otherParent)->get("/layanan/{$item->id}/surat")->assertForbidden();
    }

    public function test_reject_requires_reason_and_closed_request_cannot_be_reprocessed(): void
    {
        Notification::fake();
        $child = $this->student('7006');
        $parent = $this->parentOf($child);
        $item = ServiceRequest::create(['student_id' => $child->id, 'requested_by' => $parent->id, 'type' => 'legalisir', 'purpose' => 'ijazah SMP']);

        $this->actingAs($this->clerk)->post("/layanan/{$item->id}/proses")->assertRedirect();
        $this->assertSame('diproses', $item->fresh()->status);

        $this->actingAs($this->clerk)->post("/layanan/{$item->id}/tolak")->assertSessionHasErrors('reason');
        $this->actingAs($this->clerk)->post("/layanan/{$item->id}/tolak", ['reason' => 'Dokumen asli belum dibawa'])->assertSessionHasNoErrors();
        $this->assertSame('ditolak', $item->fresh()->status);

        $this->actingAs($this->clerk)->post("/layanan/{$item->id}/selesai")->assertStatus(409);
        $this->actingAs($parent)->post("/layanan/{$item->id}/proses")->assertForbidden();
    }

    public function test_public_letter_verification_requires_signature_and_shows_minimal_data(): void
    {
        $letter = SchoolLetter::create([
            'type' => 'keluar',
            'template_key' => 'keterangan_aktif',
            'letter_number' => '001 / 400.3.5.09 / SMK / XII / 2026',
            'letter_date' => '2026-12-03',
            'counterparty' => 'Siswa Rahasia',
            'subject' => 'Surat Keterangan Aktif',
            'status' => 'terkirim',
            'letter_data' => [],
        ]);

        $this->get("/surat/{$letter->id}/verifikasi")->assertForbidden();

        $this->get(URL::signedRoute('letters.verify', ['letter' => $letter->id]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('letters/verify')
                ->where('valid', true)
                ->where('letter.number', $letter->letter_number)
                ->missing('letter.counterparty'));

        $letter->update(['status' => 'draft']);
        $this->get(URL::signedRoute('letters.verify', ['letter' => $letter->id]))
            ->assertInertia(fn (Assert $page) => $page->where('valid', false)->where('letter', null));
    }
}
