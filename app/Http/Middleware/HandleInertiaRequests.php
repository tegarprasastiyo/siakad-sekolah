<?php

namespace App\Http\Middleware;

use App\Models\SchoolSetting;
use App\Support\Navigation;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        if ($user !== null) {
            $user->loadMissing('roles.permissions');
        }

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user === null ? null : [
                    ...$user->toArray(),
                    'roles' => $user->roleNames(),
                    'permissions' => $user->permissionNames(),
                    'role_labels' => $user->roles->pluck('label')->values()->all(),
                    'navigation' => Navigation::for($user),
                ],
            ],
            'school' => $this->schoolViewModel(),
            'unreadNotifications' => $user?->unreadNotifications()->count() ?? 0,
            'flash' => [
                'success' => session('success'),
                'error' => session('error'),
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function schoolViewModel(): array
    {
        /** @var SchoolSetting $setting */
        $setting = SchoolSetting::current();

        return [
            'school_name' => $setting->school_name,
            'npsn' => $setting->npsn,
            'address' => $setting->address,
            'city' => $setting->city,
            'phone' => $setting->phone,
            'email' => $setting->email,
            'website' => $setting->website,
            'headmaster' => $setting->headmaster,
            'logo_path' => $setting->logo_path,
            'logo_bg' => $setting->logo_bg,
            'header_bg' => $setting->header_bg,
            'footer_bg' => $setting->footer_bg,
            'hero_photo' => $setting->hero_photo,
            'logo_url' => $setting->logo_path !== null ? '/storage/'.$setting->logo_path : null,
            'favicon_url' => $setting->favicon_url,
            'hero_url' => $setting->hero_photo !== null ? '/storage/'.$setting->hero_photo : null,
            'landing' => $setting->landing ?? [],
            'landing_en' => $setting->landing_en ?? [],
            'landing_media' => $setting->landing_media ?? [],
            'landing_media_urls' => collect($setting->landing_media ?? [])
                ->mapWithKeys(fn (string $path, string $slot) => [$slot => '/storage/'.$path])
                ->all(),
        ];
    }
}
