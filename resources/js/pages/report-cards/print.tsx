import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Download } from 'lucide-react';
import Letterhead from '@/components/letters/letterhead';
import { Button } from '@/components/ui/button';

type Item = {
    id: number;
    subject: string;
    score: number;
    kkm: number;
    predicate: string;
    description: string;
};

type PrintCard = {
    id: number;
    status: 'draft' | 'final';
    student: { name: string; nis: string; nisn: string | null } | null;
    class_name: string | null;
    homeroom: { name: string; nip: string | null } | null;
    year: string | null;
    semester: string | null;
    homeroom_note: string | null;
    attendance: { sakit: number; izin: number; alpha: number };
    finalized_at: string | null;
    items: Item[];
    extracurriculars: {
        name: string;
        predicate: string | null;
        description: string | null;
    }[];
    achievements: { title: string; detail: string }[];
};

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
        headmaster: string | null;
        headmaster_nip: string | null;
    };
    cards: PrintCard[];
};

const longDate = (value: string | null) =>
    (value ? new Date(value) : new Date()).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });

const cell = { border: '0.3mm solid #000', padding: '1.5mm 2mm' } as const;

function Signature({
    caption,
    name,
    nip,
}: {
    caption: string;
    name: string | null | undefined;
    nip: string | null | undefined;
}) {
    return (
        <div className="text-left text-[11pt] leading-tight">
            <p>{caption}</p>
            <div className="h-[20mm]" aria-hidden="true" />
            <p className="font-bold underline underline-offset-2">
                {name ?? '........................................'}
            </p>
            <p>NIP. {nip ?? '-'}</p>
        </div>
    );
}

