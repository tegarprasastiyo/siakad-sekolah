<?php

namespace Tests\Feature;

use App\Models\Major;
use App\Models\PmbApplication;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PmbTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        $role = Role::firstOrCreate(['name' => 'admin_sistem'], ['label' => 'Administrator Sistem']);
        $user = User::factory()->create();
        $user->roles()->attach($role->id);

        return $user;
    }

    private function major(): Major
    {
        return Major::create([
            'code' => 'TKJ',
            'name' => 'Teknik Komputer dan Jaringan',
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(Major $major): array
    {
        return [
            'name' => 'Calon Siswa',
            'gender' => 'L',
            'nisn' => '1234567890',
            'birth_place' => 'Kisaran',
            'birth_date' => '2010-05-01',
            'phone' => '081234567890',
            'address' => 'Jl. Pendidikan No. 1',
            'previous_school' => 'SMP Negeri 1 Kisaran',
            'major_id' => $major->id,
            'guardian_name' => 'Bapak Siswa',
            'guardian_phone' => '081298765432',
            'guardian_relation' => 'ortu',
            'photo' => UploadedFile::fake()->image('foto.jpg'),
            'kk' => UploadedFile::fake()->create('kk.pdf', 100, 'application/pdf'),
            'akta' => UploadedFile::fake()->create('akta.pdf', 100, 'application/pdf'),
            'rapor' => UploadedFile::fake()->create('rapor.pdf', 100, 'application/pdf'),
        ];
    }

    public function test_landing_page_is_accessible_for_guests(): void
    {
        $this->major();

        $this->get(route('pmb.landing'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('pmb/index')
                ->has('majors', 1));
    }

    public function test_guest_can_submit_registration_with_documents(): void
    {
        Storage::fake(PmbApplication::DOCUMENT_DISK);
        $major = $this->major();

        $this->post(route('pmb.store'), $this->payload($major))
            ->assertRedirect(route('pmb.success'));

        $application = PmbApplication::firstOrFail();

        $this->assertMatchesRegularExpression(
            '/^PMB-\d{4}-\d{4}$/',
            $application->registration_number,
        );
        $this->assertSame('pending', $application->status);
        $this->assertSame($major->id, $application->major_id);
        Storage::disk(PmbApplication::DOCUMENT_DISK)->assertExists($application->photo_path);
        Storage::disk(PmbApplication::DOCUMENT_DISK)->assertExists($application->kk_path);
        Storage::disk(PmbApplication::DOCUMENT_DISK)->assertExists($application->akta_path);
        Storage::disk(PmbApplication::DOCUMENT_DISK)->assertExists($application->rapor_path);
    }

    public function test_registration_requires_every_document(): void
    {
        Storage::fake(PmbApplication::DOCUMENT_DISK);
        $major = $this->major();

        $payload = $this->payload($major);
        unset($payload['kk']);

        $this->post(route('pmb.store'), $payload)
            ->assertSessionHasErrors('kk');

        $this->assertDatabaseCount('pmb_applications', 0);
    }

    public function test_applicant_can_check_status_with_number_and_phone(): void
    {
        Storage::fake(PmbApplication::DOCUMENT_DISK);
        $major = $this->major();

        $this->post(route('pmb.store'), $this->payload($major));
        $application = PmbApplication::firstOrFail();

        $this->post(route('pmb.check'), [
            'registration_number' => $application->registration_number,
            'phone' => $application->phone,
        ])->assertInertia(fn (Assert $page) => $page
            ->component('pmb/status')
            ->where('result.registration_number', $application->registration_number)
            ->where('result.status', 'pending'));

        $this->post(route('pmb.check'), [
            'registration_number' => $application->registration_number,
            'phone' => '080000000000',
        ])->assertInertia(fn (Assert $page) => $page
            ->component('pmb/status')
            ->where('result', null)
            ->has('error'));
    }

    public function test_guests_are_redirected_from_the_admin_page(): void
    {
        $this->get(route('pmb.admin.index'))->assertRedirect(route('login'));
    }

    public function test_success_page_exposes_a_signed_proof_url(): void
    {
        Storage::fake(PmbApplication::DOCUMENT_DISK);
        $major = $this->major();

        $this->post(route('pmb.store'), $this->payload($major));

        $this->get(route('pmb.success'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('pmb/terima')
                ->has('proof_url'));
    }

    public function test_status_result_exposes_a_signed_proof_url(): void
    {
        Storage::fake(PmbApplication::DOCUMENT_DISK);
        $major = $this->major();

        $this->post(route('pmb.store'), $this->payload($major));
        $application = PmbApplication::firstOrFail();

        $this->post(route('pmb.check'), [
            'registration_number' => $application->registration_number,
            'phone' => $application->phone,
        ])->assertInertia(fn (Assert $page) => $page
            ->component('pmb/status')
            ->has('result.proof_url'));
    }

    public function test_proof_url_is_a_valid_signed_verification_link(): void
    {
        Storage::fake(PmbApplication::DOCUMENT_DISK);
        $major = $this->major();

        $this->post(route('pmb.store'), $this->payload($major));
        $application = PmbApplication::firstOrFail();

        $this->assertTrue(
            URL::hasValidSignature(
                Request::create($application->proofUrl()),
            ),
        );
    }

    public function test_verification_page_requires_a_valid_signature(): void
    {
        Storage::fake(PmbApplication::DOCUMENT_DISK);
        $major = $this->major();

        $this->post(route('pmb.store'), $this->payload($major));
        $application = PmbApplication::firstOrFail();

        $this->get(route('pmb.verify', $application))->assertForbidden();

        $this->get($application->proofUrl())
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('pmb/verifikasi')
                ->where('application.registration_number', $application->registration_number)
                ->where('application.status', 'pending')
                ->has('proof_url'));
    }

    public function test_admin_detail_exposes_the_proof_url(): void
    {
        Storage::fake(PmbApplication::DOCUMENT_DISK);
        $major = $this->major();

        $this->post(route('pmb.store'), $this->payload($major));
        $application = PmbApplication::firstOrFail();

        $this->actingAs($this->admin())
            ->get(route('pmb.admin.show', $application))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('pmb/admin-detail')
                ->has('proof_url'));
    }

    public function test_admin_can_list_and_review_an_application(): void
    {
        Storage::fake(PmbApplication::DOCUMENT_DISK);
        $major = $this->major();

        $this->post(route('pmb.store'), $this->payload($major));
        $application = PmbApplication::firstOrFail();

        $this->actingAs($this->admin())
            ->get(route('pmb.admin.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('pmb/admin')
                ->has('applications.data', 1)
                ->has('applications.data.0.proof_url'));

        $this->actingAs($this->admin())
            ->patch(route('pmb.admin.review', $application), [
                'status' => 'diterima',
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('pmb_applications', [
            'id' => $application->id,
            'status' => 'diterima',
        ]);
    }

    public function test_rejecting_an_application_requires_a_note(): void
    {
        Storage::fake(PmbApplication::DOCUMENT_DISK);
        $major = $this->major();

        $this->post(route('pmb.store'), $this->payload($major));
        $application = PmbApplication::firstOrFail();

        $this->actingAs($this->admin())
            ->patch(route('pmb.admin.review', $application), [
                'status' => 'ditolak',
            ])
            ->assertSessionHasErrors('review_note');

        $this->assertDatabaseHas('pmb_applications', [
            'id' => $application->id,
            'status' => 'pending',
        ]);
    }

    public function test_admin_can_delete_an_application_with_its_documents(): void
    {
        Storage::fake(PmbApplication::DOCUMENT_DISK);
        $major = $this->major();

        $this->post(route('pmb.store'), $this->payload($major));
        $application = PmbApplication::firstOrFail();
        $path = $application->kk_path;

        $this->actingAs($this->admin())
            ->delete(route('pmb.admin.destroy', $application))
            ->assertRedirect(route('pmb.admin.index'));

        $this->assertDatabaseMissing('pmb_applications', ['id' => $application->id]);
        Storage::disk(PmbApplication::DOCUMENT_DISK)->assertMissing($path);
    }

    public function test_brochure_page_is_publicly_accessible(): void
    {
        $this->major();

        $this->get(route('pmb.brochure'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('pmb/brosur')
                ->has('majors', 1)
                ->has('activeYear'));
    }

    public function test_registration_form_honeypot_discards_bot_submissions(): void
    {
        Storage::fake(PmbApplication::DOCUMENT_DISK);
        $major = $this->major();

        $payload = $this->payload($major);
        $payload['website'] = 'http://spam.example';

        $this->post(route('pmb.store'), $payload)
            ->assertRedirect(route('pmb.landing'));

        $this->assertDatabaseCount('pmb_applications', 0);
    }

    public function test_pmb_documents_require_authorization_to_download(): void
    {
        Storage::fake(PmbApplication::DOCUMENT_DISK);
        $major = $this->major();

        $this->post(route('pmb.store'), $this->payload($major));
        $application = PmbApplication::firstOrFail();

        $url = route('pmb.admin.document', [$application, 'kk']);

        $this->get($url)->assertRedirect(route('login'));

        $this->actingAs(User::factory()->create())
            ->get($url)
            ->assertForbidden();

        $this->actingAs($this->admin())
            ->get($url)
            ->assertOk();
    }

    public function test_pmb_documents_are_not_publicly_accessible(): void
    {
        Storage::fake(PmbApplication::DOCUMENT_DISK);
        $major = $this->major();

        $this->post(route('pmb.store'), $this->payload($major));
        $application = PmbApplication::firstOrFail();

        Storage::disk(PmbApplication::DOCUMENT_DISK)->assertExists($application->kk_path);
        $this->assertFileDoesNotExist(public_path('storage/'.$application->kk_path));

        $this->get('/storage/'.$application->kk_path)->assertForbidden();
    }
}
