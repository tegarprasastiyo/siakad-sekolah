<?php

namespace Tests\Feature;

use App\Models\Student;
use App\Models\StudyGroup;
use App\Models\Teacher;
use App\Services\DapodikMasterImporter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\XlsxFactory;
use Tests\TestCase;

class DapodikMasterImporterTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_imports_ptk_splitting_guru_and_staff(): void
    {
        $binary = XlsxFactory::make([
            [1 => 'Data PTK'],
            [1 => 'Nama', 2 => 'NUPTK', 3 => 'NIP', 4 => 'Jenis Kelamin', 5 => 'Jenis PTK', 6 => 'Status Kepegawaian'],
            [1 => 'Budi Santoso', 2 => '1234000001', 3 => '198501012010011001', 4 => 'L', 5 => 'Guru Mata Pelajaran', 6 => 'PNS'],
            [1 => 'Marbun Sihombing', 2 => '', 3 => '', 4 => 'P', 5 => 'Tenaga Administrasi Sekolah', 6 => 'PPPK'],
        ]);

        $result = (new DapodikMasterImporter)->importPtk($binary);

        $this->assertSame(1, $result['teacher_created']);
        $this->assertSame(1, $result['staff_created']);

        $this->assertDatabaseHas('teachers', [
            'name' => 'Budi Santoso',
            'nip' => '198501012010011001',
            'nuptk' => '1234000001',
            'gender' => 'L',
            'employment_status' => 'pns',
            'status' => 'aktif',
        ]);

        $this->assertDatabaseHas('staff', [
            'name' => 'Marbun Sihombing',
            'gender' => 'P',
            'employment_status' => 'pppk',
        ]);
    }

    public function test_it_imports_students_and_preserves_leading_zero_nisn(): void
    {
        $binary = XlsxFactory::make([
            [1 => 'Nama', 2 => 'NIS', 3 => 'NISN', 4 => 'JK', 5 => 'Tempat Lahir', 6 => 'Tanggal Lahir', 7 => 'Rombel Saat Ini'],
            [1 => 'Ani Lestari', 2 => '24001', 3 => '0071234567', 4 => 'P', 5 => 'Bandung', 6 => '2008-05-01', 7 => 'X TKJ 1'],
        ]);

        $result = (new DapodikMasterImporter)->importStudents($binary);

        $this->assertSame(1, $result['created']);

        $this->assertDatabaseHas('students', [
            'name' => 'Ani Lestari',
            'nis' => '24001',
            'nisn' => '0071234567',
            'gender' => 'P',
            'birth_place' => 'Bandung',
            'status' => 'aktif',
        ]);
    }

    public function test_it_imports_rombel_and_links_wali_kelas(): void
    {
        $teacher = Teacher::create(['name' => 'Budi Santoso', 'gender' => 'L']);

        $binary = XlsxFactory::make([
            [1 => 'Nama Rombel', 2 => 'Tingkat', 3 => 'Kurikulum', 4 => 'Program/Kompetensi Keahlian', 5 => 'Jenis Rombel', 6 => 'Jumlah Siswa', 7 => 'Nama Wali Kelas'],
            [1 => 'X TKJ 1', 2 => 'X', 3 => 'Kurikulum Merdeka', 4 => 'Teknik Komputer dan Jaringan', 5 => 'Reguler', 6 => '30', 7 => 'Budi Santoso'],
        ]);

        $result = (new DapodikMasterImporter)->importRombel($binary);

        $this->assertSame(1, $result['created']);

        $group = StudyGroup::where('name', 'X TKJ 1')->firstOrFail();

        $this->assertSame('reguler', $group->type->value);
        $this->assertSame('X', $group->tingkat);
        $this->assertSame('Teknik Komputer dan Jaringan', $group->program_keahlian);
        $this->assertSame(30, $group->jumlah_siswa);
        $this->assertSame($teacher->id, $group->teacher_id);
    }

    public function test_it_links_anggota_rombel_to_pivot(): void
    {
        $importer = new DapodikMasterImporter;

        $importer->importRombel(XlsxFactory::make([
            [1 => 'Nama Rombel', 2 => 'Tingkat', 3 => 'Jenis Rombel'],
            [1 => 'X TKJ 1', 2 => 'X', 3 => 'Reguler'],
        ]));

        $importer->importStudents(XlsxFactory::make([
            [1 => 'Nama', 2 => 'NIS', 3 => 'NISN'],
            [1 => 'Ani Lestari', 2 => '24001', 3 => '0071234567'],
        ]));

        $result = $importer->importAnggotaRombel(XlsxFactory::make([
            [1 => 'Nama Rombel', 2 => 'NIS', 3 => 'NISN', 4 => 'Nama'],
            [1 => 'X TKJ 1', 2 => '24001', 3 => '', 4 => 'Ani Lestari'],
        ]));

        $this->assertSame(1, $result['linked']);

        $group = StudyGroup::where('name', 'X TKJ 1')->firstOrFail();
        $student = Student::where('nis', '24001')->firstOrFail();

        $this->assertTrue($group->students()->whereKey($student->id)->exists());
    }
}
