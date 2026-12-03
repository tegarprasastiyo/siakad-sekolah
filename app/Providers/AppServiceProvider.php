<?php

namespace App\Providers;

use App\Listeners\RecordAuthenticationActivity;
use App\Notifications\Channels\WhatsAppChannel;
use App\Services\Payments\MidtransGateway;
use App\Services\WhatsApp\FonnteGateway;
use App\Services\WhatsApp\LogGateway;
use App\Services\WhatsApp\WhatsAppGateway;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(WhatsAppGateway::class, fn () => config('services.whatsapp.driver') === 'fonnte'
            ? new FonnteGateway((string) config('services.fonnte.token'), (string) config('services.fonnte.endpoint'))
            : new LogGateway);

        $this->app->bind(MidtransGateway::class, fn () => new MidtransGateway(
            (string) config('services.midtrans.server_key'),
            (bool) config('services.midtrans.is_production'),
        ));
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();

        Event::subscribe(RecordAuthenticationActivity::class);

        Notification::extend('whatsapp', fn () => new WhatsAppChannel);
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
