import { Head } from '@inertiajs/react';
import { CircleCheck, CircleX } from 'lucide-react';
import { formatDate } from '@/components/finance/format';

type Props = {
    school: string;
    valid: boolean;
    letter: {
        number: string | null;
        date: string | null;
        subject: string | null;
        signer?: string | null;
        digitally_signed?: boolean;
    } | null;
};

export default function LetterVerify({ school, valid, letter }: Props) {
    return (
        <>
            <Head title="Verifikasi Surat" />
            <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4 dark:bg-background">
                <div className="w-full max-w-md rounded-xl border bg-card p-6 shadow-sm">
                    <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                        {school}
                    </div>
                    <h1 className="mt-1 text-xl font-semibold">
                        Verifikasi Surat
                    </h1>

                    {valid && letter ? (
                        <>
                            <div className="mt-4 flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                                <CircleCheck className="size-5" />
                                <span className="font-medium">
                                    Surat ini sah dan diterbitkan sekolah.
                                </span>
                            </div>
                            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                                <dt className="text-muted-foreground">Nomor</dt>
                                <dd className="font-medium">
                                    {letter.number ?? '—'}
                                </dd>
                                <dt className="text-muted-foreground">
                                    Perihal
                                </dt>
                                <dd>{letter.subject ?? '—'}</dd>
                                <dt className="text-muted-foreground">
                                    Tanggal
                                </dt>
                                <dd>
                                    {letter.date
                                        ? formatDate(letter.date)
                                        : '—'}
                                </dd>
                                <dt className="text-muted-foreground">
                                    Penanda tangan
                                </dt>
                                <dd>
                                    {letter.signer ?? '—'}
                                    {letter.digitally_signed
                                        ? ' (TTD digital)'
                                        : ''}
                                </dd>
                            </dl>
                        </>
                    ) : (
                        <div className="mt-4 flex items-center gap-2 text-red-600 dark:text-red-400">
                            <CircleX className="size-5" />
                            <span className="font-medium">
                                Surat tidak ditemukan atau belum diterbitkan.
                            </span>
                        </div>
                    )}
                </div>
            </main>
        </>
    );
}
