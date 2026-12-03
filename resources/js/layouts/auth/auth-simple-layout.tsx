import { Link, usePage } from '@inertiajs/react';
import { KhatamPattern } from '@/components/school-mark';
import { FlashToasts } from '@/components/flash-toasts';
import { ThemeToggle } from '@/components/theme-toggle';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

type PageProps = {
    school?: {
        school_name?: string;
        city?: string;
        logo_url?: string;
    } | null;
    name?: string;
};

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const { school, name } = usePage<PageProps>().props;
    const schoolName = school?.school_name || name || 'SMKS As Syifa Kisaran';
    const city = school?.city || 'Asahan, Sumatera Utara';
    const logoUrl = school?.logo_url ?? '/images/logo-smk.png';

    return (
        <div className="grid min-h-svh grid-cols-1 lg:grid-cols-2">
            {/* Left panel — dark brand panel */}
            <div
                className="relative hidden overflow-hidden lg:flex lg:flex-col"
                style={{
                    background:
                        'linear-gradient(160deg, #0b1829 0%, #122040 55%, #0d2545 100%)',
                }}
            >
                {/* Subtle geometric pattern overlay */}
                <div className="absolute inset-0 text-blue-300 opacity-[0.06]">
                    <KhatamPattern className="h-full w-full" />
                </div>

                {/* Blue glow decorations */}
                <div
                    className="absolute -top-32 -right-32 size-[26rem] rounded-full bg-blue-500/15 blur-3xl"
                    aria-hidden="true"
                />
                <div
                    className="absolute -bottom-32 -left-32 size-80 rounded-full bg-sky-400/10 blur-3xl"
                    aria-hidden="true"
                />

                {/* Top-left logo link */}
                <Link
                    href={home()}
                    className="relative z-10 flex items-center gap-3 p-10 focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:outline-none"
                >
                    <span className="flex size-9 items-center justify-center rounded-lg bg-white/10 p-1.5 ring-1 ring-white/15">
                        <img
                            src={logoUrl}
                            alt={`Logo ${schoolName}`}
                            className="h-full w-full object-contain"
                        />
                    </span>
                    <span className="leading-tight">
                        <span className="block text-sm font-semibold text-white/90">
                            {schoolName}
                        </span>
                        <span className="block text-[10px] tracking-[0.2em] text-white/40 uppercase">
                            {city}
                        </span>
                    </span>
                </Link>

                {/* Center: big logo */}
                <div className="relative z-10 flex flex-1 items-center justify-center px-12">
                    <div className="flex flex-col items-center gap-6 text-center">
                        <div className="flex size-28 items-center justify-center rounded-3xl bg-white/10 p-5 shadow-2xl ring-1 ring-white/15 backdrop-blur-sm">
                            <img
                                src={logoUrl}
                                alt={`Logo ${schoolName}`}
                                className="h-full w-full object-contain drop-shadow-lg"
                            />
                        </div>
                        <div>
                            <span className="block text-lg font-bold text-white/90">
                                {schoolName}
                            </span>
                            <span className="mt-1 block text-xs tracking-widest text-white/40 uppercase">
                                {city}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Bottom text */}
                <div className="relative z-10 p-10">
                    <h2 className="text-2xl leading-snug font-bold text-white/90">
                        Sistem Informasi
                        <br />
                        Akademik Terpadu
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-white/45">
                        Presensi, nilai, materi, jadwal, dan komunikasi sekolah
                        dalam satu sistem yang rapi.
                    </p>
                </div>
            </div>

            {/* Right panel — white form panel */}
            <div className="relative flex flex-col items-center justify-center gap-6 bg-white p-6 md:p-10 dark:bg-[#111]">
                <div className="absolute top-4 right-4 md:top-6 md:right-6">
                    <ThemeToggle />
                </div>

                {/* Mobile logo */}
                <Link
                    href={home()}
                    className="flex items-center gap-2 text-foreground lg:hidden"
                >
                    <span className="flex size-10 items-center justify-center rounded-lg bg-primary p-1.5 text-primary-foreground">
                        <img
                            src={logoUrl}
                            alt={`Logo ${schoolName}`}
                            className="h-full w-full object-contain"
                        />
                    </span>
                </Link>

                <div className="w-full max-w-sm">
                    <div className="flex flex-col gap-7">
                        {/* Form header */}
                        <div className="space-y-1.5 text-center lg:text-left">
                            <h1 className="text-2xl font-bold tracking-tight text-[#111] dark:text-[#e8e8e8]">
                                {title}
                            </h1>
                            <p className="text-sm text-[#646464] dark:text-[#888]">
                                {description}
                            </p>
                        </div>
                        {children}
                    </div>
                </div>

                <FlashToasts />
            </div>
        </div>
    );
}
