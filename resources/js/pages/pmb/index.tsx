import { Link, useForm, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    BadgeCheck,
    CalendarCheck,
    Check,
    ChevronLeft,
    ChevronRight,
    ClipboardList,
    Download,
    FileUp,
    GraduationCap,
    HelpCircle,
    Send,
    UserRound,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import PublicShell from '@/components/pmb/public-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useScrollReveal, useStaggerReveal } from '@/hooks/use-scroll-reveal';
import { getMajorCardPhoto } from '@/lib/pmb-major-photo';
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
        isOpen: boolean;
    };
};

type FormValues = {
    name: string;
    gender: 'L' | 'P' | '';
    nisn: string;
    birth_place: string;
    birth_date: string;
    phone: string;
    address: string;
    previous_school: string;
    major_id: string;
    guardian_name: string;
    guardian_phone: string;
    guardian_relation: string;
    photo: File | null;
    kk: File | null;
    akta: File | null;
    rapor: File | null;
    website: string;
};

const inputClass =
    'flex h-11 w-full rounded-md border border-[#d9d9d9] bg-white px-3 text-[16px] text-[#171717] shadow-xs transition outline-none focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20';

const steps = [
    {
        icon: ClipboardList,
        title: 'Isi Formulir Online',
        body: 'Lengkapi data calon murid, pilihan jurusan, dan data orang tua/wali langsung dari sini.',
    },
    {
        icon: FileUp,
        title: 'Unggah Dokumen',
        body: 'Unggah pas foto, kartu keluarga, akta kelahiran, dan rapor terakhir (JPG/PNG/PDF).',
    },
    {
        icon: BadgeCheck,
        title: 'Catat Nomor Pendaftaran',
        body: 'Setelah terkirim, kamu menerima nomor pendaftaran. Simpan untuk memantau status.',
    },
    {
        icon: CalendarCheck,
        title: 'Verifikasi Panitia',
        body: 'Panitia memeriksa berkas lalu menetapkan status diterima atau tidak. Cek berkala dari menu Cek Status.',
    },
];

const uploadRequirements = [
    { file: 'Pas foto terbaru', note: 'Wajib · JPG/PNG · maksimal 2 MB' },
    { file: 'Kartu Keluarga', note: 'Wajib · JPG/PNG/PDF · maksimal 5 MB' },
    { file: 'Akta kelahiran', note: 'Wajib · JPG/PNG/PDF · maksimal 5 MB' },
    { file: 'Rapor terakhir', note: 'Wajib · JPG/PNG/PDF · maksimal 5 MB' },
];

const formSteps = [
    {
        title: 'Data calon murid',
        description:
            'Isi data sesuai dokumen resmi. NISN dan sekolah asal boleh dikosongkan jika belum tersedia.',
    },
    {
        title: 'Pilih jurusan',
        description:
            'Pilih satu kompetensi keahlian yang paling sesuai dengan minat calon murid.',
    },
    {
        title: 'Data orang tua atau wali',
        description:
            'Masukkan nomor HP aktif agar panitia dapat menghubungi keluarga.',
    },
    {
        title: 'Berkas dan konfirmasi',
        description:
            'Unggah empat berkas wajib, periksa ringkasan, lalu kirim pendaftaran.',
    },
];

const errorStep: Record<string, number> = {
    name: 0,
    gender: 0,
    nisn: 0,
    birth_place: 0,
    birth_date: 0,
    phone: 0,
    address: 0,
    previous_school: 0,
    major_id: 1,
    guardian_name: 2,
    guardian_phone: 2,
    guardian_relation: 2,
    photo: 3,
    kk: 3,
    akta: 3,
    rapor: 3,
};

const faqs = [
    {
        q: 'Apakah pendaftaran online ini gratis?',
        a: 'Biaya pendaftaran mengikuti informasi resmi dari panitia. Hubungi panitia melalui kontak yang tercantum di halaman ini.',
    },
    {
        q: 'Dokumen apa yang harus disiapkan?',
        a: 'Siapkan file Kartu Keluarga, Akta Kelahiran, rapor semester terakhir, dan pas foto terbaru. Semua file dapat berupa JPG, PNG, atau PDF dengan ukuran maksimal 5 MB.',
    },
    {
        q: 'Bagaimana cara mengetahui hasil seleksi?',
        a: 'Gunakan menu "Cek Status" dengan nomor pendaftaran dan nomor HP yang kamu isikan. Status akan berubah menjadi Diterima atau Tidak Diterima setelah panitia memverifikasi berkas.',
    },
    {
        q: 'Bagaimana jika berkas saya kurang lengkap?',
        a: 'Panitia dapat menambah catatan pada status pendaftaranmu. Silakan hubungi kontak panitia di bawah untuk melengkapi berkas.',
    },
];

function FieldError({ message }: { message?: string }) {
    if (!message) {
        return null;
    }

    return <p className="text-[13px] text-red-600">{message}</p>;
}

function Field({
    label,
    required,
    htmlFor,
    error,
    children,
}: {
    label: string;
    required?: boolean;
    htmlFor?: string;
    error?: string;
    children: ReactNode;
}) {
    return (
        <div className="grid gap-1.5">
            <Label htmlFor={htmlFor} className="text-[13px] font-semibold">
                {label}
                {required && <span className="text-red-500"> *</span>}
            </Label>
            {children}
            <FieldError message={error} />
        </div>
    );
}

