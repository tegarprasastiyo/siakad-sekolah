<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('school:send-assignment-reminders')->dailyAt('18:00')->withoutOverlapping();
Schedule::command('finance:send-invoice-reminders')->dailyAt('07:00')->withoutOverlapping();

// SEC-06: cadangan database harian, berkas unggahan mingguan.
Schedule::command('backup:run')->dailyAt('01:00')->withoutOverlapping();
Schedule::command('backup:run --files')->weeklyOn(0, '02:00')->withoutOverlapping();
