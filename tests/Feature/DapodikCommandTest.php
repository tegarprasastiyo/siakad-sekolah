<?php

namespace Tests\Feature;

use App\Models\Student;
use App\Models\Teacher;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\XlsxFactory;
use Tests\TestCase;

class DapodikCommandTest extends TestCase
{
    use RefreshDatabase;

    private string $dir;

    protected function setUp(): void
    {
        parent::setUp();

        $this->dir = sys_get_temp_dir().DIRECTORY_SEPARATOR.'dapodik_'.uniqid();
        mkdir($this->dir);
    }

    protected function tearDown(): void
    {
        foreach (glob($this->dir.DIRECTORY_SEPARATOR.'*') ?: [] as $file) {
            @unlink($file);
        }

        @rmdir($this->dir);

        parent::tearDown();
    }

    public function test_purge_deletes_teachers_and_students(): void
    {
        Teacher::create(['name' => 'Guru Lama', 'gender' => 'L']);
        Student::create(['name' => 'Murid Lama', 'nis' => '90001', 'gender' => 'L']);

        $this->artisan('dapodik:purge', ['--force' => true])
            ->assertExitCode(0);

        $this->assertDatabaseCount('teachers', 0);
        $this->assertDatabaseCount('students', 0);
    }

    public function test_import_dry_run_makes_no_changes_then_imports(): void
    {
        file_put_contents($this->dir.DIRECTORY_SEPARATOR.'ptk.xlsx', XlsxFactory::make([
            [1 => 'Nama', 2 => 'NUPTK', 3 => 'Jenis PTK'],
            [1 => 'Budi Santoso', 2 => '1234000001', 3 => 'Guru Mata Pelajaran'],
        ]));

        file_put_contents($this->dir.DIRECTORY_SEPARATOR.'peserta_didik.xlsx', XlsxFactory::make([
            [1 => 'Nama', 2 => 'NIS', 3 => 'NISN', 4 => 'JK'],
            [1 => 'Ani Lestari', 2 => '24001', 3 => '0071234567', 4 => 'P'],
        ]));

        $this->artisan('dapodik:import', ['--dir' => $this->dir, '--dry-run' => true])
            ->assertExitCode(0);

        $this->assertDatabaseCount('teachers', 0);
        $this->assertDatabaseCount('students', 0);

        $this->artisan('dapodik:import', ['--dir' => $this->dir])
            ->assertExitCode(0);

        $this->assertDatabaseHas('teachers', ['name' => 'Budi Santoso', 'nuptk' => '1234000001']);
        $this->assertDatabaseHas('students', ['name' => 'Ani Lestari', 'nis' => '24001']);
    }

    public function test_import_fails_without_files(): void
    {
        $this->artisan('dapodik:import')
            ->assertExitCode(1);
    }
}
