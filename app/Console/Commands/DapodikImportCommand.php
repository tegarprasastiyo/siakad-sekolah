<?php

namespace App\Console\Commands;

use App\Services\DapodikClassImporter;
use App\Services\DapodikImporter;
use App\Services\DapodikMasterImporter;
use App\Services\DapodikPurger;
use App\Support\SpreadsheetValues as Val;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Throwable;

class DapodikImportCommand extends Command
{
    protected $signature = 'dapodik:import
        {--dir= : Folder berisi berkas .xlsx hasil "Unduh Data" Dapodik}
        {--ptk= : Path berkas PTK (boleh diulang: guru & tendik)}
        {--siswa= : Path berkas Peserta Didik}
        {--rombel= : Path berkas Rombel}
        {--anggota= : Path berkas Anggota Rombel}
        {--pembelajaran= : Path berkas Rekap Pembelajaran}
        {--purge : Hapus semua guru & murid sebelum impor}
        {--purge-users : Saat --purge, ikut hapus akun user yang tertaut}
        {--guru-only : Perlakukan semua baris PTK sebagai guru}
        {--skip-kelas : Lewati pembuatan kelas/jurusan dan penautan kelas murid}
        {--dry-run : Jalankan tanpa menyimpan perubahan}';

    protected $description = 'Impor data PTK, Rombel, Pembelajaran, Peserta Didik, Kelas, dan Anggota Rombel dari berkas Dapodik (.xlsx)';

    private const DATASETS = ['ptk', 'rombel', 'pembelajaran', 'siswa', 'anggota'];

    public function handle(DapodikMasterImporter $master, DapodikImporter $pembelajaran, DapodikPurger $purger, DapodikClassImporter $classImporter): int
    {
        $entries = $this->resolveEntries();

        if ($entries === []) {
            $this->error('Tidak ada berkas yang diberikan. Gunakan --dir atau opsi path per dataset.');

            return self::FAILURE;
        }

        foreach ($entries as $entry) {
            if (! is_file($entry['path'])) {
                $this->error("Berkas {$entry['dataset']} tidak ditemukan: {$entry['path']}");

                return self::FAILURE;
            }
        }

        $dryRun = (bool) $this->option('dry-run');
        $purge = (bool) $this->option('purge');
        $purgeUsers = (bool) $this->option('purge-users');
        $guruOnly = (bool) $this->option('guru-only');
        $skipKelas = (bool) $this->option('skip-kelas');

        $summary = [];
        $binaries = [];

        DB::beginTransaction();

        try {
            if ($purge) {
                $t = $purger->teachers($purgeUsers);
                $s = $purger->students($purgeUsers);
                $this->line("Purge: {$t['teachers']} guru, {$s['students']} murid dihapus".($purgeUsers ? " (+{$t['users']}+{$s['users']} user)" : ''));
            }

            foreach ($entries as $entry) {
                $binary = (string) file_get_contents($entry['path']);
                $binaries[$entry['dataset']] = $binary;
                $label = $entry['dataset'].' ('.basename($entry['path']).')';

                $summary[] = [
                    $label,
                    $this->runDataset($entry['dataset'], $binaries, $master, $pembelajaran, $classImporter, $guruOnly, $skipKelas),
                ];
            }

            if ($dryRun) {
                DB::rollBack();
                $this->warn('Mode uji (dry-run): semua perubahan dibatalkan.');
            } else {
                DB::commit();
            }
        } catch (Throwable $e) {
            DB::rollBack();

            throw $e;
        }

        $this->newLine();
        $this->table(['Dataset', 'Hasil'], $summary);

        return self::SUCCESS;
    }

    /**
     * @param  array<string, string>  $binaries
     */
    private function runDataset(
        string $dataset,
        array $binaries,
        DapodikMasterImporter $master,
        DapodikImporter $pembelajaran,
        DapodikClassImporter $classImporter,
        bool $guruOnly,
        bool $skipKelas,
    ): string {
        return match ($dataset) {
            'ptk' => $this->describe($master->importPtk($binaries['ptk'], $guruOnly)),
            'siswa' => $this->describe($this->importSiswa($binaries, $master, $classImporter, $skipKelas)),
            'rombel' => $this->describe($master->importRombel($binaries['rombel'])),
            'anggota' => $this->describe($master->importAnggotaRombel($binaries['anggota'])),
            'pembelajaran' => $this->describe($pembelajaran->import($binaries['pembelajaran'])),
            default => 'dataset tidak dikenal',
        };
    }

    /**
     * Urutan: buat kelas/jurusan, impor murid, lalu tautkan murid ke kelasnya.
     *
     * @param  array<string, string>  $binaries
     * @return array<string, int>
     */
    private function importSiswa(
        array $binaries,
        DapodikMasterImporter $master,
        DapodikClassImporter $classImporter,
        bool $skipKelas,
    ): array {
        $binary = $binaries['siswa'];
        $result = [];

        if (! $skipKelas) {
            $result += $classImporter->import($binary, $binaries['pembelajaran'] ?? null);
        }

        $result += $master->importStudents($binary);

        if (! $skipKelas) {
            $result['class_assigned'] = $classImporter->assignStudents($binary);
        }

        return $result;
    }

    /**
     * @param  array<string, int>  $result
     */
    private function describe(array $result): string
    {
        $parts = [];

        foreach ($result as $key => $value) {
            if ($value > 0) {
                $parts[] = str_replace('_', ' ', $key).": {$value}";
            }
        }

        return $parts === [] ? 'tidak ada perubahan' : implode(', ', $parts);
    }

    /**
     * Kumpulkan berkas dari opsi eksplisit dan/atau pemindaian folder.
     *
     * @return array<int, array{dataset: string, path: string}>
     */
    private function resolveEntries(): array
    {
        $entries = [];
        $seen = [];

        foreach (self::DATASETS as $dataset) {
            $path = (string) $this->option($dataset);

            if ($path !== '') {
                $entries[] = ['dataset' => $dataset, 'path' => $path];
                $seen[$this->realKey($path)] = true;
            }
        }

        $dir = (string) $this->option('dir');

        if ($dir !== '' && is_dir($dir)) {
            $files = glob(rtrim($dir, '/\\').DIRECTORY_SEPARATOR.'*.xlsx');
            $files = $files === false ? [] : $files;
            sort($files);

            foreach ($files as $file) {
                $dataset = $this->classify(basename($file));
                $key = $this->realKey($file);

                if ($dataset === null || isset($seen[$key])) {
                    continue;
                }

                $seen[$key] = true;
                $entries[] = ['dataset' => $dataset, 'path' => $file];
            }
        }

        return $entries;
    }

    private function realKey(string $path): string
    {
        $real = realpath($path);

        return $real !== false ? $real : $path;
    }

    private function classify(string $filename): ?string
    {
        $name = Val::normalizeLabel(pathinfo($filename, PATHINFO_FILENAME));

        return match (true) {
            str_contains($name, 'anggota') => 'anggota',
            str_contains($name, 'pembelajaran'), str_contains($name, 'rekap') => 'pembelajaran',
            str_contains($name, 'daftarpd'), str_contains($name, 'pesertadidik'), str_contains($name, 'siswa'), str_contains($name, 'murid') => 'siswa',
            str_contains($name, 'guru'), str_contains($name, 'tendik'), str_contains($name, 'ptk'), str_contains($name, 'gtk') => 'ptk',
            str_contains($name, 'rombel') => 'rombel',
            default => null,
        };
    }
}
