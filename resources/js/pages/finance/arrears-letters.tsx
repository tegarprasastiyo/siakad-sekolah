import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Download } from 'lucide-react';
import { rupiah } from '@/components/finance/format';
import Letterhead from '@/components/letters/letterhead';
import { Button } from '@/components/ui/button';

type Letter = {
    id: number;
    number: string;
    issued_on: string;
    pay_by: string;
    total: number;
    treasurer: string | null;
    items: {
        number: string;
        title: string;
        due_date: string;
        remaining: number;
    }[];
    student: {
        name: string | null;
        nis: string | null;
        class_name: string | null;
        guardian: string | null;
    };
};

type Props = {
    school: {
        name: string;
        city: string | null;
        headmaster: string | null;
        logo_url: string | null;
        letterhead_image_url: string | null;
        letterhead_name: string | null;
        letterhead_address: string | null;
        letterhead_legal: string | null;
    };
    letters: Letter[];
};

const longDate = (value: string) =>
    new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });

const cell = { border: '0.3mm solid #000', padding: '1.2mm 2mm' } as const;
const blank = '........................................';

function LetterPage({
    letter,
    school,
}: {
    letter: Letter;
    school: Props['school'];
}) {
    return (
        <article
            className="letter-paper mx-auto mb-6 w-full max-w-[210mm] bg-white px-6 py-8 text-[11pt] leading-[1.45] text-black shadow-xl sm:px-[20mm]"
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

            <p className="mt-4 text-right">
                {school.city ?? ''}, {longDate(letter.issued_on)}
            </p>
            <table className="mt-2">
                <tbody>
                    {(
                        [
                            ['Nomor', letter.number, false],
                            ['Lampiran', '-', false],
                            [
                                'Perihal',
                                'Pemberitahuan Tunggakan Biaya Pendidikan',
                                true,
                            ],
                        ] as [string, string, boolean][]
                    ).map(([label, value, bold]) => (
                        <tr key={label}>
                            <td className="w-[22mm] align-top whitespace-nowrap">
                                {label}
                            </td>
                            <td className="w-[4mm] align-top">:</td>
                            <td className={bold ? 'font-bold' : undefined}>
                                {value}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <div className="mt-5">
                <p>Kepada Yth.</p>
                <p className="font-bold">
                    Bapak/Ibu {letter.student.guardian ?? 'Orang Tua/Wali'}
                </p>
                <p>Orang tua/wali dari {letter.student.name}</p>
                <p>di Tempat</p>
            </div>

            <p className="mt-5">Dengan hormat,</p>
            <p className="mt-2 text-justify">
                Berdasarkan catatan administrasi keuangan sekolah per tanggal{' '}
                {longDate(letter.issued_on)}, ananda:
            </p>
            <table className="my-2 ml-[10mm]">
                <tbody>
                    <tr>
                        <td className="w-[25mm]">Nama</td>
                        <td>: {letter.student.name}</td>
                    </tr>
                    <tr>
                        <td>NIS</td>
                        <td>: {letter.student.nis}</td>
                    </tr>
                    <tr>
                        <td>Kelas</td>
                        <td>: {letter.student.class_name ?? '-'}</td>
                    </tr>
                </tbody>
            </table>
            <p className="text-justify">
                masih memiliki tagihan yang telah melewati jatuh tempo dengan
                rincian sebagai berikut:
            </p>

            <table className="mt-2 w-full border-collapse text-[10pt]">
                <thead>
                    <tr>
                        <th style={cell} className="w-[8mm] text-center">
                            No
                        </th>
                        <th style={cell} className="text-left">
                            Tagihan
                        </th>
                        <th style={cell} className="w-[28mm] text-center">
                            Jatuh tempo
                        </th>
                        <th style={cell} className="w-[32mm] text-right">
                            Sisa
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {letter.items.map((item, index) => (
                        <tr key={item.number}>
                            <td style={cell} className="text-center">
                                {index + 1}
                            </td>
                            <td style={cell}>
                                {item.title}{' '}
                                <span className="text-[9pt]">
                                    ({item.number})
                                </span>
                            </td>
                            <td style={cell} className="text-center">
                                {longDate(item.due_date)}
                            </td>
                            <td
                                style={cell}
                                className="text-right tabular-nums"
                            >
                                {rupiah(item.remaining)}
                            </td>
                        </tr>
                    ))}
                    <tr>
                        <td
                            style={cell}
                            colSpan={3}
                            className="text-right font-bold"
                        >
                            Total tunggakan
                        </td>
                        <td
                            style={cell}
                            className="text-right font-bold tabular-nums"
                        >
                            {rupiah(letter.total)}
                        </td>
                    </tr>
                </tbody>
            </table>

            <p className="mt-3 text-justify">
                Kami mohon Bapak/Ibu dapat melunasi tunggakan tersebut paling
                lambat tanggal <strong>{longDate(letter.pay_by)}</strong>.
                Pembayaran dapat dilakukan langsung kepada bendahara sekolah
                atau melalui portal orang tua. Apabila pembayaran telah
                dilakukan setelah tanggal surat ini, mohon surat ini diabaikan.
                Bila mengalami kendala, Bapak/Ibu dipersilakan menghubungi
                bendahara sekolah untuk membicarakan cara pembayaran.
            </p>
            <p className="mt-2 text-justify">
                Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima
                kasih.
            </p>

            <div className="mt-8 grid grid-cols-2 gap-8 text-center">
                <div>
                    <p>Mengetahui,</p>
                    <p>Kepala Sekolah</p>
                    <div className="h-[20mm]" aria-hidden="true" />
                    <p className="font-bold underline underline-offset-2">
                        {school.headmaster || blank}
                    </p>
                </div>
                <div>
                    <p>&nbsp;</p>
                    <p>Bendahara</p>
                    <div className="h-[20mm]" aria-hidden="true" />
                    <p className="font-bold underline underline-offset-2">
                        {letter.treasurer || blank}
                    </p>
                </div>
            </div>
        </article>
    );
}

export default function ArrearsLetters({ school, letters }: Props) {
    return (
        <>
            <Head title={`Surat Tunggakan (${letters.length})`} />
            <style>{`
                @page { size: A4 portrait; margin: 0; }
                .letterhead-rules { display: grid; gap: 1mm; }
                .letterhead-rules > div:first-child { border-top: 1.5mm solid #000; }
                .letterhead-rules > div:last-child { border-top: 0.35mm solid #000; }
                @media print {
                    html, body, #app { margin: 0 !important; padding: 0 !important; background: #fff !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                    .letter-shell { min-height: 0 !important; padding: 0 !important; background: #fff !important; }
                    .letter-actions { display: none !important; }
                    .letter-paper { width: 210mm !important; min-height: 297mm !important; margin: 0 !important; padding: 12mm 20mm !important; box-shadow: none !important; break-after: page; }
                    .letter-paper:last-child { break-after: auto; }
                }
            `}</style>
            <div className="letter-shell min-h-screen bg-slate-100 px-3 py-5 sm:px-6">
                <div className="letter-actions mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-3">
                    <Button asChild variant="outline">
                        <Link href="/keuangan/tunggakan">
                            <ArrowLeft className="mr-2 size-4" />
                            Kembali
                        </Link>
                    </Button>
                    <span className="text-sm text-muted-foreground">
                        {letters.length} surat
                    </span>
                    <Button onClick={() => window.print()}>
                        <Download className="mr-2 size-4" />
                        Cetak / Ekspor PDF
                    </Button>
                </div>
                {letters.map((letter) => (
                    <LetterPage
                        key={letter.id}
                        letter={letter}
                        school={school}
                    />
                ))}
            </div>
        </>
    );
}
