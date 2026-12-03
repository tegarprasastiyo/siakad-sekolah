<?php

namespace App\Console\Commands;

use App\Models\Student;
use App\Models\Teacher;
use App\Services\DapodikPurger;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class DapodikPurgeCommand extends Command
{
    protected $signature = 'dapodik:purge
        {--teachers : Hapus semua data guru}
        {--students : Hapus semua data murid}
        {--with-users : Ikut menghapus akun user yang tertaut}
        {--dry-run : Hanya tampilkan jumlah tanpa menghapus}
        {--force : Lewati konfirmasi}';

    protected $description = 'Hapus data guru dan/atau murid untuk persiapan impor ulang dari Dapodik';

    public function handle(DapodikPurger $purger): int
    {
        $teachers = (bool) $this->option('teachers');
        $students = (bool) $this->option('students');

        if (! $teachers && ! $students) {
            $teachers = true;
            $students = true;
        }

        $withUsers = (bool) $this->option('with-users');
        $dryRun = (bool) $this->option('dry-run');

        $teacherCount = $teachers ? Teacher::count() : 0;
        $studentCount = $students ? Student::count() : 0;

        $this->line('Data yang akan dihapus ('.($withUsers ? 'termasuk akun user tertaut' : 'tanpa akun user').'):');
        if ($teachers) {
            $this->line("  - Guru  : {$teacherCount}");
        }
        if ($students) {
            $this->line("  - Murid : {$studentCount}");
        }

        if ($dryRun) {
            $this->warn('Mode uji (dry-run): tidak ada data yang dihapus.');

            return self::SUCCESS;
        }

        if (! (bool) $this->option('force') && ! $this->confirm('Lanjut hapus data ini?', false)) {
            $this->info('Dibatalkan.');

            return self::SUCCESS;
        }

        DB::transaction(function () use ($purger, $teachers, $students, $withUsers) {
            if ($teachers) {
                $result = $purger->teachers($withUsers);
                $this->info("Guru dihapus: {$result['teachers']}".($withUsers ? ", user: {$result['users']}" : ''));
            }

            if ($students) {
                $result = $purger->students($withUsers);
                $this->info("Murid dihapus: {$result['students']}".($withUsers ? ", user: {$result['users']}" : ''));
            }
        });

        return self::SUCCESS;
    }
}
