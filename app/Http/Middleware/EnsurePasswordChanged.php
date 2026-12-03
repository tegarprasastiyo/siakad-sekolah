<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * AUTH-01: akun dengan sandi awal/hasil reset tidak boleh membuka halaman apa pun
 * sebelum menetapkan sandinya sendiri.
 */
class EnsurePasswordChanged
{
    /** Route yang tetap boleh diakses selama sandi belum diganti. */
    private const ALLOWED_ROUTES = [
        'password.force',
        'password.force.update',
        'logout',
        'verification.notice',
        'verification.verify',
        'verification.send',
    ];

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user === null || ! $user->must_change_password) {
            return $next($request);
        }

        if ($request->routeIs(...self::ALLOWED_ROUTES)) {
            return $next($request);
        }

        if ($request->expectsJson()) {
            abort(423, 'Ganti sandi awal terlebih dahulu.');
        }

        return redirect()->route('password.force');
    }
}
