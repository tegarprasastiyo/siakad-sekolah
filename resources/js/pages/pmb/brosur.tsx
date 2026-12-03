import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    ClipboardList,
    FileUp,
    BadgeCheck,
    CalendarCheck,
    Printer,
    Mail,
    Phone,
    Globe,
    MapPin,
} from 'lucide-react';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import type { Major } from '@/types';

type Props = {
    majors: Major[];
    activeYear: { id: number; name: string } | null;
    pmbInfo: {
        openDate: string | null;
        closeDate: string | null;
        quota: number | null;
        fee: number | null;
        requirements: string[];
        contactName: string | null;
        contactPhone: string | null;
        contactEmail: string | null;
    };
};

const steps = [
    {
        icon: ClipboardList,
        title: 'Isi Formulir Online',
        body: 'Lengkapi data calon murid, pilihan jurusan, dan data orang tua/wali.',
    },
    {
        icon: FileUp,
        title: 'Unggah Dokumen',
        body: 'Pas foto, kartu keluarga, akta kelahiran, dan rapor terakhir (JPG/PNG/PDF).',
    },
    {
        icon: BadgeCheck,
        title: 'Catat Nomor Pendaftaran',
        body: 'Nomor pendaftaran dipakai untuk memantau status verifikasi.',
    },
    {
        icon: CalendarCheck,
        title: 'Verifikasi Panitia',
        body: 'Panitia memeriksa berkas lalu menetapkan status diterima atau tidak.',
    },
];

const requirements = [
    'Pas foto terbaru (latar merah/biru)',
    'Kartu Keluarga (KK)',
    'Akta Kelahiran',
    'Rapor semester terakhir',
    'NISN (jika ada)',
];

const printStyle = `
@media print {
    @page { size: A4; margin: 12mm; }
    html, body { background: #fff !important; }
    .no-print { display: none !important; }
    .brochure { box-shadow: none !important; margin: 0 !important; width: 100% !important; max-width: none !important; }
    .brochure-band, .brochure-badge, .brochure-num {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
    }
    .avoid-break { break-inside: avoid; }
}
`;

