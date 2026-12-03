import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { logout } from '@/routes';

type Props = {
    email: string;
    passwordRules: string;
};

export default function ForcePassword({ email, passwordRules }: Props) {
    return (
        <>
            <Head title="Ganti sandi awal" />

            <Form
                action="/ganti-sandi"
                method="put"
                resetOnSuccess={[
                    'current_password',
                    'password',
                    'password_confirmation',
                ]}
            >
                {({ processing, errors }) => (
                    <div className="grid gap-6">
                        <div className="grid gap-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                value={email}
                                autoComplete="username"
                                readOnly
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="current_password">
                                Sandi awal (dari kartu login)
                            </Label>
                            <PasswordInput
                                id="current_password"
                                name="current_password"
                                autoComplete="current-password"
                                autoFocus
                                placeholder="Sandi awal"
                            />
                            <InputError message={errors.current_password} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="password">Sandi baru</Label>
                            <PasswordInput
                                id="password"
                                name="password"
                                autoComplete="new-password"
                                placeholder="Sandi baru"
                                passwordrules={passwordRules}
                            />
                            <InputError message={errors.password} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="password_confirmation">
                                Ulangi sandi baru
                            </Label>
                            <PasswordInput
                                id="password_confirmation"
                                name="password_confirmation"
                                autoComplete="new-password"
                                placeholder="Ulangi sandi baru"
                                passwordrules={passwordRules}
                            />
                            <InputError
                                message={errors.password_confirmation}
                            />
                        </div>

                        <Button
                            type="submit"
                            className="mt-2 w-full"
                            disabled={processing}
                        >
                            {processing && <Spinner />}
                            Simpan sandi baru
                        </Button>

                        <div className="text-center text-sm text-muted-foreground">
                            Bukan akun Anda?{' '}
                            <TextLink href={logout()}>
                                Keluar
                            </TextLink>
                        </div>
                    </div>
                )}
            </Form>
        </>
    );
}

ForcePassword.layout = {
    title: 'Ganti sandi awal',
    description:
        'Demi keamanan, ganti sandi awal dari kartu login dengan sandi milik Anda sendiri.',
};
