import { Head, Link } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { ArrowLeft, Printer } from 'lucide-react';
import { qrDataUrl } from '@/lib/qr';

type Props = {
    item: { id: number; name: string; lab: string | null };
    school: string;
    labels: { id: number; code: string; url: string; received_year: string }[];
};

export default function LabLabels({ item, school, labels }: Props) {
    const [images, setImages] = useState<Record<number, string> | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let active = true;

        Promise.all(
            labels.map(
                async (label) =>
                    [label.id, await qrDataUrl(label.url, 240)] as const,
            ),
        )
            .then((entries) => {
                if (active) {
                    setImages(Object.fromEntries(entries));
                }
            })
            .catch(() => {
                if (active) {
                    setFailed(true);
                }
            });

        return () => {
            active = false;
        };
    }, [labels]);

    // Cetak otomatis setelah semua QR selesai dibuat.
    useEffect(() => {
        if (images === null || labels.length === 0) {
            return;
        }

        const timeout = setTimeout(() => window.print(), 400);

        return () => clearTimeout(timeout);
    }, [images, labels.length]);

    return (
        <>
            <Head title={`Label ${item.name}`} />
            <style>{`
                @page { size: A4; margin: 8mm; }
                @media print {
                    .no-print { display: none !important; }
                    body { background: #fff !important; }
                }
            `}</style>

            <div className="no-print flex flex-wrap items-center gap-3 border-b bg-white p-4 text-slate-900">
                <Link
                    href={`/lab/alat/${item.id}`}
                    className="inline-flex items-center gap-2 text-sm hover:underline"
                >
                    <ArrowLeft className="size-4" />
                    Kembali
                </Link>
                <span className="text-sm text-slate-600">
                    {labels.length} label · {item.name}
                    {item.lab ? ` · ${item.lab}` : ''}. Ukuran label ±6 × 2,8
                    cm, tempel di bagian alat yang mudah dipindai.
                </span>
                <button
                    type="button"
                    onClick={() => window.print()}
                    className="ml-auto inline-flex items-center gap-2 rounded-md bg-slate-900 px-3 py-1.5 text-sm text-white"
                >
                    <Printer className="size-4" />
                    Cetak
                </button>
            </div>

            <main className="min-h-screen bg-white p-4 text-slate-900 print:min-h-0 print:p-0">
                {failed && (
                    <p className="no-print mb-3 text-sm text-red-700">
                        Kode QR gagal dibuat. Muat ulang halaman ini lalu coba
                        lagi.
                    </p>
                )}
                {labels.length === 0 ? (
                    <p className="text-sm">Belum ada unit untuk dicetak.</p>
                ) : (
                    <div className="grid grid-cols-3 gap-[3mm]">
                        {labels.map((label) => (
                            <div
                                key={label.id}
                                className="flex h-[28mm] break-inside-avoid items-center gap-[2mm] overflow-hidden rounded-[1.5mm] border border-dashed border-slate-400 p-[2mm]"
                            >
                                {images?.[label.id] ? (
                                    <img
                                        src={images[label.id]}
                                        alt={`QR ${label.code}`}
                                        className="size-[23mm] shrink-0"
                                    />
                                ) : (
                                    <div className="size-[23mm] shrink-0 bg-slate-100" />
                                )}
                                <div className="min-w-0 leading-tight">
                                    <div className="truncate text-[6.5pt] tracking-wide text-slate-500 uppercase">
                                        {school}
                                    </div>
                                    <div className="line-clamp-2 text-[8pt] font-semibold">
                                        {item.name}
                                    </div>
                                    {item.lab && (
                                        <div className="truncate text-[6.5pt] text-slate-600">
                                            {item.lab}
                                        </div>
                                    )}
                                    <div className="mt-[1mm] font-mono text-[9pt] font-bold">
                                        {label.code}
                                    </div>
                                    <div className="text-[6pt] text-slate-500">
                                        Masuk {label.received_year}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </>
    );
}
