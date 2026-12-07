import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Download } from 'lucide-react';
import { rupiah } from '@/components/finance/format';
import Letterhead from '@/components/letters/letterhead';
import QrCode from '@/components/pmb/qr-code';
import { Button } from '@/components/ui/button';

type Props = {
    backUrl: string;
    school: {
        name: string;
        city: string | null;
        logo_url: string | null;
        letterhead_image_url: string | null;
        letterhead_name: string | null;
        letterhead_address: string | null;
        letterhead_legal: string | null;
    };
    receipt: {
        student: { name: string; nis: string };
        class_name: string | null;
        method: 'tunai' | 'transfer' | 'online';
        paid_on: string;
        treasurer: string | null;
        total: number;
        verify_url: string;
        lines: {
            number: string;
            invoice_number: string | null;
            title: string | null;
            amount: number;
            remaining: number;
        }[];
    };
};

const longDate = (value: string) =>
    new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });

const methodLabel = {
    tunai: 'Tunai',
    transfer: 'Transfer bank',
    online: 'Pembayaran online',
};

const cell = { border: '0.3mm solid #000', padding: '1.5mm 2mm' } as const;

export default function ReceiptCombined({ backUrl, school, receipt }: Props) {
    return (
        <>
            <Head title={`Kwitansi ${receipt.student.name}`} />
            <style>{`
                @page { size: A4 portrait; margin: 0; }
                .letterhead-rules { display: grid; gap: 1mm; }
                .letterhead-rules > div:first-child { border-top: 1.5mm solid #000; }
                .letterhead-rules > div:last-child { border-top: 0.35mm solid #000; }
                @media print {
                    html, body, #app { margin: 0 !important; padding: 0 !important; background: #fff !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                    .receipt-shell { min-height: 0 !important; padding: 0 !important; background: #fff !important; }
                    .receipt-actions { display: none !important; }
                    .receipt-paper { width: 210mm !important; margin: 0 !important; padding: 10mm 15mm !important; box-shadow: none !important; }
                }
            `}</style>
            <div className="receipt-shell min-h-screen bg-slate-100 px-3 py-5 sm:px-6">
                <div className="receipt-actions mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-3">
                    <Button asChild variant="outline">
                        <Link href={backUrl}>
                            <ArrowLeft className="mr-2 size-4" />
                            Kembali
                        </Link>
                    </Button>
                    <Button onClick={() => window.print()}>
                        <Download className="mr-2 size-4" />
                        Cetak / Ekspor PDF
                    </Button>
                </div>

                <article
                    className="receipt-paper mx-auto w-full max-w-[210mm] bg-white px-6 py-8 text-[10.5pt] leading-[1.35] text-black shadow-xl sm:px-[15mm]"
                    style={{
                        fontFamily: 'Arial, Helvetica, sans-serif',
                        backgroundColor: '#fff',
                    }}
                >
                    <Letterhead
                        logo={school.logo_url}
                        name={school.letterhead_name || school.name}
                        address={school.letterhead_address || ''}
                        legal={school.letterhead_legal || ''}
                        image={school.letterhead_image_url}
                    />

                    <h2 className="pt-3 pb-3 text-center text-[13pt] font-bold uppercase">
                        Kwitansi Pembayaran
                    </h2>

                    <div className="flex items-start justify-between gap-5">
                        <table className="border-collapse">
                            <tbody>
                                {(
                                    [
                                        [
                                            'Telah diterima dari',
                                            receipt.student.name,
                                        ],
                                        [
                                            'NIS / Kelas',
                                            `${receipt.student.nis} / ${receipt.class_name ?? '—'}`,
                                        ],
                                        ['Metode', methodLabel[receipt.method]],
                                        [
                                            'Tanggal bayar',
                                            longDate(receipt.paid_on),
                                        ],
                                    ] as [string, string][]
                                ).map(([label, value]) => (
                                    <tr key={label}>
                                        <td className="w-[42mm] py-0.5 pr-2 font-bold">
                                            {label}
                                        </td>
                                        <td className="py-0.5">: {value}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div className="flex shrink-0 flex-col items-center gap-1 text-center text-[8pt]">
                            <QrCode
                                value={receipt.verify_url}
                                size={88}
                                alt="Kode QR verifikasi kwitansi"
                            />
                            <span>
                                Pindai untuk
                                <br />
                                memeriksa keaslian
                            </span>
                        </div>
                    </div>

                    <table className="mt-4 w-full border-collapse">
                        <thead>
                            <tr>
                                <th
                                    style={cell}
                                    className="w-[8mm] text-center"
                                >
                                    No
                                </th>
                                <th style={cell} className="text-left">
                                    Untuk pembayaran
                                </th>
                                <th style={cell} className="w-[34mm] text-left">
                                    No. kwitansi
                                </th>
                                <th
                                    style={cell}
                                    className="w-[30mm] text-right"
                                >
                                    Jumlah
                                </th>
                                <th
                                    style={cell}
                                    className="w-[30mm] text-right"
                                >
                                    Sisa tagihan
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {receipt.lines.map((line, index) => (
                                <tr key={line.number}>
                                    <td style={cell} className="text-center">
                                        {index + 1}
                                    </td>
                                    <td style={cell}>
                                        {line.title ?? '—'}{' '}
                                        <span className="text-[9pt]">
                                            ({line.invoice_number ?? '—'})
                                        </span>
                                    </td>
                                    <td style={cell}>{line.number}</td>
                                    <td
                                        style={cell}
                                        className="text-right tabular-nums"
                                    >
                                        {rupiah(line.amount)}
                                    </td>
                                    <td
                                        style={cell}
                                        className="text-right tabular-nums"
                                    >
                                        {line.remaining > 0
                                            ? rupiah(line.remaining)
                                            : 'Lunas'}
                                    </td>
                                </tr>
                            ))}
                            <tr>
                                <td
                                    style={cell}
                                    colSpan={3}
                                    className="text-right font-bold"
                                >
                                    Total diterima
                                </td>
                                <td
                                    style={cell}
                                    className="text-right font-bold tabular-nums"
                                >
                                    {rupiah(receipt.total)}
                                </td>
                                <td style={cell} />
                            </tr>
                        </tbody>
                    </table>

                    <div className="mt-8 flex justify-end">
                        <div className="text-left">
                            <p>
                                {school.city ?? ''}, {longDate(receipt.paid_on)}
                            </p>
                            <p>Bendahara,</p>
                            <div className="h-[16mm]" aria-hidden="true" />
                            <p className="font-bold underline underline-offset-2">
                                {receipt.treasurer ??
                                    '........................................'}
                            </p>
                        </div>
                    </div>
                </article>
            </div>
        </>
    );
}
