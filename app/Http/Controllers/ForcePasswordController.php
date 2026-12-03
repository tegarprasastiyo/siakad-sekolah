<?php

namespace App\Http\Controllers;

use App\Concerns\PasswordValidationRules;
use App\Services\ActivityLogger;
use App\Support\InitialPassword;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ForcePasswordController extends Controller
{
    use PasswordValidationRules;

    public function edit(Request $request): Response|RedirectResponse
    {
        if (! $request->user()?->must_change_password) {
            return redirect()->route('dashboard');
        }

        return Inertia::render('auth/force-password', [
            'email' => $request->user()->email,
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_if($user === null, 403);

        $data = $request->validate([
            'current_password' => $this->currentPasswordRules(),
            'password' => $this->passwordRules(),
        ]);

        if (Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages([
                'password' => 'Sandi baru harus berbeda dari sandi awal.',
            ]);
        }

        $user->forceFill(['password' => $data['password']])->save();
        InitialPassword::clear($user);

        ActivityLogger::log('update', 'Mengganti sandi awal', $user, 'users');

        return redirect()->route('dashboard')->with('success', 'Sandi berhasil diganti. Selamat datang!');
    }
}
