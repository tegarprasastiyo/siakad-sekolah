import { Head, Link } from '@inertiajs/react';
import { useEffect } from 'react';
import { ArrowLeft, Printer } from 'lucide-react';
import type { LoginCard, LoginCardSchool } from '@/types';

type Props = {
    cards: LoginCard[];
    filters: { search: string; role: string };
    school: LoginCardSchool;
};

function Row({
    label,
    value,
    mono = false,
    strong = false,
}: {
    label: string;
    value: string;
    mono?: boolean;
    strong?: boolean;
}) {
    return (
        <div className="flex gap-2">
            <span className="w-14 shrink-0 text-[9px] tracking-wide text-slate-500 uppercase">
                {label}
            </span>
            <span
                className={[
                    'min-w-0 flex-1 break-words',
                    mono ? 'font-mono' : '',
                    strong ? 'font-semibold' : '',
                ].join(' ')}
            >
                {value}
            </span>
        </div>
    );
}

export default function LoginCardsPrint({ cards, school }: Props) {
    useEffect(() => {
        const timeout = setTimeout(() => window.print(), 700);

        return () => clearTimeout(timeout);
    }, []);

    const loginUrl = school.website ?? 'https://siakadsmksassyifa.ac.id';

    return (
        <>
            <Head title="Cetak Kartu Login" />

            <style>{`
                @page { size: A4; margin: 10mm; }
                @media print {
                    .no-print { display: none !important; }
                    body { background: #fff !important; }
                }
            `}</style>

            <div className="min-h-screen bg-white px-4 py-4 text-slate-900 print:px-0 print:py-0">
                <div className="no-print mx-auto mb-4 flex max-w-5xl flex-wrap items-center justify-between gap-3 rounded-lg border bg-slate-50 p-3">
                    <div>
                        <p className="text-sm font-semibold">
                            Cetak Kartu Login
                        </p>
                        <p className="text-xs text-slate-500">
                            {cards.length} kartu siap dicetak. Gunakan
                            &ldquo;Simpan sebagai PDF&rdquo; pada dialog cetak
                            bila perlu.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Link
                            href="/kartu-login"
                            className="inline-flex items-center gap-1.5 rounded-md border bg-white px-3 py-1.5 text-sm font-medium hover:bg-slate-100"
                        >
                            <ArrowLeft className="size-4" />
                            Kembali
                        </Link>
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700"
                        >
                            <Printer className="size-4" />
                            Cetak Sekarang
                        </button>
                    </div>
                </div>

                {cards.length === 0 ? (
                    <div className="mx-auto max-w-5xl rounded-lg border border-dashed p-8 text-center text-sm text-slate-500">
                        Tidak ada akun untuk dicetak.
                    </div>
                ) : (
                    <div className="mx-auto grid max-w-5xl grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 print:gap-2">
                        {cards.map((card) => (
                            <div
                                key={card.id}
                                className="break-inside-avoid rounded-lg border border-slate-300 p-3 text-[11px] leading-snug"
                            >
                                <div className="flex items-start justify-between gap-2 border-b border-dashed border-slate-300 pb-1.5">
                                    <div className="min-w-0">
                                        <p className="truncate text-[11px] font-semibold tracking-wide uppercase">
                                            {school.name}
                                        </p>
                                        <p className="text-[9px] text-slate-500">
                                            Kartu Akun Login
                                        </p>
                                    </div>
                                    <span className="shrink-0 rounded-sm bg-slate-900 px-1.5 py-0.5 text-[9px] font-medium text-white">
                                        {card.group}
                                    </span>
                                </div>

                                <div className="mt-1.5 space-y-1">
                                    <Row
                                        label="Nama"
                                        value={card.name}
                                        strong
                                    />
                                    {card.class_name !== '' && (
                                        <Row
                                            label="Kelas"
                                            value={card.class_name}
                                        />
                                    )}
                                    {card.identifier !== '' && (
                                        <Row
                                            label="NIS/NIP"
                                            value={card.identifier}
                                        />
                                    )}
                                    <Row
                                        label="Email"
                                        value={card.email}
                                        mono
                                    />
                                    <Row
                                        label="Sandi"
                                        value={
                                            card.password ??
                                            '(sudah diganti pemilik)'
                                        }
                                        mono
                                        strong
                                    />
                                </div>

                                <p className="mt-1.5 border-t border-dashed border-slate-300 pt-1 text-[9px] text-slate-500">
                                    Masuk: {loginUrl}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}
