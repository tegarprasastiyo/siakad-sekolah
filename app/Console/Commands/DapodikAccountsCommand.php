<?php

namespace App\Console\Commands;

use App\Models\Role;
use App\Models\User;
use App\Services\LoginAccountProvisioner;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Throwable;

class DapodikAccountsCommand extends Command
{
    protected $signature = 'dapodik:accounts
        {--role= : Hanya proses peran tertentu (guru, tata_usaha, murid)}
        {--dry-run : Jalankan tanpa menyimpan perubahan}';

    protected $description = 'Buatkan akun login untuk guru, tendik, dan murid (NIS/NIP@sekolah.id, sandi awal acak per akun — cetak lewat menu Kartu Login)';

    public function handle(LoginAccountProvisioner $provisioner): int
    {
        $role = (string) $this->option('role');

        if ($role !== '' && ! in_array($role, LoginAccountProvisioner::roles(), true)) {
            $this->error('Peran tidak dikenal: '.$role.'. Pilihan: '.implode(', ', LoginAccountProvisioner::roles()));

            return self::FAILURE;
        }

        $missing = collect(LoginAccountProvisioner::roles())
            ->diff(Role::whereIn('name', LoginAccountProvisioner::roles())->pluck('name'));

        if ($missing->isNotEmpty()) {
            $this->error('Peran belum tersedia: '.$missing->implode(', ').'. Jalankan: php artisan db:seed --class=RolePermissionSeeder');

            return self::FAILURE;
        }

        $dryRun = (bool) $this->option('dry-run');
        $roleFilter = $role !== '' ? $role : null;

        DB::beginTransaction();

        try {
            $result = $provisioner->provision($roleFilter);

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
        $this->table(
            ['Metrik', 'Jumlah'],
            collect($result)
                ->map(fn (int $value, string $key): array => [str_replace('_', ' ', $key), $value])
                ->values()
                ->all(),
        );

        $this->line('Total akun di sistem: '.User::count());
        $this->line('Setiap akun baru mendapat sandi awal acak; cetak lewat menu Kartu Login. Pemilik wajib menggantinya saat login pertama.');

        return self::SUCCESS;
    }
}
