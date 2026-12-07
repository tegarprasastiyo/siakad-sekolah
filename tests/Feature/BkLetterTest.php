<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\DisciplinaryRecord;
use App\Models\Guardian;
use App\Models\LetterTemplate;
use App\Models\Major;
use App\Models\Role;
use App\Models\SchoolClass;
use App\Models\SchoolLetter;
use App\Models\Student;
use App\Models\StudyGroup;
use App\Models\Teacher;
use App\Models\User;
use App\Models\ViolationType;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class BkLetterTest extends TestCase
{
    use RefreshDatabase;

    private AcademicYear $year;

    private SchoolClass $class;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $this->year = AcademicYear::create(['name' => '2026/2027', 'semester' => 'ganjil', 'is_active' => true]);
        $major = Major::create(['code' => 'TKJ', 'name' => 'TKJ']);
        $this->class = SchoolClass::create(['name' => 'X TKJ 1', 'major_id' => $major->id, 'academic_year_id' => $this->year->id]);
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

    private function counselorFor(Student ...$students): User
    {
        $user = $this->userWithRole('bk');
        $teacher = Teacher::create(['name' => 'Guru BK', 'gender' => 'P', 'user_id' => $user->id]);
        $group = StudyGroup::create([
            'name' => 'BK X', 'type' => 'wali', 'academic_year_id' => $this->year->id,
            'teacher_id' => $teacher->id, 'dapodik_jenis_rombel' => 'Bimbingan Konseling',
        ]);
        $group->students()->attach(collect($students)->pluck('id')->all());

        return $user;
    }

    private function violationFor(Student $student): DisciplinaryRecord
    {
        $type = ViolationType::create(['name' => 'Merokok di sekolah', 'category' => 'berat', 'points' => 50, 'is_active' => true]);

        return DisciplinaryRecord::create([
            'student_id' => $student->id, 'academic_year_id' => $this->year->id, 'violation_type_id' => $type->id,
            'points' => 50, 'occurred_on' => '2026-12-01', 'description' => 'Kedapatan di belakang kantin',
        ]);
    }

    private function payload(Student $student, string $code, array $values = [], string $purpose = ''): array
    {
        return [
            'template_code' => $code,
            'student_id' => $student->id,
            'letter_date' => '2026-12-07',
            'paper_size' => 'a4',
            'numbering_mode' => 'automatic',
            'classification_code' => '400.3.5.06',
            'unit_code' => 'BK',
            'purpose' => $purpose,
            'signer_name' => 'Guru BK',
            'signer_title' => 'Guru Bimbingan dan Konseling',
            'values' => $values,
        ];
    }

    public function test_the_four_bk_templates_are_installed_as_system_templates(): void
    {
        $codes = LetterTemplate::query()->whereIn('code', ['bk_panggilan', 'bk_perjanjian', 'bk_pernyataan', 'bk_izin_keluar'])->where('is_system', true)->pluck('code')->sort()->values()->all();

        $this->assertSame(['bk_izin_keluar', 'bk_panggilan', 'bk_perjanjian', 'bk_pernyataan'], $codes);
    }

    public function test_counselor_writes_an_agreement_letter_with_student_and_guardian(): void
    {
        $student = $this->student('8001');
        $guardian = Guardian::create(['name' => 'Bapak Wali', 'address' => 'Jl. Melati 3']);
        $guardian->students()->attach($student->id, ['relation' => 'ayah']);
        $bk = $this->counselorFor($student);

        $this->actingAs($bk)->post('/letters/buat', $this->payload($student, 'bk_perjanjian', [
            'pelanggaran' => 'Merokok di sekolah',
            'isi_perjanjian' => 'Tidak mengulangi perbuatan.',
            'sanksi' => 'Dikembalikan kepada orang tua.',
        ]))->assertSessionHasNoErrors();

        $letter = SchoolLetter::query()->where('template_key', 'bk_perjanjian')->sole();
        $this->assertSame($bk->id, $letter->created_by);
        $this->assertSame('Siswa 8001', $letter->letter_data['student']['name']);
        $this->assertSame('Bapak Wali', $letter->letter_data['guardian']['name']);
        $this->assertStringContainsString('Tidak mengulangi perbuatan.', $letter->letter_data['rendered_body']);
        $this->assertStringContainsString('Merokok di sekolah', $letter->letter_data['rendered_body']);
    }

    public function test_free_text_fields_of_a_bk_letter_are_required(): void
    {
        $student = $this->student('8002');
        $bk = $this->counselorFor($student);

        $this->actingAs($bk)->post('/letters/buat', $this->payload($student, 'bk_perjanjian', ['pelanggaran' => 'Bolos']))
            ->assertSessionHasErrors(['values.isi_perjanjian', 'values.sanksi']);

        $this->actingAs($bk)->post('/letters/buat', $this->payload($student, 'bk_izin_keluar', ['hari_tanggal' => 'Senin', 'waktu' => '10.00']))
            ->assertSessionHasErrors(['values.jam_kembali', 'purpose']);

        $this->assertSame(0, SchoolLetter::query()->count());
    }

    public function test_bk_category_lists_only_bk_templates_and_prefills_from_a_violation(): void
    {
        $student = $this->student('8003');
        $bk = $this->counselorFor($student);
        $record = $this->violationFor($student);

        $this->actingAs($bk)
            ->get("/letters/buat?kategori=bk&templat=bk_perjanjian&siswa={$student->id}&pelanggaran={$record->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('letters/compose')
                ->has('templates', 4)
                ->where('prefill.template_code', 'bk_perjanjian')
                ->where('prefill.student_id', (string) $student->id)
                ->where('prefill.values.pelanggaran', 'Merokok di sekolah pada 1 Desember 2026: Kedapatan di belakang kantin')
                ->where('prefill.signer_title', 'Guru Bimbingan dan Konseling')
                ->where('students.0.id', $student->id));
    }

    public function test_violation_prefill_respects_the_counselor_caseload(): void
    {
        $mine = $this->student('8004');
        $other = $this->student('8005');
        $bk = $this->counselorFor($mine);
        $record = $this->violationFor($other);

        $this->actingAs($bk)
            ->get("/letters/buat?templat=bk_perjanjian&siswa={$other->id}&pelanggaran={$record->id}")
            ->assertForbidden();
    }

    public function test_counselor_only_sees_own_letters(): void
    {
        $student = $this->student('8006');
        $bk = $this->counselorFor($student);
        $otherBk = $this->userWithRole('bk');

        $this->actingAs($bk)->post('/letters/buat', $this->payload($student, 'bk_pernyataan', [
            'isi_pernyataan' => 'Saya berjanji tidak terlambat lagi.',
        ]))->assertSessionHasNoErrors();

        $this->actingAs($otherBk)->get('/letters')
            ->assertInertia(fn (Assert $page) => $page->has('letters.data', 0));
        $this->actingAs($bk)->get('/letters')
            ->assertInertia(fn (Assert $page) => $page->has('letters.data', 1));
    }
}