function CountUp({ value }: { value: number }) {
    const ref = useRef<HTMLSpanElement>(null);
    const format = (amount: number) =>
        new Intl.NumberFormat('id-ID').format(amount);

    useEffect(() => {
        const element = ref.current;

        if (
            !element ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
            return;
        }

        const render = (amount: number) => {
            element.textContent = new Intl.NumberFormat('id-ID').format(amount);
        };

        let frame = 0;
        render(0);

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry?.isIntersecting) {
                    return;
                }

                observer.disconnect();
                const startedAt = performance.now();
                const duration = 1500;

                const step = (now: number) => {
                    const progress = Math.min(1, (now - startedAt) / duration);
                    render(Math.round(value * (1 - Math.pow(1 - progress, 4))));

                    if (progress < 1) {
                        frame = requestAnimationFrame(step);
                    }
                };

                frame = requestAnimationFrame(step);
            },
            { threshold: 0.6 },
        );

        observer.observe(element);

        return () => {
            observer.disconnect();
            cancelAnimationFrame(frame);
            render(value);
        };
    }, [value]);

    return <span ref={ref}>{format(value)}</span>;
}

function Reveal({
    children,
    className = '',
}: {
    children: ReactNode;
    className?: string;
}) {
    const ref = useScrollReveal<HTMLDivElement>(0.2);

    return (
        <div ref={ref} className={className}>
            {children}
        </div>
    );
}

const heroTitle = 'Daftar sekolah, cukup dari rumah.';

