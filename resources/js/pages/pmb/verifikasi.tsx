import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Download, Printer, ShieldCheck } from 'lucide-react';
import QrCode from '@/components/pmb/qr-code';
import { Button } from '@/components/ui/button';
import { downloadQrCode } from '@/lib/qr';
import type { PmbStatus } from '@/types';

type Props = {
    application: {
        registration_number: string;
        name: string;
        gender: 'L' | 'P';
        major: { id: number; code: string; name: string } | null;
        status: PmbStatus;
        submitted_at: string | null;
        reviewed_at: string | null;
    };
    proof_url: string;
};

const statusLabel: Record<PmbStatus, string> = {
    pending: 'Menunggu Verifikasi',
    diterima: 'Diterima',
    ditolak: 'Tidak Diterima',
};

const printStyle = `
@media print {
    @page { size: A4; margin: 12mm; }
    html, body { background: #fff !important; }
    .no-print { display: none !important; }
    .proof-card { box-shadow: none !important; margin: 0 !important; width: 100% !important; max-width: none !important; }
    .proof-band, .proof-badge {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
    }
}
`;

function formatDateTime(value: string | null): string {
    if (!value) {
        return '—';
    }

    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(value));
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <div className="grid gap-0.5 border-b border-dashed border-[#e2e2e2] py-2.5 last:border-b-0">
            <dt className="text-[10.5px] font-bold tracking-[0.12em] text-[#8a8a8a] uppercase">
                {label}
            </dt>
            <dd className="text-[15px] font-medium text-[#171717]">{value}</dd>
        </div>
    );
}

export default function PmbVerifikasi({ application, proof_url }: Props) {
    const { school } = usePage().props;

    const logoUrl = school?.logo_url ?? '/images/logo-smk.png';
    const schoolName = school?.school_name ?? 'SMKS As Syifa Kisaran';

    return (
        <div className="min-h-screen bg-[#f3f4f6] py-0 text-[#171717] sm:py-10 print:bg-white print:py-0">
            <Head
                title={`Bukti Pendaftaran ${application.registration_number}`}
            />
            <style media="print">{printStyle}</style>

            <div className="no-print mx-auto mb-5 flex w-full max-w-[760px] flex-wrap items-center justify-between gap-3 px-4 sm:px-0">
                <Link
                    href="/pmb/status"
                    className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#444] transition hover:text-primary"
                >
                    <ArrowLeft className="size-4" />
                    Kembali
                </Link>
                <div className="flex flex-wrap gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                            void downloadQrCode(
                                proof_url,
                                `qr-${application.registration_number}.png`,
                            )
                        }
                    >
                        <Download className="size-4" />
                        Unduh QR (PNG)
                    </Button>
                    <Button type="button" onClick={() => window.print()}>
                        <Printer className="size-4" />
                        Cetak / Simpan PDF
                    </Button>
                </div>
            </div>

            <article className="proof-card mx-auto w-full max-w-[760px] bg-white shadow-xl">
                <header className="proof-band bg-[#15161a] px-8 py-6 text-white sm:px-10">
                    <div className="flex flex-wrap items-center gap-4">
                        <img
                            src={logoUrl}
                            alt={schoolName}
                            className="h-14 w-14 shrink-0 object-contain"
                        />
                        <div className="min-w-0 flex-1">
                            <h1 className="font-serif text-[21px] leading-tight font-semibold">
                                {schoolName}
                            </h1>
                            <p className="mt-0.5 text-[11px] tracking-[0.14em] text-white/70 uppercase">
                                Bukti Pendaftaran Online
                            </p>
                        </div>
                        <span className="proof-badge inline-flex items-center gap-1.5 bg-primary px-3 py-1.5 text-[11px] font-bold tracking-[0.08em] text-primary-foreground uppercase">
                            <ShieldCheck className="size-3.5" />
                            Terverifikasi
                        </span>
                    </div>
                </header>

                <div className="grid gap-8 px-8 py-8 sm:grid-cols-[1fr_auto] sm:px-10">
                    <div className="min-w-0">
                        <p className="text-[11px] font-bold tracking-[0.14em] text-[#8a8a8a] uppercase">
                            Nomor Pendaftaran
                        </p>
                        <p className="mt-1 font-mono text-[26px] font-semibold tracking-[0.02em] text-primary">
                            {application.registration_number}
                        </p>

                        <dl className="mt-5">
                            <Row
                                label="Nama Calon Murid"
                                value={application.name}
                            />
                            <Row
                                label="Jenis Kelamin"
                                value={
                                    application.gender === 'L'
                                        ? 'Laki-laki'
                                        : 'Perempuan'
                                }
                            />
                            <Row
                                label="Jurusan Pilihan"
                                value={
                                    application.major
                                        ? `${application.major.name} (${application.major.code})`
                                        : 'Belum ditentukan'
                                }
                            />
                            <Row
                                label="Waktu Pendaftaran"
                                value={formatDateTime(application.submitted_at)}
                            />
                            <Row
                                label="Status"
                                value={statusLabel[application.status]}
                            />
                        </dl>
                    </div>

                    <div className="mx-auto flex w-[220px] shrink-0 flex-col items-center gap-3 text-center">
                        <div className="border border-[#e5e5e5] p-3">
                            <QrCode value={proof_url} size={178} />
                        </div>
                        <p className="text-[11.5px] leading-relaxed text-[#6a6a6a]">
                            Pindai kode ini untuk memverifikasi keaslian
                            pendaftaran. Panitia dapat memindai langsung dari
                            layar atau cetakan.
                        </p>
                    </div>
                </div>

                <footer className="proof-band border-t-4 border-primary bg-[#f7f7f8] px-8 py-5 sm:px-10">
                    <p className="text-[12px] leading-relaxed text-[#5a5a5a]">
                        Dokumen ini merupakan bukti sah bahwa calon murid
                        tersebut telah melakukan pendaftaran secara online pada{' '}
                        <span className="font-semibold text-[#171717]">
                            {schoolName}
                        </span>
                        . Simpan berkas ini sampai proses seleksi selesai.
                    </p>
                </footer>
            </article>
        </div>
    );
}
