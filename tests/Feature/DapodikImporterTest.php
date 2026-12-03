<?php

namespace Tests\Feature;

use App\Models\StudyGroup;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\TeachingAssignment;
use App\Services\DapodikImporter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\XlsxFactory;
use Tests\TestCase;

class DapodikImporterTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_imports_rekap_pembelajaran_from_xlsx(): void
    {
        $binary = XlsxFactory::make([
            [
                1 => 'Jenis Rombel',
                2 => 'Tingkat',
                3 => 'Nama Rombel',
                4 => 'Kurikulum',
                5 => 'Program/Kompetensi Keahlian',
                6 => 'Nama PTK',
                7 => 'NUPTK',
                8 => 'PTK Induk',
                9 => 'Kepegawaian',
                10 => 'Nama Matpel',
                11 => 'Kode Matpel',
                12 => 'JJM',
                13 => 'Jml Siswa',
                14 => 'Tgl SK Mengajar',
                15 => 'SK Mengajar',
                16 => 'Status di Kurikulum',
            ],
            [
                1 => 'Reguler',
                2 => 'X',
                3 => 'X TKJ 1',
                4 => 'Kurikulum Merdeka',
                5 => 'Teknik Komputer dan Jaringan',
                6 => 'Budi Santoso',
                7 => '1234567890',
                8 => '',
                9 => 'PNS',
                10 => 'Matematika',
                11 => 'MTK',
                12 => '2',
                13 => '30',
                14 => '2026-07-01',
                15 => 'SK-001',
                16 => 'Aktif',
            ],
        ]);

        $result = (new DapodikImporter)->import($binary);

        $this->assertSame(1, $result['rombel_created']);
        $this->assertSame(1, $result['subject_created']);
        $this->assertSame(1, $result['teacher_created']);
        $this->assertSame(1, $result['assignment_created']);

        $this->assertDatabaseHas('study_groups', ['name' => 'X TKJ 1']);
        $this->assertDatabaseHas('subjects', ['code' => 'MTK']);
        $this->assertDatabaseHas('teachers', ['name' => 'Budi Santoso']);

        $this->assertSame(1, StudyGroup::where('name', 'X TKJ 1')->count());
        $this->assertSame(1, Subject::where('code', 'MTK')->count());
        $this->assertSame(1, Teacher::where('name', 'Budi Santoso')->count());
        $this->assertSame(1, TeachingAssignment::count());
    }

    public function test_it_returns_zero_result_for_invalid_file(): void
    {
        $result = (new DapodikImporter)->import('bukan xlsx');

        $this->assertSame(0, $result['rombel_created']);
        $this->assertSame(0, $result['assignment_created']);
    }
}