export default function ReportCardPrint({ backUrl, school, cards }: Props) {
    return (
        <>
            <Head title="Cetak Rapor" />
            <style>{`
                @page { size: A4; margin: 0; }
                .letterhead-rules { display: grid; gap: 1mm; }
                .letterhead-rules > div:first-child { border-top: 1.5mm solid #000; }
                .letterhead-rules > div:last-child { border-top: 0.35mm solid #000; }
                @media print {
                    html, body, #app { margin: 0 !important; padding: 0 !important; background: #fff !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                    .report-print-shell { min-height: 0 !important; padding: 0 !important; background: #fff !important; }
                    .report-screen-actions { display: none !important; }
                    .report-paper { width: 210mm !important; min-height: 297mm !important; margin: 0 !important; padding: 7mm 14mm 10mm !important; box-shadow: none !important; break-after: page; }
                    .report-paper:last-child { break-after: auto; }
                }
            `}</style>
            <div className="report-print-shell min-h-screen bg-slate-100 px-3 py-5 sm:px-6">
                <div className="report-screen-actions mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-3">
                    <Button asChild variant="outline">
                        <Link href={backUrl}>
                            <ArrowLeft className="mr-2 size-4" />
                            Kembali
                        </Link>
                    </Button>
                    <Button
                        onClick={() => window.print()}
                        disabled={cards.length === 0}
                    >
                        <Download className="mr-2 size-4" />
                        Ekspor PDF ({cards.length} rapor)
                    </Button>
                </div>

                {cards.length === 0 && (
                    <p className="mx-auto max-w-[210mm] rounded-md bg-white p-6 text-sm text-slate-600">
                        Belum ada rapor yang disusun untuk kelas ini.
                    </p>
                )}

                {cards.map((card) => (
                    <article
                        key={card.id}
                        className="report-paper mx-auto mb-6 min-h-[297mm] w-full max-w-[210mm] bg-white px-6 py-7 text-[11pt] leading-[1.35] text-black shadow-xl sm:px-[14mm] sm:py-[9mm]"
                        style={{
                            fontFamily: 'Arial, Helvetica, sans-serif',
                            backgroundColor: '#fff',
                        }}
                    >
                        <Letterhead
                            logo={school.logo_url}
                            name={school.letterhead_name || school.name}
                            address={
                                school.letterhead_address ||
                                school.address ||
                                ''
                            }
                            legal={school.letterhead_legal || ''}
                            image={school.letterhead_image_url}
                        />

                        <h2 className="pt-4 pb-3 text-center text-[14pt] font-bold uppercase">
                            Laporan Hasil Belajar
                            {card.status !== 'final' && (
                                <span className="ml-2 text-[10pt] font-normal normal-case">
                                    (draf)
                                </span>
                            )}
                        </h2>

                        <div className="grid grid-cols-2 gap-x-6 text-[10.5pt]">
                            <div className="grid grid-cols-[28mm_3mm_1fr]">
                                <span>Nama</span>
                                <span>:</span>
                                <span className="font-bold">
                                    {card.student?.name}
                                </span>
                                <span>NIS / NISN</span>
                                <span>:</span>
                                <span>
                                    {card.student?.nis} /{' '}
                                    {card.student?.nisn ?? '-'}
                                </span>
                            </div>
                            <div className="grid grid-cols-[28mm_3mm_1fr]">
                                <span>Kelas</span>
                                <span>:</span>
                                <span>{card.class_name ?? '-'}</span>
                                <span>Tahun / Smt</span>
                                <span>:</span>
                                <span className="capitalize">
                                    {card.year} / {card.semester}
                                </span>
                            </div>
                        </div>

                        <table
                            className="mt-4 w-full text-[10pt]"
                            style={{ borderCollapse: 'collapse' }}
                        >
                            <thead>
                                <tr style={{ background: '#f1f5f9' }}>
                                    <th style={cell} className="w-[8mm]">
                                        No
                                    </th>
                                    <th style={cell} className="text-left">
                                        Mata Pelajaran
                                    </th>
                                    <th style={cell} className="w-[13mm]">
                                        KKM
                                    </th>
                                    <th style={cell} className="w-[14mm]">
                                        Nilai
                                    </th>
                                    <th style={cell} className="w-[16mm]">
                                        Predikat
                                    </th>
                                    <th style={cell} className="text-left">
                                        Capaian Kompetensi
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {card.items.length === 0 && (
                                    <tr>
                                        <td
                                            style={cell}
                                            colSpan={6}
                                            className="text-center"
                                        >
                                            Belum ada nilai.
                                        </td>
                                    </tr>
                                )}
                                {card.items.map((item, index) => (
                                    <tr key={item.id} className="align-top">
                                        <td
                                            style={cell}
                                            className="text-center"
                                        >
                                            {index + 1}
                                        </td>
                                        <td style={cell}>{item.subject}</td>
                                        <td
                                            style={cell}
                                            className="text-center"
                                        >
                                            {item.kkm}
                                        </td>
                                        <td
                                            style={cell}
                                            className="text-center"
                                        >
                                            {Math.round(item.score)}
                                        </td>
                                        <td
                                            style={cell}
                                            className="text-center"
                                        >
                                            {item.predicate}
                                        </td>
                                        <td style={cell}>{item.description}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <table
                            className="mt-4 w-full text-[10pt]"
                            style={{ borderCollapse: 'collapse' }}
                        >
                            <thead>
                                <tr style={{ background: '#f1f5f9' }}>
                                    <th style={{ ...cell, width: '8mm' }}>
                                        No
                                    </th>
                                    <th style={cell}>Ekstrakurikuler</th>
                                    <th style={{ ...cell, width: '28mm' }}>
                                        Predikat
                                    </th>
                                    <th style={cell}>Keterangan</th>
                                </tr>
                            </thead>
                            <tbody>
                                {card.extracurriculars.length === 0 ? (
                                    <tr>
                                        <td style={cell} colSpan={4}>
                                            -
                                        </td>
                                    </tr>
                                ) : (
                                    card.extracurriculars.map((item, index) => (
                                        <tr key={`${item.name}-${index}`}>
                                            <td
                                                style={cell}
                                                className="text-center"
                                            >
                                                {index + 1}
                                            </td>
                                            <td style={cell}>{item.name}</td>
                                            <td style={cell}>
                                                {item.predicate ?? '-'}
                                            </td>
                                            <td style={cell}>
                                                {item.description ?? '-'}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>

                        {card.achievements.length > 0 && (
                            <table
                                className="mt-4 w-full text-[10pt]"
                                style={{ borderCollapse: 'collapse' }}
                            >
                                <thead>
                                    <tr style={{ background: '#f1f5f9' }}>
                                        <th style={{ ...cell, width: '8mm' }}>
                                            No
                                        </th>
                                        <th style={cell}>Prestasi</th>
                                        <th style={cell}>Keterangan</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {card.achievements.map((item, index) => (
                                        <tr key={`${item.title}-${index}`}>
                                            <td
                                                style={cell}
                                                className="text-center"
                                            >
                                                {index + 1}
                                            </td>
                                            <td style={cell}>{item.title}</td>
                                            <td style={cell}>{item.detail}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}

                        <div className="mt-4 grid grid-cols-[60mm_1fr] gap-4 text-[10pt]">
                            <table style={{ borderCollapse: 'collapse' }}>
                                <tbody>
                                    <tr style={{ background: '#f1f5f9' }}>
                                        <th style={cell} colSpan={2}>
                                            Ketidakhadiran
                                        </th>
                                    </tr>
                                    <tr>
                                        <td style={cell}>Sakit</td>
                                        <td style={cell}>
                                            {card.attendance.sakit} hari
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={cell}>Izin</td>
                                        <td style={cell}>
                                            {card.attendance.izin} hari
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={cell}>Tanpa keterangan</td>
                                        <td style={cell}>
                                            {card.attendance.alpha} hari
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                            <div style={cell} className="min-h-[24mm]">
                                <div className="font-bold">
                                    Catatan Wali Kelas
                                </div>
                                <p className="mt-1 whitespace-pre-line">
                                    {card.homeroom_note || '-'}
                                </p>
                            </div>
                        </div>

                        <div className="mt-8 grid grid-cols-2 gap-6">
                            <Signature
                                caption="Wali Kelas,"
                                name={card.homeroom?.name}
                                nip={card.homeroom?.nip}
                            />
                            <div>
                                <p className="text-[11pt]">
                                    {school.city ?? ''},{' '}
                                    {longDate(card.finalized_at)}
                                </p>
                                <Signature
                                    caption="Kepala Sekolah,"
                                    name={school.headmaster}
                                    nip={school.headmaster_nip}
                                />
                            </div>
                        </div>
                    </article>
                ))}
            </div>
        </>
    );
}