export default function PmbBrochure({ majors, activeYear, pmbInfo }: Props) {
    const { school } = usePage().props;

    const logoUrl = school?.logo_url ?? '/images/logo-smk.png';
    const schoolName = school?.school_name ?? 'SMKS As Syifa Kisaran';
    const yearLabel = activeYear?.name ?? String(new Date().getFullYear());
    const requiredDocuments = pmbInfo.requirements.length
        ? pmbInfo.requirements
        : requirements;
    const dateLabel = (value: string) =>
        new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        });

    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }

        if (!window.location.search.includes('print=1')) {
            return;
        }

        const timer = window.setTimeout(() => window.print(), 500);

        return () => window.clearTimeout(timer);
    }, []);

    const contacts = [
        (pmbInfo.contactPhone || school?.phone) && {
            icon: Phone,
            label: pmbInfo.contactPhone || school?.phone,
        },
        (pmbInfo.contactEmail || school?.email) && {
            icon: Mail,
            label: pmbInfo.contactEmail || school?.email,
        },
        school?.website && { icon: Globe, label: school.website },
        (school?.address ?? school?.city) && {
            icon: MapPin,
            label: [school?.address, school?.city].filter(Boolean).join(', '),
        },
    ].filter(Boolean) as { icon: typeof Phone; label: string }[];

    return (
        <div className="min-h-screen bg-[#f3f4f6] py-0 text-[#171717] sm:py-10 print:bg-white print:py-0">
            <Head title={`Brosur PMB ${yearLabel}`} />
            <style media="print">{printStyle}</style>

            <div className="no-print mx-auto mb-5 flex w-full max-w-[820px] items-center justify-between px-4 sm:px-0">
                <Link
                    href="/pmb"
                    className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#444] transition hover:text-primary"
                >
                    <ArrowLeft className="size-4" />
                    Kembali ke PMB
                </Link>
                <Button type="button" onClick={() => window.print()}>
                    <Printer className="size-4" />
                    Cetak / Simpan PDF
                </Button>
            </div>

            <article className="brochure mx-auto w-full max-w-[820px] bg-white shadow-xl">
                <header className="brochure-band bg-[#15161a] px-8 py-7 text-white sm:px-12">
                    <div className="flex flex-wrap items-center gap-5">
                        <img
                            src={logoUrl}
                            alt={schoolName}
                            className="h-16 w-16 shrink-0 object-contain"
                        />
                        <div className="min-w-0 flex-1">
                            <h1 className="font-serif text-[24px] leading-tight font-semibold">
                                {schoolName}
                            </h1>
                            <p className="mt-1 text-[12px] tracking-[0.06em] text-white/70">
                                {[
                                    school?.npsn && `NPSN ${school.npsn}`,
                                    school?.city,
                                ]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </p>
                        </div>
                        <span className="brochure-badge bg-primary px-4 py-2 text-[11px] font-bold tracking-[0.14em] text-primary-foreground uppercase">
                            PMB {yearLabel}
                        </span>
                    </div>
                </header>

                <div className="px-8 py-10 sm:px-12">
                    <p className="text-[11px] font-bold tracking-[0.16em] text-primary uppercase">
                        Penerimaan Murid Baru
                    </p>
                    <h2 className="mt-3 max-w-[620px] font-serif text-[30px] leading-[1.15] font-medium tracking-[-0.03em] italic sm:text-[36px]">
                        Daftar jadi murid baru tanpa antre, cukup dari HP.
                    </h2>
                    <span
                        className="mt-6 mb-5 block h-[5px] w-[78px] bg-primary"
                        aria-hidden="true"
                    />
                    <p className="max-w-[640px] text-[15px] leading-[1.75] text-[#4b4b4b]">
                        Isi formulir digital, unggah berkas, lalu pantau status
                        verifikasi kapan saja. Pendaftaran dapat dilakukan
                        secara online melalui laman resmi sekolah.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-[#4b4b4b]">
                        {pmbInfo.openDate && (
                            <span>Mulai {dateLabel(pmbInfo.openDate)}</span>
                        )}
                        {pmbInfo.closeDate && (
                            <span>
                                Penutupan {dateLabel(pmbInfo.closeDate)}
                            </span>
                        )}
                        {pmbInfo.quota !== null && (
                            <span>Kuota {pmbInfo.quota} murid</span>
                        )}
                        {pmbInfo.fee !== null && (
                            <span>
                                {pmbInfo.fee === 0
                                    ? 'Pendaftaran gratis'
                                    : `Biaya Rp${new Intl.NumberFormat('id-ID').format(pmbInfo.fee)}`}
                            </span>
                        )}
                    </div>

                    <section className="avoid-break mt-10">
                        <h3 className="text-[13px] font-bold tracking-[0.14em] uppercase">
                            Program Keahlian
                        </h3>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            {majors.map((major) => (
                                <div
                                    key={major.id}
                                    className="avoid-break border border-l-[3px] border-[#e5e5e5] border-l-primary px-4 py-3"
                                >
                                    <div className="flex items-center gap-2">
                                        <span className="brochure-num bg-primary/10 px-2 py-0.5 text-[11px] font-bold tracking-[0.06em] text-primary">
                                            {major.code}
                                        </span>
                                        <span className="text-[14px] font-semibold">
                                            {major.name}
                                        </span>
                                    </div>
                                    {major.description && (
                                        <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#5a5a5a]">
                                            {major.description}
                                        </p>
                                    )}
                                </div>
                            ))}
                            {majors.length === 0 && (
                                <p className="text-[13px] text-[#777]">
                                    Informasi program keahlian dapat diperoleh
                                    dari panitia PMB.
                                </p>
                            )}
                        </div>
                    </section>

                    <section className="avoid-break mt-10">
                        <h3 className="text-[13px] font-bold tracking-[0.14em] uppercase">
                            Alur Pendaftaran
                        </h3>
                        <ol className="mt-4 grid gap-4 sm:grid-cols-2">
                            {steps.map((step, index) => (
                                <li
                                    key={step.title}
                                    className="avoid-break flex gap-3"
                                >
                                    <span className="brochure-num flex size-8 shrink-0 items-center justify-center bg-[#15161a] text-[13px] font-bold text-primary">
                                        {index + 1}
                                    </span>
                                    <div>
                                        <p className="text-[14px] font-semibold">
                                            {step.title}
                                        </p>
                                        <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#5a5a5a]">
                                            {step.body}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </section>

                    <div className="avoid-break mt-10 grid gap-8 sm:grid-cols-2">
                        <section>
                            <h3 className="text-[13px] font-bold tracking-[0.14em] uppercase">
                                Berkas yang Disiapkan
                            </h3>
                            <ul className="mt-4 space-y-2">
                                {requiredDocuments.map((item) => (
                                    <li
                                        key={item}
                                        className="flex items-start gap-2 text-[13px] text-[#4b4b4b]"
                                    >
                                        <span className="mt-[7px] size-1.5 shrink-0 bg-primary" />
                                        {item}
                                    </li>
                                ))}
                            </ul>
                            <p className="mt-3 text-[12px] text-[#777]">
                                Format JPG, PNG, atau PDF, maksimal 5 MB per
                                berkas.
                            </p>
                        </section>

                        <section>
                            <h3 className="text-[13px] font-bold tracking-[0.14em] uppercase">
                                Kontak Panitia
                            </h3>
                            {pmbInfo.contactName && (
                                <p className="mt-3 text-[13px] font-semibold">
                                    {pmbInfo.contactName}
                                </p>
                            )}
                            <ul className="mt-4 space-y-3">
                                {contacts.map((contact) => (
                                    <li
                                        key={contact.label}
                                        className="flex items-start gap-2.5 text-[13px] text-[#4b4b4b]"
                                    >
                                        <contact.icon className="mt-0.5 size-4 shrink-0 text-primary" />
                                        {contact.label}
                                    </li>
                                ))}
                                {contacts.length === 0 && (
                                    <li className="text-[13px] text-[#777]">
                                        Hubungi sekretariat sekolah untuk
                                        informasi lebih lanjut.
                                    </li>
                                )}
                            </ul>
                        </section>
                    </div>
                </div>

                <footer className="brochure-band border-t-4 border-primary bg-[#f7f7f8] px-8 py-5 sm:px-12">
                    <div className="flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#5a5a5a]">
                        <span>
                            Daftar online:{' '}
                            <span className="font-semibold text-[#171717]">
                                {typeof window !== 'undefined'
                                    ? window.location.origin
                                    : ''}
                                /pmb
                            </span>
                        </span>
                        <span className="font-semibold text-[#171717]">
                            Pendaftaran online tidak dipungut biaya.
                        </span>
                    </div>
                </footer>
            </article>
        </div>
    );
}
