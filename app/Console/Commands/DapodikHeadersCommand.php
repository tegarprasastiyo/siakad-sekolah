<?php

namespace App\Console\Commands;

use App\Support\XlsxReader;
use Illuminate\Console\Command;

class DapodikHeadersCommand extends Command
{
    protected $signature = 'dapodik:headers
        {file : Path ke berkas .xlsx hasil "Unduh Data" Dapodik}
        {--rows=3 : Jumlah baris contoh yang ditampilkan setelah header}';

    protected $description = 'Tampilkan header dan contoh baris sebuah berkas Dapodik (.xlsx) untuk verifikasi pemetaan kolom';

    public function handle(): int
    {
        $path = (string) $this->argument('file');

        if (! is_file($path)) {
            $this->error("Berkas tidak ditemukan: {$path}");

            return self::FAILURE;
        }

        $grid = (new XlsxReader)->read((string) file_get_contents($path));

        if ($grid === []) {
            $this->error('Tidak dapat membaca isi berkas. Pastikan ini benar-benar .xlsx (bukan .xls) dan bukan terenkripsi.');

            return self::FAILURE;
        }

        $header = $grid[0];
        $maxCol = (int) (array_key_last($header) ?? 0);

        $this->info('Header ('.count($header).' kolom):');
        foreach ($header as $col => $label) {
            $this->line(sprintf('  [%2d] %s', $col, trim((string) $label) === '' ? '(kosong)' : $label));
        }

        $sampleCount = max(0, (int) $this->option('rows'));
        $samples = array_slice($grid, 1, $sampleCount);

        if ($samples !== []) {
            $this->newLine();
            $this->info("Contoh {$sampleCount} baris pertama:");
            foreach ($samples as $index => $values) {
                $this->line('  --- baris '.($index + 1).' ---');
                for ($i = 1; $i <= $maxCol; $i++) {
                    $value = trim((string) ($values[$i] ?? ''));
                    if ($value === '') {
                        continue;
                    }
                    $this->line(sprintf('    %-28s: %s', $header[$i] ?? "[{$i}]", $value));
                }
            }
        }

        $this->newLine();
        $this->info('Total baris data: '.(count($grid) - 1));

        return self::SUCCESS;
    }
}