function PmbHero({
    majors,
    yearLabel,
    isOpen,
    closeDateLabel,
    onEnroll,
}: {
    majors: Major[];
    yearLabel: string;
    isOpen: boolean;
    closeDateLabel: string | null;
    onEnroll: () => void;
}) {
    const { school } = usePage().props;
    const schoolName = school?.school_name ?? 'SMKS As Syifa Kisaran';
    const image =
        school?.landing_media_urls?.hero_slide_1 ??
        school?.hero_url ??
        majors.map(getMajorCardPhoto).find(Boolean) ??
        null;
    const words = heroTitle.split(/\s+/);

    return (
        <section className="relative h-[min(640px,62vw)] min-h-[680px] sm:min-h-[600px] overflow-hidden bg-[#2b2b2b] text-white">
            {image ? (
                <img
                    src={image}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover object-[center_38%]"
                    style={{ animation: 'pmbZoom 9s ease-out forwards' }}
                />
            ) : (
                <div
                    className="absolute inset-0"
                    style={{
                        background:
                            'linear-gradient(150deg, #15161a 0%, #1d1e24 55%, #2a1410 100%)',
                    }}
                />
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-black/5" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/45 to-transparent" />

            <div className="absolute top-1/2 right-6 left-6 z-10 max-w-[760px] -translate-y-1/2 md:right-auto md:left-[max(32px,calc((100vw-1280px)/2))]">
                <nav
                    aria-label="Breadcrumb"
                    className="pmb-in-1 mb-6 flex items-center gap-2 text-[13px] text-white/75"
                >
                    <Link
                        href="/"
                        className="underline-offset-4 transition hover:text-white hover:underline"
                    >
                        Beranda
                    </Link>
                    <ChevronRight className="size-3.5 opacity-60" />
                    <span aria-current="page" className="text-white">
                        Penerimaan Murid Baru
                    </span>
                </nav>
                <p className="pmb-in-1 mb-[22px] text-[11px] font-bold tracking-[0.13em] uppercase">
                    Tahun ajaran {yearLabel}
                </p>
                <h1 className="font-serif text-[38px] leading-[1.15] font-medium tracking-[-0.045em] text-balance italic sm:text-[clamp(42px,5vw,72px)]">
                    {words.map((word, index) => (
                        <span key={`${index}-${word}`}>
                            <span
                                className="pmb-word"
                                style={{
                                    animationDelay: `${150 + index * 65}ms`,
                                }}
                            >
                                {word}
                            </span>
                            {index < words.length - 1 && ' '}
                        </span>
                    ))}
                </h1>
                <span
                    aria-hidden="true"
                    className="pmb-in-2 mt-[30px] mb-[22px] block h-[5px] w-[78px] bg-primary"
                />
                <p className="pmb-in-3 mb-7 max-w-xl text-[16px] leading-[1.6] text-white/85 md:text-[19px]">
                    Isi formulir, unggah berkas, dan pantau hasil seleksi dari
                    HP. Tidak perlu datang ke sekolah.
                </p>
                <div className="pmb-in-4 flex flex-wrap items-center gap-x-8 gap-y-5">
                    <button
                        type="button"
                        onClick={onEnroll}
                        className="group inline-flex items-center gap-3 bg-primary px-6 py-3.5 text-[15px] font-semibold text-primary-foreground shadow-[0_12px_30px_-10px_var(--primary)] transition-all hover:gap-5 hover:brightness-110"
                    >
                        {isOpen ? 'Daftar Sekarang' : 'Lihat formulir'}
                        <ArrowRight className="size-[18px]" />
                    </button>
                    <a
                        href="/pmb/brosur?print=1"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex items-center gap-3 border border-white/45 px-6 py-3.5 text-[15px] font-semibold backdrop-blur-sm transition-all hover:gap-5 hover:border-white hover:bg-white/10"
                    >
                        <Download className="size-[18px] transition-transform group-hover:translate-y-0.5" />
                        Unduh Brosur
                    </a>
                    <a
                        href="#jurusan"
                        className="group inline-flex items-center gap-4 border-b border-white pb-3 text-[15px] font-semibold transition-all hover:gap-6"
                    >
                        Lihat jurusan
                        <ArrowRight className="size-[18px]" />
                    </a>
                </div>
            </div>

            <div className="absolute right-6 bottom-4 left-6 flex justify-between gap-4 text-[11px] tracking-[0.08em] uppercase opacity-85 md:right-[max(32px,calc((100vw-1280px)/2))] md:left-[max(32px,calc((100vw-1280px)/2))]">
                <span className="truncate">{schoolName}</span>
                <span className="flex shrink-0 items-center gap-2">
                    <span
                        aria-hidden="true"
                        className={`size-2 rounded-full ${
                            isOpen ? 'bg-emerald-400' : 'bg-red-400'
                        }`}
                    />
                    {isOpen
                        ? closeDateLabel
                            ? `Dibuka hingga ${closeDateLabel}`
                            : 'Pendaftaran dibuka'
                        : 'Pendaftaran ditutup'}
                </span>
            </div>
        </section>
    );
}

export default function PmbLanding({ majors, activeYear, pmbInfo }: Props) {
    const stepsRef = useStaggerReveal<HTMLDivElement>(4, 90, 0.1);
    const majorsRef = useStaggerReveal<HTMLDivElement>(undefined, 80, 0.1, [
        majors.length,
    ]);
    const [currentStep, setCurrentStep] = useState(0);
    const formElement = useRef<HTMLFormElement>(null);

    const form = useForm<FormValues>({
        name: '',
        gender: '',
        nisn: '',
        birth_place: '',
        birth_date: '',
        phone: '',
        address: '',
        previous_school: '',
        major_id: '',
        guardian_name: '',
        guardian_phone: '',
        guardian_relation: 'ortu',
        photo: null,
        kk: null,
        akta: null,
        rapor: null,
        website: '',
    });

    const yearLabel = activeYear?.name ?? String(new Date().getFullYear());
    const additionalRequirements = pmbInfo.requirements.filter(
        (item) => !/(pas foto|kartu keluarga|\bkk\b|akta|rapor)/i.test(item),
    );
    const dateLabel = (value: string) =>
        new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        });
    const whatsappNumber = pmbInfo.contactPhone
        ?.replace(/\D/g, '')
        .replace(/^0/, '62');

    const chooseMajor = (id: number) => {
        form.setData('major_id', String(id));
        goToFormStep(1);
    };

    const goToFormStep = (step: number) => {
        setCurrentStep(step);
        document
            .getElementById('daftar')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const advanceStep = () => {
        const panel = formElement.current?.querySelector<HTMLElement>(
            `[data-pmb-step="${currentStep}"]`,
        );
        const invalidField = panel?.querySelector<
            HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >(':invalid');

        if (invalidField) {
            invalidField.reportValidity();
            return;
        }

        goToFormStep(Math.min(currentStep + 1, formSteps.length - 1));
    };

    const infoRef = useStaggerReveal<HTMLDListElement>(undefined, 90, 0.2);
    const infoStats: {
        label: string;
        count?: number;
        text?: string;
        dot?: boolean;
    }[] = [
        { label: 'Jurusan tersedia', count: majors.length },
        ...(pmbInfo.quota !== null
            ? [{ label: 'Kuota murid', count: pmbInfo.quota }]
            : []),
        {
            label: 'Status pendaftaran',
            text: pmbInfo.isOpen ? 'Dibuka' : 'Ditutup',
            dot: true,
        },
        ...(pmbInfo.fee !== null
            ? [
                  {
                      label: 'Biaya pendaftaran',
                      text:
                          pmbInfo.fee === 0
                              ? 'Gratis'
                              : `Rp${new Intl.NumberFormat('id-ID').format(pmbInfo.fee)}`,
                  },
              ]
            : []),
        { label: 'Jalur pendaftaran', text: 'Online' },
    ].slice(0, 4);

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (currentStep < formSteps.length - 1) {
            advanceStep();
            return;
        }

        form.post('/pmb', {
            forceFormData: true,
            preserveScroll: true,
            onError: (errors) => {
                const firstInvalidField = Object.keys(errors).find(
                    (field) => errorStep[field] !== undefined,
                );

                if (firstInvalidField) {
                    setCurrentStep(errorStep[firstInvalidField]);
                }

                document
                    .getElementById('daftar')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            },
        });
    };

    const onFile = (key: 'photo' | 'kk' | 'akta' | 'rapor') => {
        return (event: ChangeEvent<HTMLInputElement>) => {
            form.setData(key, event.target.files?.[0] ?? null);
        };
    };

    return (
        <PublicShell title="Pendaftaran Murid Baru" active="beranda">
            <PmbHero
                majors={majors}
                yearLabel={yearLabel}
                isOpen={pmbInfo.isOpen}
                closeDateLabel={
                    pmbInfo.closeDate ? dateLabel(pmbInfo.closeDate) : null
                }
                onEnroll={() => goToFormStep(0)}
            />

            <section
                id="pmb-info"
                className="scroll-mt-24 border-b border-[#e8e8e8] bg-white"
            >
                <div className="mx-auto w-full max-w-[1280px] px-6 py-12 md:py-16">
                    <dl
                        ref={infoRef}
                        className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4"
                    >
                        {infoStats.map((stat) => (
                            <div
                                key={stat.label}
                                className="border-l-2 border-[#171717]/10 pl-5 transition-colors duration-300 hover:border-primary"
                            >
                                <dt className="text-[11px] font-bold tracking-[0.14em] text-[#646464] uppercase">
                                    {stat.label}
                                </dt>
                                <dd className="mt-3 flex items-center gap-3 font-serif text-[34px] leading-none font-medium tracking-[-0.03em] md:text-[44px]">
                                    {stat.dot && (
                                        <span
                                            aria-hidden="true"
                                            className={`relative inline-flex size-2.5 rounded-full ${
                                                pmbInfo.isOpen
                                                    ? 'bg-emerald-500'
                                                    : 'bg-red-500'
                                            }`}
                                        >
                                            <span className="absolute inset-0 animate-ping rounded-full bg-inherit opacity-60 motion-reduce:hidden" />
                                        </span>
                                    )}
                                    {stat.count !== undefined ? (
                                        <CountUp value={stat.count} />
                                    ) : (
                                        stat.text
                                    )}
                                </dd>
                            </div>
                        ))}
                    </dl>

                    <div className="mt-10 flex flex-col gap-6 border-t border-[#e8e8e8] pt-7 lg:flex-row lg:items-center lg:justify-between">
                        <div className="space-y-2 text-[14px] text-[#171717]/70">
                            {(pmbInfo.openDate || pmbInfo.closeDate) && (
                                <p>
                                    Periode pendaftaran{' '}
                                    <span className="font-semibold text-[#171717]">
                                        {pmbInfo.openDate
                                            ? dateLabel(pmbInfo.openDate)
                                            : 'sekarang'}
                                        {pmbInfo.closeDate &&
                                            ` – ${dateLabel(pmbInfo.closeDate)}`}
                                    </span>
                                </p>
                            )}
                            {(pmbInfo.contactPhone || pmbInfo.contactEmail) && (
                                <p className="flex flex-wrap gap-x-5 gap-y-1">
                                    {pmbInfo.contactName && (
                                        <span>
                                            Kontak {pmbInfo.contactName}
                                        </span>
                                    )}
                                    {pmbInfo.contactPhone && (
                                        <a
                                            className="font-medium text-[#171717] underline decoration-[#171717]/25 underline-offset-4 transition hover:text-primary hover:decoration-primary"
                                            href={`https://wa.me/${whatsappNumber}`}
                                        >
                                            WhatsApp {pmbInfo.contactPhone}
                                        </a>
                                    )}
                                    {pmbInfo.contactEmail && (
                                        <a
                                            className="font-medium text-[#171717] underline decoration-[#171717]/25 underline-offset-4 transition hover:text-primary hover:decoration-primary"
                                            href={`mailto:${pmbInfo.contactEmail}`}
                                        >
                                            {pmbInfo.contactEmail}
                                        </a>
                                    )}
                                </p>
                            )}
                        </div>
                        <Link
                            href="/pmb/status"
                            className="group inline-flex items-center gap-3 self-start border-b border-[#171717] pb-2 text-[14px] font-semibold transition-all hover:gap-5 hover:border-primary hover:text-primary lg:self-auto"
                        >
                            Sudah mendaftar? Cek status
                            <ArrowRight className="size-4" />
                        </Link>
                    </div>
                </div>
            </section>

            <section
                id="alur"
                className="scroll-mt-24 bg-[#f6f6f5] py-16 md:py-20"
            >
                <div className="mx-auto w-full max-w-[1280px] px-6">
                    <Reveal>
                        <p className="text-[11px] font-bold tracking-[0.14em] text-[#303030] uppercase">
                            Alur Pendaftaran
                        </p>
                        <h2 className="mt-4 max-w-[760px] font-serif text-[30px] leading-[1.18] font-medium tracking-[-0.03em] text-balance md:text-[42px]">
                            Empat langkah, selesai tanpa datang ke sekolah
                        </h2>
                    </Reveal>

                    <div
                        ref={stepsRef}
                        className="mt-10 grid gap-6 md:mt-12 md:grid-cols-2 lg:grid-cols-4"
                    >
                        {steps.map((step, index) => (
                            <div
                                key={step.title}
                                className="relative flex h-full flex-col rounded-lg border border-[#e5e5e5] bg-white p-6 transition duration-200 hover:-translate-y-1 hover:shadow-md"
                            >
                                <span className="flex size-11 items-center justify-center rounded-md bg-primary/10 text-primary">
                                    <step.icon className="size-5" />
                                </span>
                                <p className="mt-5 text-[11px] font-bold tracking-[0.16em] text-[#9a9a9a] uppercase">
                                    Langkah {index + 1}
                                </p>
                                <h3 className="mt-2 text-[17px] font-semibold">
                                    {step.title}
                                </h3>
                                <p className="mt-3 text-[14px] leading-[1.8] text-[#555]">
                                    {step.body}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section
                id="jurusan"
                className="scroll-mt-24 bg-white py-16 md:py-20"
            >
                <div className="mx-auto w-full max-w-[1280px] px-6">
                    <Reveal>
                        <p className="text-[11px] font-bold tracking-[0.14em] text-[#303030] uppercase">
                            Jurusan
                        </p>
                        <h2 className="mt-4 max-w-[760px] font-serif text-[30px] leading-[1.18] font-medium tracking-[-0.03em] text-balance md:text-[42px]">
                            Pilih kompetensi keahlian yang kamu minati
                        </h2>
                        <p className="mt-4 max-w-[640px] text-[15px] leading-[1.8] text-[#555]">
                            Klik salah satu jurusan untuk mengisinya otomatis
                            pada formulir pendaftaran di bawah.
                        </p>
                    </Reveal>

                    <div
                        ref={majorsRef}
                        className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3"
                    >
                        {majors.map((major) => {
                            const photo = getMajorCardPhoto(major);

                            return (
                                <button
                                    key={major.id}
                                    type="button"
                                    onClick={() => chooseMajor(major.id)}
                                    className="group relative isolate flex h-full min-h-[285px] flex-col overflow-hidden rounded-xl border border-[#252525]/10 bg-[#23252a] p-0 text-left text-white shadow-[0_8px_24px_rgba(20,22,26,0.08)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_38px_rgba(20,22,26,0.2)] focus-visible:ring-4 focus-visible:ring-primary/50 focus-visible:outline-none"
                                >
                                    {photo && (
                                        <span
                                            aria-hidden="true"
                                            className="absolute inset-0 -z-10 bg-cover bg-center transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none"
                                            style={{
                                                backgroundImage: `url("${photo}")`,
                                            }}
                                        />
                                    )}
                                    <span
                                        aria-hidden="true"
                                        className="absolute inset-0 -z-10 bg-gradient-to-t from-[#14161a]/95 via-[#14161a]/45 to-[#14161a]/15"
                                    />
                                    <span className="flex min-h-[285px] flex-1 flex-col p-6">
                                        <span className="flex items-center justify-between gap-3">
                                            <span className="flex size-11 items-center justify-center rounded-md bg-white/90 text-primary shadow-sm">
                                                <GraduationCap className="size-5" />
                                            </span>
                                            <Badge
                                                variant="outline"
                                                className="border-white/80 bg-white/90 text-[#252525]"
                                            >
                                                {major.code}
                                            </Badge>
                                        </span>
                                        <span className="mt-auto pt-12">
                                            <span className="block text-[18px] leading-snug font-semibold text-balance">
                                                {major.name}
                                            </span>
                                            <span className="mt-2 block text-[14px] leading-[1.7] text-white/85">
                                                {major.description ??
                                                    'Program keahlian unggulan dengan praktik kerja industri.'}
                                            </span>
                                            <span className="mt-5 inline-flex items-center gap-2 text-[13px] font-semibold text-white transition-colors group-hover:text-[#ffd5cc]">
                                                Pilih jurusan ini
                                                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                                            </span>
                                        </span>
                                    </span>
                                </button>
                            );
                        })}
                        {majors.length === 0 && (
                            <p className="text-[15px] text-[#666]">
                                Data jurusan belum tersedia. Hubungi panitia PMB
                                untuk informasi program keahlian.
                            </p>
                        )}
                    </div>
                </div>
            </section>

            <section
                id="persyaratan"
                className="scroll-mt-24 bg-[#fbede3] py-16 md:py-20"
            >
                <div className="mx-auto grid w-full max-w-[1280px] gap-12 px-6 lg:grid-cols-2 lg:gap-16">
                    <Reveal>
                        <p className="text-[11px] font-bold tracking-[0.14em] text-[#303030] uppercase">
                            Persyaratan
                        </p>
                        <h2 className="mt-4 font-serif text-[30px] leading-[1.18] font-medium tracking-[-0.03em] text-balance md:text-[40px]">
                            Empat berkas wajib untuk pendaftaran
                        </h2>
                        <p className="mt-4 text-[15px] leading-[1.8] text-[#555]">
                            Siapkan file dari HP atau komputer. Setiap berkas
                            diunggah pada langkah terakhir formulir.
                        </p>
                    </Reveal>
                    <div className="space-y-6">
                        <ul className="divide-y divide-[#171717]/10 border-y border-[#171717]/10">
                            {uploadRequirements.map((item) => (
                                <li
                                    key={item.file}
                                    className="flex items-center gap-4 py-4"
                                >
                                    <BadgeCheck className="size-5 shrink-0 text-primary" />
                                    <div>
                                        <p className="text-[15px] font-semibold">
                                            {item.file}
                                        </p>
                                        <p className="text-[13px] text-[#666]">
                                            {item.note}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                        <div className="rounded-lg border border-[#171717]/10 bg-white/70 p-5">
                            <p className="text-[14px] font-semibold">
                                Data pendukung
                            </p>
                            <p className="mt-1 text-[13px] leading-6 text-[#555]">
                                NISN dan nama sekolah asal boleh dikosongkan
                                jika belum tersedia.
                            </p>
                            {additionalRequirements.length > 0 && (
                                <div className="mt-4 border-t border-[#171717]/10 pt-4">
                                    <p className="text-[13px] font-semibold">
                                        Catatan tambahan panitia
                                    </p>
                                    <ul className="mt-2 list-inside list-disc space-y-1 text-[13px] leading-6 text-[#555]">
                                        {additionalRequirements.map((item) => (
                                            <li key={item}>{item}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            <section
                id="daftar"
                className="scroll-mt-24 bg-white py-16 md:py-20"
            >
                <div className="mx-auto w-full max-w-[900px] px-6">
                    <Reveal className="text-center">
                        <p className="text-[11px] font-bold tracking-[0.14em] text-[#303030] uppercase">
                            Formulir Pendaftaran
                        </p>
                        <h2 className="mt-4 font-serif text-[30px] leading-[1.18] font-medium tracking-[-0.03em] text-balance md:text-[42px]">
                            Isi formulir dalam empat bagian
                        </h2>
                        <p className="mx-auto mt-4 max-w-[620px] text-[15px] leading-[1.8] text-[#555]">
                            Progres berjalan bertahap di halaman ini. Data baru
                            dikirim ke panitia setelah kamu menekan tombol
                            “Kirim pendaftaran”.
                        </p>
                    </Reveal>

                    <form
                        ref={formElement}
                        onSubmit={submit}
                        className="mt-10 rounded-xl border border-[#e5e5e5] bg-white p-6 shadow-[0_18px_45px_rgba(0,0,0,0.05)] md:p-10"
                    >
                        {!pmbInfo.isOpen && (
                            <div
                                className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
                                role="status"
                            >
                                Pendaftaran sedang ditutup atau kuota telah
                                terpenuhi. Silakan hubungi panitia untuk
                                informasi jadwal berikutnya.
                            </div>
                        )}
                        <fieldset
                            disabled={!pmbInfo.isOpen}
                            className="space-y-8 disabled:opacity-60"
                        >
                            <div
                                className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
                                aria-hidden="true"
                            >
                                <label htmlFor="website">
                                    Jangan diisi kolom ini
                                </label>
                                <input
                                    id="website"
                                    name="website"
                                    type="text"
                                    tabIndex={-1}
                                    autoComplete="off"
                                    value={form.data.website}
                                    onChange={(event) =>
                                        form.setData(
                                            'website',
                                            event.target.value,
                                        )
                                    }
                                />
                            </div>
                            <div className="rounded-xl bg-[#f7f7f5] p-5 md:p-6">
                                <div className="flex flex-wrap items-end justify-between gap-3">
                                    <div>
                                        <p className="text-[11px] font-bold tracking-[0.14em] text-[#777] uppercase">
                                            Bagian {currentStep + 1} dari{' '}
                                            {formSteps.length}
                                        </p>
                                        <h3 className="mt-1 text-[20px] font-semibold tracking-[-0.02em]">
                                            {formSteps[currentStep].title}
                                        </h3>
                                    </div>
                                    <span className="text-[13px] font-semibold text-[#666]">
                                        {Math.round(
                                            ((currentStep + 1) /
                                                formSteps.length) *
                                                100,
                                        )}
                                        % progres
                                    </span>
                                </div>
                                <p className="mt-2 max-w-[620px] text-[14px] leading-6 text-[#555]">
                                    {formSteps[currentStep].description}
                                </p>
                                <div
                                    className="mt-5 h-1.5 overflow-hidden rounded-full bg-[#dededb]"
                                    role="progressbar"
                                    aria-label="Progres formulir pendaftaran"
                                    aria-valuemin={1}
                                    aria-valuemax={formSteps.length}
                                    aria-valuenow={currentStep + 1}
                                >
                                    <span
                                        className="block h-full rounded-full bg-primary transition-[width] duration-300"
                                        style={{
                                            width: `${((currentStep + 1) / formSteps.length) * 100}%`,
                                        }}
                                    />
                                </div>
                                <ol className="mt-4 grid grid-cols-4 gap-2">
                                    {formSteps.map((step, index) => (
                                        <li key={step.title}>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    goToFormStep(index)
                                                }
                                                disabled={
                                                    index >= currentStep ||
                                                    form.processing
                                                }
                                                aria-current={
                                                    index === currentStep
                                                        ? 'step'
                                                        : undefined
                                                }
                                                className="flex w-full items-center gap-2 text-left text-[11px] leading-4 text-[#666] enabled:hover:text-[#171717] disabled:cursor-default sm:text-[12px]"
                                            >
                                                <span
                                                    className={`grid size-7 shrink-0 place-items-center rounded-full border text-[11px] font-bold ${
                                                        index < currentStep
                                                            ? 'border-primary bg-primary text-primary-foreground'
                                                            : index ===
                                                                currentStep
                                                              ? 'border-[#171717] bg-[#171717] text-white'
                                                              : 'border-[#c8c8c5] bg-white text-[#777]'
                                                    }`}
                                                >
                                                    {index < currentStep ? (
                                                        <Check className="size-3.5" />
                                                    ) : (
                                                        index + 1
                                                    )}
                                                </span>
                                                <span className="hidden sm:inline">
                                                    {step.title}
                                                </span>
                                            </button>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                            <div data-pmb-step="0" hidden={currentStep !== 0}>
                                <fieldset
                                    disabled={currentStep !== 0}
                                    className="space-y-5"
                                >
                                    <legend className="flex items-center gap-2 text-[17px] font-semibold">
                                        <UserRound className="size-5 text-primary" />
                                        Data Calon Murid
                                    </legend>

                                    <Field
                                        label="Nama Lengkap"
                                        required
                                        htmlFor="name"
                                        error={form.errors.name}
                                    >
                                        <input
                                            id="name"
                                            required
                                            className={inputClass}
                                            value={form.data.name}
                                            onChange={(e) =>
                                                form.setData(
                                                    'name',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Sesuai akta kelahiran"
                                        />
                                    </Field>

                                    <div className="grid gap-5 md:grid-cols-2">
                                        <Field
                                            label="Jenis Kelamin"
                                            required
                                            htmlFor="gender"
                                            error={form.errors.gender}
                                        >
                                            <select
                                                id="gender"
                                                required
                                                className={inputClass}
                                                value={form.data.gender}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'gender',
                                                        e.target
                                                            .value as FormValues['gender'],
                                                    )
                                                }
                                            >
                                                <option value="">
                                                    — Pilih —
                                                </option>
                                                <option value="L">
                                                    Laki-laki
                                                </option>
                                                <option value="P">
                                                    Perempuan
                                                </option>
                                            </select>
                                        </Field>

                                        <Field
                                            label="NISN"
                                            htmlFor="nisn"
                                            error={form.errors.nisn}
                                        >
                                            <input
                                                id="nisn"
                                                className={inputClass}
                                                value={form.data.nisn}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'nisn',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Nomor Induk Siswa Nasional"
                                            />
                                        </Field>

                                        <Field
                                            label="Tempat Lahir"
                                            required
                                            htmlFor="birth_place"
                                            error={form.errors.birth_place}
                                        >
                                            <input
                                                id="birth_place"
                                                required
                                                className={inputClass}
                                                value={form.data.birth_place}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'birth_place',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Contoh: Kisaran"
                                            />
                                        </Field>

                                        <Field
                                            label="Tanggal Lahir"
                                            required
                                            htmlFor="birth_date"
                                            error={form.errors.birth_date}
                                        >
                                            <input
                                                id="birth_date"
                                                type="date"
                                                required
                                                className={inputClass}
                                                value={form.data.birth_date}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'birth_date',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </Field>

                                        <Field
                                            label="No. HP / WhatsApp"
                                            required
                                            htmlFor="phone"
                                            error={form.errors.phone}
                                        >
                                            <input
                                                id="phone"
                                                required
                                                className={inputClass}
                                                value={form.data.phone}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'phone',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="08xxxxxxxxxx"
                                            />
                                        </Field>

                                        <Field
                                            label="Sekolah Asal"
                                            htmlFor="previous_school"
                                            error={form.errors.previous_school}
                                        >
                                            <input
                                                id="previous_school"
                                                className={inputClass}
                                                value={
                                                    form.data.previous_school
                                                }
                                                onChange={(e) =>
                                                    form.setData(
                                                        'previous_school',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Contoh: SMP Negeri 1 Kisaran"
                                            />
                                        </Field>
                                    </div>

                                    <Field
                                        label="Alamat Lengkap"
                                        required
                                        htmlFor="address"
                                        error={form.errors.address}
                                    >
                                        <textarea
                                            id="address"
                                            rows={3}
                                            required
                                            className="flex w-full rounded-md border border-[#d9d9d9] bg-white px-3 py-2 text-[15px] text-[#171717] shadow-xs transition outline-none focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20"
                                            value={form.data.address}
                                            onChange={(e) =>
                                                form.setData(
                                                    'address',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Alamat domisili saat ini"
                                        />
                                    </Field>
                                </fieldset>
                            </div>

                            <div data-pmb-step="1" hidden={currentStep !== 1}>
                                <fieldset
                                    disabled={currentStep !== 1}
                                    className="space-y-5 border-t border-[#eee] pt-8"
                                >
                                    <legend className="flex items-center gap-2 text-[17px] font-semibold">
                                        <GraduationCap className="size-5 text-primary" />
                                        Pilihan Jurusan
                                    </legend>

                                    <Field
                                        label="Kompetensi Keahlian"
                                        required
                                        htmlFor="major_id"
                                        error={form.errors.major_id}
                                    >
                                        <select
                                            id="major_id"
                                            required
                                            className={inputClass}
                                            value={form.data.major_id}
                                            onChange={(e) =>
                                                form.setData(
                                                    'major_id',
                                                    e.target.value,
                                                )
                                            }
                                        >
                                            <option value="">
                                                — Pilih jurusan —
                                            </option>
                                            {majors.map((major) => (
                                                <option
                                                    key={major.id}
                                                    value={major.id}
                                                >
                                                    {major.name} ({major.code})
                                                </option>
                                            ))}
                                        </select>
                                    </Field>
                                </fieldset>
                            </div>

                            <div data-pmb-step="2" hidden={currentStep !== 2}>
                                <fieldset
                                    disabled={currentStep !== 2}
                                    className="space-y-5 border-t border-[#eee] pt-8"
                                >
                                    <legend className="flex items-center gap-2 text-[17px] font-semibold">
                                        <UserRound className="size-5 text-primary" />
                                        Data Orang Tua / Wali
                                    </legend>

                                    <div className="grid gap-5 md:grid-cols-2">
                                        <Field
                                            label="Nama Orang Tua / Wali"
                                            required
                                            htmlFor="guardian_name"
                                            error={form.errors.guardian_name}
                                        >
                                            <input
                                                id="guardian_name"
                                                required
                                                className={inputClass}
                                                value={form.data.guardian_name}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'guardian_name',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Nama lengkap"
                                            />
                                        </Field>

                                        <Field
                                            label="No. HP Orang Tua / Wali"
                                            required
                                            htmlFor="guardian_phone"
                                            error={form.errors.guardian_phone}
                                        >
                                            <input
                                                id="guardian_phone"
                                                required
                                                className={inputClass}
                                                value={form.data.guardian_phone}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'guardian_phone',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="08xxxxxxxxxx"
                                            />
                                        </Field>

                                        <Field
                                            label="Hubungan"
                                            required
                                            htmlFor="guardian_relation"
                                            error={
                                                form.errors.guardian_relation
                                            }
                                        >
                                            <select
                                                id="guardian_relation"
                                                required
                                                className={inputClass}
                                                value={
                                                    form.data.guardian_relation
                                                }
                                                onChange={(e) =>
                                                    form.setData(
                                                        'guardian_relation',
                                                        e.target.value,
                                                    )
                                                }
                                            >
                                                <option value="ortu">
                                                    Orang Tua
                                                </option>
                                                <option value="wali">
                                                    Wali
                                                </option>
                                            </select>
                                        </Field>
                                    </div>
                                </fieldset>
                            </div>

                            <div
                                data-pmb-step="3"
                                hidden={currentStep !== 3}
                                className="space-y-8"
                            >
                                <fieldset
                                    disabled={currentStep !== 3}
                                    className="space-y-5 border-t border-[#eee] pt-8"
                                >
                                    <legend className="flex items-center gap-2 text-[17px] font-semibold">
                                        <FileUp className="size-5 text-primary" />
                                        Unggah Dokumen
                                    </legend>

                                    <div className="grid gap-5 md:grid-cols-2">
                                        <Field
                                            label="Pas Foto (JPG/PNG, maks 2 MB)"
                                            required
                                            error={form.errors.photo}
                                        >
                                            <input
                                                type="file"
                                                required
                                                accept="image/jpeg,image/png"
                                                onChange={onFile('photo')}
                                                className="flex w-full cursor-pointer rounded-md border border-dashed border-[#cfcfcf] bg-[#fafafa] px-3 py-2 text-[13px] file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-primary-foreground"
                                            />
                                            {form.data.photo && (
                                                <p className="text-[12px] text-[#666]">
                                                    {form.data.photo.name}
                                                </p>
                                            )}
                                        </Field>

                                        {(
                                            [
                                                ['kk', 'Kartu Keluarga'],
                                                ['akta', 'Akta Kelahiran'],
                                                ['rapor', 'Rapor Terakhir'],
                                            ] as const
                                        ).map(([key, label]) => (
                                            <Field
                                                key={key}
                                                label={`${label} (JPG/PNG/PDF, maks 5 MB)`}
                                                required
                                                error={form.errors[key]}
                                            >
                                                <input
                                                    type="file"
                                                    required
                                                    accept=".jpg,.jpeg,.png,.pdf"
                                                    onChange={onFile(key)}
                                                    className="flex w-full cursor-pointer rounded-md border border-dashed border-[#cfcfcf] bg-[#fafafa] px-3 py-2 text-[13px] file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-primary-foreground"
                                                />
                                                {form.data[key] && (
                                                    <p className="text-[12px] text-[#666]">
                                                        {form.data[key]?.name}
                                                    </p>
                                                )}
                                            </Field>
                                        ))}
                                    </div>
                                </fieldset>
                                <div className="rounded-lg border border-[#e5e5e5] bg-[#fafaf8] p-5">
                                    <p className="text-[13px] font-semibold">
                                        Periksa kembali sebelum mengirim
                                    </p>
                                    <dl className="mt-3 grid gap-3 text-[13px] sm:grid-cols-2">
                                        <div>
                                            <dt className="text-[#777]">
                                                Nama calon murid
                                            </dt>
                                            <dd className="mt-0.5 font-medium">
                                                {form.data.name ||
                                                    'Belum diisi'}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="text-[#777]">
                                                Jurusan pilihan
                                            </dt>
                                            <dd className="mt-0.5 font-medium">
                                                {majors.find(
                                                    (major) =>
                                                        String(major.id) ===
                                                        form.data.major_id,
                                                )?.name ?? 'Belum dipilih'}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="text-[#777]">
                                                Nomor HP calon murid
                                            </dt>
                                            <dd className="mt-0.5 font-medium">
                                                {form.data.phone ||
                                                    'Belum diisi'}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="text-[#777]">
                                                Kontak orang tua/wali
                                            </dt>
                                            <dd className="mt-0.5 font-medium">
                                                {form.data.guardian_phone ||
                                                    'Belum diisi'}
                                            </dd>
                                        </div>
                                    </dl>
                                    <p className="mt-4 border-t border-[#e5e5e5] pt-3 text-[12px] leading-5 text-[#666]">
                                        Setelah berhasil dikirim, simpan nomor
                                        pendaftaran yang tampil. Gunakan nomor
                                        tersebut dan nomor HP calon murid untuk
                                        mengecek status.
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-col gap-4 border-t border-[#eee] pt-6 sm:flex-row sm:items-center sm:justify-between">
                                <p className="text-[13px] leading-[1.7] text-[#666]">
                                    Data diperiksa panitia PMB
                                    {activeYear?.name
                                        ? ` tahun ajaran ${activeYear.name}`
                                        : ''}
                                    .
                                </p>
                                <div className="flex flex-col-reverse gap-3 sm:flex-row">
                                    {currentStep > 0 && (
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled={form.processing}
                                            onClick={() =>
                                                goToFormStep(currentStep - 1)
                                            }
                                        >
                                            <ChevronLeft className="size-4" />
                                            Kembali
                                        </Button>
                                    )}
                                    {currentStep < formSteps.length - 1 ? (
                                        <Button
                                            type="button"
                                            disabled={form.processing}
                                            onClick={advanceStep}
                                        >
                                            Lanjut
                                            <ChevronRight className="size-4" />
                                        </Button>
                                    ) : (
                                        <Button
                                            type="submit"
                                            size="lg"
                                            disabled={
                                                form.processing ||
                                                !pmbInfo.isOpen
                                            }
                                        >
                                            <Send className="size-4" />
                                            {form.processing
                                                ? 'Mengirim…'
                                                : pmbInfo.isOpen
                                                  ? 'Kirim Pendaftaran'
                                                  : 'Pendaftaran Ditutup'}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </fieldset>
                    </form>
                </div>
            </section>

            <section className="bg-[#f6f6f5] py-16 md:py-20">
                <div className="mx-auto grid w-full max-w-[1280px] gap-10 px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
                    <Reveal>
                        <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-[#303030] uppercase">
                            <HelpCircle className="size-4 text-primary" />
                            Pertanyaan Umum
                        </p>
                        <h2 className="mt-4 font-serif text-[30px] leading-[1.18] font-medium tracking-[-0.03em] text-balance md:text-[40px]">
                            Masih ragu? Ini jawabannya.
                        </h2>
                        <p className="mt-4 text-[15px] leading-[1.8] text-[#555]">
                            Jika masih ada yang perlu ditanyakan, hubungi kontak
                            panitia pada bagian bawah halaman.
                        </p>
                    </Reveal>

                    <div className="divide-y divide-[#dddddd] border-y border-[#dddddd]">
                        {faqs.map((item, index) => (
                            <details key={item.q} className="group py-5">
                                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-semibold text-[#171717]">
                                    {item.q}
                                    <span className="grid size-7 shrink-0 place-items-center rounded-full border border-[#c9c9c9] text-primary transition duration-300 group-open:rotate-45 group-open:border-primary">
                                        +
                                    </span>
                                </summary>
                                <p className="mt-3 max-w-[640px] text-[14px] leading-[1.9] text-[#555]">
                                    {index === 0 && pmbInfo.fee !== null
                                        ? pmbInfo.fee === 0
                                            ? 'Pendaftaran ini tidak dipungut biaya.'
                                            : `Biaya pendaftaran saat ini Rp${new Intl.NumberFormat('id-ID').format(pmbInfo.fee)}. Tanyakan metode pembayaran kepada panitia.`
                                        : item.a}
                                </p>
                            </details>
                        ))}
                    </div>
                </div>
            </section>

            <section className="bg-white py-16 md:py-20">
                <Reveal className="mx-auto w-full max-w-[1280px] px-6">
                    <div className="flex flex-col items-start justify-between gap-6 rounded-xl bg-[#15161a] px-8 py-10 text-white md:flex-row md:items-center md:px-12">
                        <div>
                            <h2 className="font-serif text-[26px] leading-[1.2] font-medium tracking-[-0.03em] md:text-[32px]">
                                Sudah mengirim formulir?
                            </h2>
                            <p className="mt-2 text-[15px] text-white/75">
                                Pantau status verifikasi berkasmu lewat menu Cek
                                Status.
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
                            <Link
                                href="/pmb/status"
                                className="group inline-flex items-center gap-3 bg-primary px-6 py-3.5 text-[15px] font-semibold text-primary-foreground transition-all hover:gap-5 hover:brightness-110"
                            >
                                Cek Status Pendaftaran
                                <ArrowRight className="size-4" />
                            </Link>
                            <Link
                                href="/"
                                className="group inline-flex items-center gap-2 border-b border-white/50 pb-1.5 text-[14px] font-semibold text-white/85 transition hover:border-white hover:text-white"
                            >
                                <ChevronLeft className="size-4 transition-transform group-hover:-translate-x-0.5" />
                                Kembali ke beranda sekolah
                            </Link>
                        </div>
                    </div>
                </Reveal>
            </section>
        </PublicShell>
    );
}
