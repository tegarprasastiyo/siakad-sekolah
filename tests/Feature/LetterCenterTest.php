<?php

namespace Tests\Feature;

use App\Models\LetterCode;
use App\Models\Role;
use App\Models\SchoolLetter;
use App\Models\SchoolSetting;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class LetterCenterTest extends TestCase
{
    use RefreshDatabase;

    private User $tu;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);
        Storage::fake('local');
        Storage::fake('public');
        SchoolSetting::current()->update(['headmaster' => 'Drs. Kepala Uji']);
        $this->tu = $this->userWithRole('tata_usaha');
    }

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    private function register(array $overrides = []): TestResponse
    {
        return $this->actingAs($this->tu)->post('/letters', [
            'type' => 'masuk',
            'letter_date' => '2026-12-07',
            'counterparty' => 'Dinas Pendidikan',
            'subject' => 'Undangan sosialisasi',
            'status' => 'baru',
            ...$overrides,
        ]);
    }

    private function compose(array $overrides = []): TestResponse
    {
        return $this->actingAs($this->tu)->post('/letters/buat', [
            'template_code' => 'surat_tugas',
            'letter_date' => '2026-12-07',
            'paper_size' => 'a4',
            'numbering_mode' => 'automatic',
            'classification_code' => '400.3.5.08',
            'unit_code' => 'SMK AS SYIFA',
            'signer_name' => 'Drs. Kepala Uji',
            'signer_title' => 'Kepala Sekolah',
            'values' => ['nama_petugas' => 'Guru Uji', 'jabatan_petugas' => 'Guru', 'uraian_tugas' => 'Lomba', 'tempat' => 'Medan', 'hari_tanggal' => 'Senin'],
            ...$overrides,
        ]);
    }

    public function test_tata_usaha_sees_all_school_letters_but_bk_only_their_own(): void
    {
        SchoolLetter::create(['type' => 'masuk', 'letter_date' => '2026-12-01', 'counterparty' => 'X', 'subject' => 'Surat operator', 'status' => 'baru', 'created_by' => $this->userWithRole('operator')->id]);

        $this->actingAs($this->tu)->get('/letters')
            ->assertInertia(fn (Assert $page) => $page->has('letters.data', 1)->where('can.manage', true));
        $this->actingAs($this->userWithRole('bk'))->get('/letters')
            ->assertInertia(fn (Assert $page) => $page->has('letters.data', 0));
    }

    public function test_incoming_letters_get_automatic_agenda_numbers(): void
    {
        $this->register()->assertSessionHasNoErrors();
        $this->register()->assertSessionHasNoErrors();
        $this->register(['agenda_number' => 'MANUAL-1'])->assertSessionHasNoErrors();

        $this->assertSame(
            ['001 / SM / 2026', '002 / SM / 2026', 'MANUAL-1'],
            SchoolLetter::orderBy('id')->pluck('agenda_number')->all(),
        );
    }

    public function test_outgoing_numbers_share_one_sequence_between_digital_and_registered_letters(): void
    {
        $this->compose()->assertSessionHasNoErrors();
        $this->register([
            'type' => 'keluar', 'status' => 'terkirim', 'auto_number' => '1',
            'classification_code' => '400.3.5.02', 'unit_code' => 'SMK AS SYIFA',
        ])->assertSessionHasNoErrors();
        $this->compose(['letter_date' => '2027-01-05'])->assertSessionHasNoErrors();

        $this->assertSame([
            '001 / 400.3.5.08 / SMK AS SYIFA / XII / 2026',
            '002 / 400.3.5.02 / SMK AS SYIFA / XII / 2026',
            '001 / 400.3.5.08 / SMK AS SYIFA / I / 2027',
        ], SchoolLetter::orderBy('id')->pluck('letter_number')->all());

        // Kode yang tidak terdaftar/nonaktif ditolak.
        LetterCode::where('code', '400.3.5.10')->update(['is_active' => false]);
        $this->compose(['classification_code' => '400.3.5.10'])->assertSessionHasErrors('classification_code');
    }

    public function test_free_fields_of_custom_templates_are_filled(): void
    {
        $this->compose([
            'template_code' => 'undangan_rapat',
            'classification_code' => '400.3.5.02',
            'sifat' => 'Penting',
            'lampiran' => '1 berkas',
            'values' => ['tujuan_surat' => 'Bapak/Ibu Guru', 'nama_kegiatan' => 'Rapat Kenaikan Kelas', 'latar_belakang' => 'akhir semester', 'hari_tanggal' => 'Senin', 'waktu' => '09.00', 'tempat' => 'Aula'],
        ])->assertSessionHasNoErrors();

        $data = SchoolLetter::firstOrFail()->letter_data;
        $this->assertSame('Undangan Rapat Kenaikan Kelas', $data['rendered_subject']);
        $this->assertStringContainsString('Bapak/Ibu Guru', $data['rendered_body']);
        $this->assertSame('Penting', $data['sifat']);
        $this->assertSame('1 berkas', $data['lampiran']);
    }

    public function test_digital_signature_and_stamp_on_letters(): void
    {
        // Belum ada TTD: ditolak.
        $this->compose(['digital_sign' => true])->assertSessionHasErrors('digital_sign');

        $this->actingAs($this->tu)->post('/letters/pengaturan/ttd', ['image' => UploadedFile::fake()->image('ttd.png', 400, 150)])->assertSessionHasNoErrors();
        $this->actingAs($this->tu)->post('/letters/pengaturan/stempel', ['image' => UploadedFile::fake()->image('stempel.png', 300, 300)])->assertSessionHasNoErrors();

        // Penandatangan lain tidak boleh memakai TTD kepala sekolah.
        $this->compose(['digital_sign' => true, 'signer_name' => 'Orang Lain'])->assertSessionHasErrors('digital_sign');

        $this->compose(['digital_sign' => true])->assertSessionHasNoErrors();
        $letter = SchoolLetter::firstOrFail();
        $this->assertNotNull($letter->letter_data['digital_sign']['signature_path']);
        $this->assertNotNull($letter->letter_data['digital_sign']['stamp_path']);

        $this->actingAs($this->tu)->get("/letters/{$letter->id}/cetak")
            ->assertInertia(fn (Assert $page) => $page
                ->where('letter.signature_url', route('letters.signature-image', [$letter, 'ttd']))
                ->where('letter.stamp_url', route('letters.signature-image', [$letter, 'stempel']))
                ->missing('letter.digital_sign'));
        $this->actingAs($this->tu)->get("/letters/{$letter->id}/tanda-tangan/ttd")->assertOk();

        // Mengganti TTD tidak mengubah surat lama.
        $old = $letter->letter_data['digital_sign']['signature_path'];
        $this->actingAs($this->tu)->post('/letters/pengaturan/ttd', ['image' => UploadedFile::fake()->image('baru.png', 400, 150)]);
        Storage::disk('local')->assertExists($old);
        $this->assertSame($old, $letter->fresh()->letter_data['digital_sign']['signature_path']);

        // BK boleh membuat surat tapi tidak membubuhkan TTD digital.
        $this->actingAs($this->userWithRole('bk'))->post('/letters/buat', [
            'template_code' => 'surat_tugas', 'letter_date' => '2026-12-07', 'paper_size' => 'a4', 'numbering_mode' => 'automatic',
            'classification_code' => '400.3.5.08', 'unit_code' => 'SMK', 'signer_name' => 'Drs. Kepala Uji', 'signer_title' => 'Kepala Sekolah',
            'digital_sign' => true,
        ])->assertForbidden();
        $this->actingAs($this->userWithRole('bk'))->get('/letters/pengaturan')->assertForbidden();
    }

    public function test_letter_codes_are_managed_by_tata_usaha(): void
    {
        $this->actingAs($this->tu)->post('/letters/kode', ['code' => '400.3.5.20', 'name' => 'Surat Edaran', 'is_active' => '1'])->assertSessionHasNoErrors();
        $this->actingAs($this->tu)->post('/letters/kode', ['code' => '=bad', 'name' => 'x'])->assertSessionHasErrors('code');

        // Kode yang dipakai format bawaan tidak bisa dihapus.
        $used = LetterCode::where('code', '400.3.5.08')->firstOrFail();
        $this->actingAs($this->tu)->delete("/letters/kode/{$used->id}")->assertSessionHas('error');
        $this->assertModelExists($used);

        $fresh = LetterCode::where('code', '400.3.5.20')->firstOrFail();
        $this->actingAs($this->tu)->delete("/letters/kode/{$fresh->id}")->assertSessionHas('success');
        $this->assertModelMissing($fresh);
    }

    public function test_agenda_book_export(): void
    {
        $this->register(['counterparty' => '=CMD()'])->assertSessionHasNoErrors();
        $this->register(['letter_date' => '2025-03-01', 'subject' => 'Tahun lalu'])->assertSessionHasNoErrors();

        $csv = $this->actingAs($this->tu)->get('/letters/ekspor?tahun=2026')->streamedContent();
        $this->assertStringContainsString('001 / SM / 2026', $csv);
        $this->assertStringContainsString("'=CMD()", $csv);
        $this->assertStringNotContainsString('Tahun lalu', $csv);
    }

    public function test_letterhead_can_be_managed_from_letter_settings(): void
    {
        $this->actingAs($this->tu)->put('/letters/pengaturan', [
            'letter_unit_code' => 'SMKS AS SYIFA',
            'signature_signer' => 'Drs. Kepala Uji',
            'letterhead_name' => 'SMK SWASTA AS SYIFA',
            'letterhead_address' => 'Jl. Pendidikan No. 1',
        ])->assertSessionHasNoErrors();
        $this->actingAs($this->tu)->post('/letters/pengaturan/kop', ['letterhead_image' => UploadedFile::fake()->image('kop.png', 1200, 200)])->assertSessionHasNoErrors();

        $setting = SchoolSetting::current();
        $this->assertSame('SMKS AS SYIFA', $setting->letter_unit_code);
        $this->assertNotNull($setting->letterhead_image_path);
        $this->actingAs($this->tu)->get('/letters/buat')
            ->assertInertia(fn (Assert $page) => $page->where('school.unit_code', 'SMKS AS SYIFA')->where('signature.can_sign', true));
    }
}
