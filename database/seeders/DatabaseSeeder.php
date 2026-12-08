<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $seeders = [
            RolePermissionSeeder::class,
            SchoolDataSeeder::class,
        ];

        if (app()->environment(['local', 'testing', 'preview'])) {
            $seeders[] = DemoAccountSeeder::class;
        }

        $this->call($seeders);
    }
}
