<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Facades\Storage;
use PharData;
use RuntimeException;
use Throwable;

/**
 * SEC-06: cadangan database harian (+ berkas unggahan mingguan dengan --files),
 * disalin ke disk di luar server bila BACKUP_DISK diisi, retensi 30 hari.
 */
class BackupRunCommand extends Command
{
    protected $signature = 'backup:run {--files : Sertakan berkas unggahan (storage/app/private & public)}';

    protected $description = 'Buat cadangan database (dan berkas) sekolah';

    public function handle(): int
    {
        $directory = (string) config('backup.directory');
        File::ensureDirectoryExists($directory);
        $stamp = now()->format('Y-m-d_His');

        try {
            $made = [$this->backupDatabase($directory, $stamp)];

            if ($this->option('files')) {
                $made[] = $this->backupFiles($directory, $stamp);
            }

            foreach ($made as $path) {
                $this->copyOffsite($path);
                $this->info('Cadangan dibuat: '.basename($path).' ('.number_format(filesize($path) / 1024, 0, ',', '.').' KB)');
            }

            $this->prune($directory);
        } catch (Throwable $e) {
            Log::error('Backup gagal: '.$e->getMessage());
            $this->error('Backup gagal: '.$e->getMessage());

            return self::FAILURE;
        }

        return self::SUCCESS;
    }

    private function backupDatabase(string $directory, string $stamp): string
    {
        $connection = config('database.default');
        $config = config("database.connections.{$connection}");

        if (($config['driver'] ?? null) === 'sqlite') {
            $target = "{$directory}/db-{$stamp}.sqlite.gz";
            $this->gzipFile((string) $config['database'], $target);

            return $target;
        }

        if (! in_array($config['driver'] ?? null, ['mysql', 'mariadb'], true)) {
            throw new RuntimeException('Driver database belum didukung: '.($config['driver'] ?? '-'));
        }

        $raw = "{$directory}/db-{$stamp}.sql";
        $result = Process::timeout(600)
            // Sandi lewat env agar tidak tampak di daftar proses.
            ->env(['MYSQL_PWD' => (string) ($config['password'] ?? '')])
            ->run([
                (string) config('backup.mysqldump'),
                '--host='.$config['host'],
                '--port='.$config['port'],
                '--user='.$config['username'],
                '--single-transaction',
                '--routines',
                '--default-character-set=utf8mb4',
                '--result-file='.$raw,
                (string) $config['database'],
            ]);

        if ($result->failed()) {
            File::delete($raw);

            throw new RuntimeException('mysqldump gagal: '.trim($result->errorOutput()));
        }

        $target = $raw.'.gz';
        $this->gzipFile($raw, $target);
        File::delete($raw);

        return $target;
    }

    private function backupFiles(string $directory, string $stamp): string
    {
        $tar = "{$directory}/files-{$stamp}.tar";
        $archive = new PharData($tar);

        foreach (['private' => storage_path('app/private'), 'public' => storage_path('app/public')] as $prefix => $root) {
            if (! is_dir($root)) {
                continue;
            }

            foreach (File::allFiles($root) as $file) {
                $path = $file->getPathname();

                if (str_starts_with(realpath($path) ?: $path, realpath($directory) ?: $directory)) {
                    continue; // jangan ikut mencadangkan folder cadangan itu sendiri
                }

                $archive->addFile($path, $prefix.'/'.strtr($file->getRelativePathname(), DIRECTORY_SEPARATOR, '/'));
            }
        }

        $archive->compress(\Phar::GZ);
        unset($archive);
        File::delete($tar);

        return $tar.'.gz';
    }

    private function gzipFile(string $source, string $target): void
    {
        $in = fopen($source, 'rb');
        $out = gzopen($target, 'wb6');

        if ($in === false || $out === false) {
            throw new RuntimeException('Tidak dapat membuka berkas untuk dikompres.');
        }

        while (! feof($in)) {
            gzwrite($out, (string) fread($in, 1024 * 512));
        }

        fclose($in);
        gzclose($out);
    }

    private function copyOffsite(string $path): void
    {
        $disk = config('backup.offsite_disk');

        if (! is_string($disk) || $disk === '') {
            return;
        }

        $stream = fopen($path, 'rb');
        Storage::disk($disk)->writeStream('backups/'.basename($path), $stream);

        if (is_resource($stream)) {
            fclose($stream);
        }
    }

    private function prune(string $directory): void
    {
        $limit = now()->subDays((int) config('backup.retention_days'))->getTimestamp();

        foreach (File::files($directory) as $file) {
            if ($file->getMTime() < $limit) {
                File::delete($file->getPathname());
            }
        }
    }
}
