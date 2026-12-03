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
        address: string | null;
        city: string | null;
        logo_url: string | null;
        letterhead_image_url: string | null;
        letterhead_name: string | null;
        letterhead_address: string | null;
        letterhead_legal: string | null;
    };
    receipt: {
        number: string;
        amount: number;
        method: 'tunai' | 'transfer' | 'online';
        paid_on: string;
        verified_at: string | null;
        treasurer: string | null;
        invoice_number: string | null;
        invoice_title: string | null;
        student: { name: string; nis: string } | null;
        class_name: string | null;
        remaining: number;
        verify_url: string;
    };
};

const longDate = (value: string | null) =>
    (value ? new Date(value) : new Date()).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });

const cell = { border: '0.3mm solid #000', padding: '1.5mm 2mm' } as const;

export default function ReceiptPrint({ backUrl, school, receipt }: Props) {
    const rows: [string, string][] = [
        ['Nomor kwitansi', receipt.number],
        ['Telah diterima dari', receipt.student?.name ?? '—'],
        [
            'NIS / Kelas',
            `${receipt.student?.nis ?? '—'} / ${receipt.class_name ?? '—'}`,
        ],
        [
            'Untuk pembayaran',
            `${receipt.invoice_title ?? '—'} (${receipt.invoice_number ?? '—'})`,
        ],
        ['Jumlah', rupiah(receipt.amount)],
        [
            'Metode',
            {
                tunai: 'Tunai',
                transfer: 'Transfer bank',
                online: 'Pembayaran online',
            }[receipt.method],
        ],
        ['Tanggal bayar', longDate(receipt.paid_on)],
        [
            'Sisa tagihan',
            receipt.remaining > 0 ? rupiah(receipt.remaining) : 'Lunas',
        ],
    ];

    return (
        <>
            <Head title={`Kwitansi ${receipt.number}`} />
            <style>{`
                @page { size: A5 landscape; margin: 0; }
                .letterhead-rules { display: grid; gap: 1mm; }
                .letterhead-rules > div:first-child { border-top: 1.5mm solid #000; }
                .letterhead-rules > div:last-child { border-top: 0.35mm solid #000; }
                @media print {
                    html, body, #app { margin: 0 !important; padding: 0 !important; background: #fff !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                    .receipt-shell { min-height: 0 !important; padding: 0 !important; background: #fff !important; }
                    .receipt-actions { display: none !important; }
                    .receipt-paper { width: 210mm !important; min-height: 148mm !important; margin: 0 !important; padding: 6mm 12mm !important; box-shadow: none !important; }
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
                    className="receipt-paper mx-auto min-h-[148mm] w-full max-w-[210mm] bg-white px-6 py-6 text-[10.5pt] leading-[1.35] text-black shadow-xl sm:px-[12mm]"
                    style={{
                        fontFamily: 'Arial, Helvetica, sans-serif',
                        backgroundColor: '#fff',
                    }}
                >
                    <Letterhead
                        logo={school.logo_url}
                        name={school.letterhead_name || school.name}
                        address={
                            school.letterhead_address || school.address || ''
                        }
                        legal={school.letterhead_legal || ''}
                        image={school.letterhead_image_url}
                    />

                    <h2 className="pt-3 pb-2 text-center text-[13pt] font-bold uppercase">
                        Kwitansi Pembayaran
                    </h2>

                    <div className="flex items-start gap-5">
                        <table className="w-full border-collapse">
                            <tbody>
                                {rows.map(([label, value]) => (
                                    <tr key={label}>
                                        <td
                                            style={cell}
                                            className="w-[42mm] font-bold"
                                        >
                                            {label}
                                        </td>
                                        <td style={cell}>{value}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div className="flex shrink-0 flex-col items-center gap-1 text-center text-[8pt]">
                            <QrCode
                                value={receipt.verify_url}
                                size={96}
                                alt="Kode QR verifikasi kwitansi"
                            />
                            <span>
                                Pindai untuk
                                <br />
                                memeriksa keaslian
                            </span>
                        </div>
                    </div>

                    <div className="mt-6 flex justify-end">
                        <div className="text-left">
                            <p>
                                {school.city ?? ''},{' '}
                                {longDate(
                                    receipt.verified_at ?? receipt.paid_on,
                                )}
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
