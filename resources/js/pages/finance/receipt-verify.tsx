import { Head } from '@inertiajs/react';
import { CircleCheck, CircleX } from 'lucide-react';
import { formatDate, rupiah } from '@/components/finance/format';

type Props = {
    school: string;
    valid: boolean;
    receipt: {
        number: string;
        amount: number;
        paid_on: string;
        invoice_title: string | null;
        student: string;
    } | null;
};

export default function ReceiptVerify({ school, valid, receipt }: Props) {
    return (
        <>
            <Head title="Verifikasi Kwitansi" />
            <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4 dark:bg-background">
                <div className="w-full max-w-md rounded-xl border bg-card p-6 shadow-sm">
                    <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                        {school}
                    </div>
                    <h1 className="mt-1 text-xl font-semibold">
                        Verifikasi Kwitansi
                    </h1>

                    {valid && receipt ? (
                        <>
                            <div className="mt-4 flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                                <CircleCheck className="size-5" />
                                <span className="font-medium">
                                    Kwitansi ini sah dan tercatat.
                                </span>
                            </div>
                            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                                <dt className="text-muted-foreground">Nomor</dt>
                                <dd className="font-medium">
                                    {receipt.number}
                                </dd>
                                <dt className="text-muted-foreground">Siswa</dt>
                                <dd>{receipt.student}</dd>
                                <dt className="text-muted-foreground">Untuk</dt>
                                <dd>{receipt.invoice_title ?? '—'}</dd>
                                <dt className="text-muted-foreground">
                                    Jumlah
                                </dt>
                                <dd className="tabular-nums">
                                    {rupiah(receipt.amount)}
                                </dd>
                                <dt className="text-muted-foreground">
                                    Tanggal
                                </dt>
                                <dd>{formatDate(receipt.paid_on)}</dd>
                            </dl>
                        </>
                    ) : (
                        <div className="mt-4 flex items-center gap-2 text-red-600 dark:text-red-400">
                            <CircleX className="size-5" />
                            <span className="font-medium">
                                Kwitansi tidak berlaku atau belum diterima
                                bendahara.
                            </span>
                        </div>
                    )}
                </div>
            </main>
        </>
    );
}
