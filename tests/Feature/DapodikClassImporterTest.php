<?php

namespace Tests\Feature;

use App\Enums\StudyGroupType;
use App\Models\AcademicYear;
use App\Models\Major;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\StudyGroup;
use App\Models\Teacher;
use App\Services\DapodikClassImporter;
use App\Services\DapodikMasterImporter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\XlsxFactory;
use Tests\TestCase;

class DapodikClassImporterTest extends TestCase
{
    use RefreshDatabase;

    private function students(string $rombel = 'X FARMASI A'): string
    {
        return XlsxFactory::make([
            [1 => 'Nama', 2 => 'NIS', 3 => 'NISN', 4 => 'Rombel Saat Ini'],
            [1 => 'Ani Lestari', 2 => '24001', 3 => '0071234567', 4 => $rombel],
        ]);
    }

    private function programs(string $rombel, string $program): string
    {
        return XlsxFactory::make([
            [1 => 'Nama Rombel', 2 => 'Program/Kompetensi Keahlian'],
            [1 => $rombel, 2 => $program],
        ]);
    }

    public function test_it_matches_existing_major_by_program_keyword(): void
    {
        $major = Major::create(['code' => 'FAR', 'name' => 'FARMASI KLINIS DAN KOMUNITAS']);

        $students = XlsxFactory::make([
            [1 => 'Nama', 2 => 'NIS', 3 => 'NISN', 4 => 'Rombel Saat Ini'],
            [1 => 'Ani', 2 => '24001', 3 => '0071', 4 => 'X FARMASI A'],
            [1 => 'Budi', 2 => '24002', 3 => '0072', 4 => 'X FARMASI B'],
            [1 => 'Cici', 2 => '24003', 3 => '0073', 4 => 'XI FARMASI A'],
        ]);

        $result = (new DapodikClassImporter)->import($students, $this->programs('X FARMASI A', 'Layanan Penunjang Kefarmasian Klinis dan Komunitas'));

        $this->assertSame(0, $result['majors_created']);
        $this->assertSame(3, $result['majors_matched']);
        $this->assertSame(3, $result['classes_created']);
        $this->assertSame(0, $result['classes_updated']);
        $this->assertSame(1, Major::count());

        $this->assertSame($major->id, SchoolClass::where('name', 'X FARMASI B')->value('major_id'));
    }

    public function test_it_creates_major_class_and_homeroom_then_assigns_students(): void
    {
        $year = AcademicYear::create(['name' => '2026/2027', 'semester' => 'ganjil', 'is_active' => true]);
        $teacher = Teacher::create(['name' => 'Bu Guru', 'gender' => 'P']);
        StudyGroup::create([
            'name' => 'X TKJ 1',
            'type' => StudyGroupType::Reguler,
            'academic_year_id' => $year->id,
            'teacher_id' => $teacher->id,
            'is_active' => true,
        ]);

        $importer = new DapodikClassImporter;
        $students = $this->students('X TKJ 1');

        $result = $importer->import($students, $this->programs('X TKJ 1', 'Teknik Komputer dan Jaringan'));

        $this->assertSame(1, $result['majors_created']);
        $this->assertSame(1, $result['classes_created']);
        $this->assertDatabaseHas('majors', ['name' => 'Teknik Komputer dan Jaringan']);

        $class = SchoolClass::where('name', 'X TKJ 1')->firstOrFail();
        $this->assertSame($year->id, $class->academic_year_id);
        $this->assertSame(40, $class->capacity);
        $this->assertSame($teacher->id, $class->homeroom_teacher_id);

        (new DapodikMasterImporter)->importStudents($students);

        $this->assertSame(1, $importer->assignStudents($students));
        $this->assertSame($class->id, Student::where('nis', '24001')->value('class_id'));
        $this->assertSame(1, $class->students()->count());
    }

    public function test_import_is_idempotent(): void
    {
        $importer = new DapodikClassImporter;
        $students = $this->students('X TKJ 1');
        $programs = $this->programs('X TKJ 1', 'Teknik Komputer dan Jaringan');

        $first = $importer->import($students, $programs);
        $second = $importer->import($students, $programs);

        $this->assertSame(1, $first['classes_created']);
        $this->assertSame(0, $second['classes_created']);
        $this->assertSame(1, $second['classes_updated']);
        $this->assertSame(1, Major::count());
        $this->assertSame(1, SchoolClass::where('name', 'X TKJ 1')->count());
    }

    public function test_program_token_strips_grade_and_section(): void
    {
        $importer = new DapodikClassImporter;

        $this->assertSame('FARMASI', $importer->programToken('X FARMASI A'));
        $this->assertSame('TATA KECANTIKAN', $importer->programToken('XI TATA KECANTIKAN'));
        $this->assertSame('FARMASI', $importer->programToken('12 FARMASI B'));
    }
}
