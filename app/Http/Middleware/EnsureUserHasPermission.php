<?php

namespace App\Http\Middleware;

use App\Services\ActivityLogger;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserHasPermission
{
    /** Modul berisi data rahasia: percobaan akses tanpa izin dicatat di audit log. */
    public const SENSITIVE_MODULES = ['counseling', 'discipline', 'invoices', 'payments'];

    public function handle(Request $request, Closure $next, string ...$permissions): Response
    {
        $user = $request->user();

        abort_unless($user !== null, 403);

        foreach ($permissions as $permission) {
            if (! $user->hasPermissionTo($permission)) {
                $this->recordSensitiveDenial($request, $permission);

                abort(403, 'Anda tidak memiliki izin untuk melakukan aksi ini.');
            }
        }

        return $next($request);
    }

    /** Percobaan membuka data rahasia tanpa izin dicatat (KP BK-05, SEC-07). */
    private function recordSensitiveDenial(Request $request, string $permission): void
    {
        $module = strstr($permission, '.', true) ?: $permission;

        if (in_array($module, self::SENSITIVE_MODULES, true)) {
            ActivityLogger::log('access_denied', "Akses ditolak ke {$permission}: {$request->method()} /{$request->path()}", null, $module);
        }
    }
}
