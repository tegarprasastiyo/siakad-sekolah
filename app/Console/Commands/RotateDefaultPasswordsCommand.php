<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\ActivityLogger;
use App\Support\InitialPassword;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;

/**
 * SEC-01: ganti sandi bawaan yang sama ("password") pada akun lama dengan
 * sandi awal acak per akun, dan wajibkan pemiliknya menggantinya.
 */
class RotateDefaultPasswordsCommand extends Command
{
    protected $signature = 'accounts:rotate-default-passwords
        {--password=password : Sandi bawaan lama yang dicari}
        {--dry-run : Hanya hitung, tanpa mengubah data}';

    protected $description = 'Ganti sandi bawaan yang sama di semua akun dengan sandi awal acak per akun';

    public function handle(): int
    {
        $legacy = (string) $this->option('password');
        $dryRun = (bool) $this->option('dry-run');
        $found = 0;

        $this->info('Memeriksa '.User::count().' akun… (bisa memakan waktu, satu pengecekan hash per akun)');
        $bar = $this->output->createProgressBar(User::count());

        User::query()->orderBy('id')->chunkById(100, function ($users) use ($legacy, $dryRun, &$found, $bar) {
            foreach ($users as $user) {
                $bar->advance();

                if (! Hash::check($legacy, $user->password)) {
                    continue;
                }

                $found++;

                if (! $dryRun) {
                    InitialPassword::assign($user);
                    ActivityLogger::log('update', "Sandi bawaan akun {$user->email} diganti sandi awal acak", $user, 'users');
                }
            }
        });

        $bar->finish();
        $this->newLine(2);

        $this->info($dryRun
            ? "{$found} akun masih memakai sandi bawaan (dry run, tidak ada yang diubah)."
            : "{$found} akun diberi sandi awal acak. Cetak ulang kartu login untuk dibagikan.");

        return self::SUCCESS;
    }
}
