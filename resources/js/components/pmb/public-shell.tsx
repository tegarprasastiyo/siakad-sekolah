import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    ArrowUp,
    ArrowUpRight,
    Mail,
    MapPin,
    Menu,
    Phone,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { FlashToasts } from '@/components/flash-toasts';
import { dashboard, login } from '@/routes';

type Props = {
    title: string;
    children: ReactNode;
    active?: 'beranda' | 'status' | 'daftar';
};

type NavLink = {
    href: string;
    label: string;
    section?: string;
};

const navLinks: NavLink[] = [
    { href: '/pmb#alur', label: 'Alur', section: 'alur' },
    { href: '/pmb#jurusan', label: 'Jurusan', section: 'jurusan' },
    { href: '/pmb#persyaratan', label: 'Persyaratan', section: 'persyaratan' },
    { href: '/pmb#daftar', label: 'Formulir', section: 'daftar' },
    { href: '/pmb/status', label: 'Cek Status' },
];

const schoolLinks = [
    { href: '/', label: 'Beranda sekolah' },
    { href: '/#program', label: 'Program keahlian' },
    { href: '/#profil', label: 'Profil sekolah' },
    { href: '/berita', label: 'Berita' },
    { href: '/#kontak', label: 'Kontak' },
];

const pmbLinks = [
    { href: '/pmb#alur', label: 'Alur pendaftaran' },
    { href: '/pmb#jurusan', label: 'Pilihan jurusan' },
    { href: '/pmb#daftar', label: 'Formulir pendaftaran' },
    { href: '/pmb/status', label: 'Cek status' },
    { href: '/pmb/brosur?print=1', label: 'Unduh brosur', external: true },
];

/** Tracks which PMB section sits under the header, for the nav underline. */
function useActiveSection(ids: string[]): string | null {
    const [active, setActive] = useState<string | null>(null);

    useEffect(() => {
        const elements = ids
            .map((id) => document.getElementById(id))
            .filter((element): element is HTMLElement => element !== null);

        if (elements.length === 0) {
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) {
                        setActive(entry.target.id);
                    }
                }
            },
            { rootMargin: '-45% 0px -50% 0px' },
        );

        for (const element of elements) {
            observer.observe(element);
        }

        return () => observer.disconnect();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ids.join(',')]);

    return active;
}

export default function PublicShell({ title, children, active }: Props) {
    const { auth, school } = usePage().props;
    const [menuOpen, setMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [showBackToTop, setShowBackToTop] = useState(false);
    const progressRef = useRef<HTMLDivElement>(null);
    const activeSection = useActiveSection(
        navLinks.flatMap((link) => (link.section ? [link.section] : [])),
    );

    const schoolName = school?.school_name ?? 'SMKS As Syifa Kisaran';
    const shownName = schoolName.replace(/^SMKS?\s+/i, '');
    const logoUrl = school?.logo_url ?? '/images/logo-smk.png';
    const city = school?.city ?? 'Asahan, Sumatera Utara';
    const operatorHref = auth.user ? dashboard().url : login().url;
    const operatorLabel = auth.user ? 'Dashboard' : 'Masuk';
    const whatsapp = school?.phone
        ? school.phone.replace(/\D/g, '').replace(/^0/, '62')
        : null;

    useEffect(() => {
        const onScroll = () => {
            const max =
                document.documentElement.scrollHeight - window.innerHeight;
            const ratio = max > 0 ? window.scrollY / max : 0;

            setScrolled(window.scrollY > 24);
            setShowBackToTop(window.scrollY > 700);

            if (progressRef.current) {
                progressRef.current.style.transform = `scaleX(${ratio})`;
            }
        };

        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });

        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const isCurrent = (link: NavLink) =>
        link.section
            ? activeSection === link.section
            : active === 'status' && link.href === '/pmb/status';

    return (
        <>
            <Head title={title} />
            <FlashToasts />
            <style>{`
                html:has(.pmb) { scroll-behavior: smooth; }
                @keyframes pmbZoom { from { transform: scale(1.015); } to { transform: scale(1.06); } }
                @keyframes pmbTextIn {
                    from { opacity: 0; transform: translateY(18px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes pmbWordIn {
                    from { opacity: 0; transform: translateY(0.45em); filter: blur(6px); }
                    to { opacity: 1; transform: translateY(0); filter: blur(0); }
                }
                @keyframes pmbBarIn { from { transform: scaleX(0); } to { transform: scaleX(1); } }
                @keyframes pmbStepIn {
                    from { opacity: 0; transform: translateX(14px); }
                    to { opacity: 1; transform: translateX(0); }
                }
                .pmb-in-1 { animation: pmbTextIn 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.1s backwards; }
                .pmb-in-2 { animation: pmbBarIn 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.45s backwards; transform-origin: left; }
                .pmb-in-3 { animation: pmbTextIn 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.6s backwards; }
                .pmb-in-4 { animation: pmbTextIn 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.75s backwards; }
                .pmb-word { display: inline-block; animation: pmbWordIn 0.75s cubic-bezier(0.16, 1, 0.3, 1) backwards; }
                .pmb [data-pmb-step]:not([hidden]) { animation: pmbStepIn 0.45s cubic-bezier(0.16, 1, 0.3, 1); }
                .pmb :is(a, button, input, select, textarea):focus-visible {
                    outline: 2px solid var(--primary);
                    outline-offset: 3px;
                }
                @media (prefers-reduced-motion: reduce) {
                    html:has(.pmb) { scroll-behavior: auto; }
                    .pmb-in-1, .pmb-in-2, .pmb-in-3, .pmb-in-4, .pmb-word,
                    .pmb [data-pmb-step]:not([hidden]) {
                        animation: none !important;
                        opacity: 1 !important;
                        transform: none !important;
                        filter: none !important;
                    }
                    .pmb *, .pmb *::before, .pmb *::after {
                        transition-duration: 0.01ms !important;
                    }
                }
            `}</style>

            <div className="pmb flex min-h-svh flex-col bg-white text-[#171717]">
                <a
                    href="#konten"
                    className="sr-only z-[60] bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
                >
                    Lewati ke konten
                </a>
                <div
                    aria-hidden="true"
                    className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px]"
                >
                    <div
                        ref={progressRef}
                        className="h-full origin-left scale-x-0 bg-primary"
                    />
                </div>

                <div
                    className={`h-9 text-white ${
                        school?.header_bg ? '' : 'bg-[#151515]'
                    }`}
                    style={
                        school?.header_bg
                            ? { backgroundColor: school.header_bg }
                            : undefined
                    }
                >
                    <div className="mx-auto flex h-full w-full max-w-[1500px] items-center justify-between gap-4 px-3 md:px-6">
                        <Link
                            href="/"
                            className="group inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap transition hover:text-[#ff9b83]"
                        >
                            <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
                            Kembali ke beranda sekolah
                        </Link>
                        <nav
                            aria-label="Tautan sekolah"
                            className="hidden items-center gap-5 sm:flex"
                        >
                            <Link
                                href="/berita"
                                className="text-xs font-semibold whitespace-nowrap transition hover:text-[#ff9b83]"
                            >
                                Berita
                            </Link>
                            <Link
                                href="/#kontak"
                                className="text-xs font-semibold whitespace-nowrap transition hover:text-[#ff9b83]"
                            >
                                Kontak
                            </Link>
                            <Link
                                href={operatorHref}
                                className="text-xs font-semibold whitespace-nowrap transition hover:text-[#ff9b83]"
                            >
                                {operatorLabel}
                            </Link>
                        </nav>
                    </div>
                </div>

                <header
                    className={`sticky top-0 z-40 transition-[background-color,box-shadow,backdrop-filter] duration-300 ${
                        scrolled || menuOpen
                            ? 'bg-white/85 shadow-[0_8px_30px_rgba(0,0,0,0.08)] backdrop-blur-xl backdrop-saturate-150'
                            : 'bg-white'
                    }`}
                >
                    <div
                        className={`mx-auto flex w-full max-w-[1500px] items-center border-b px-3 transition-[height] duration-300 md:px-6 ${
                            scrolled
                                ? 'h-[64px] border-transparent md:h-[68px]'
                                : 'h-[72px] border-[#e8e8e8] md:h-[80px]'
                        }`}
                    >
                        <Link
                            href="/"
                            className="flex min-w-0 shrink-0 items-center gap-2 md:gap-2.5"
                            aria-label={`${schoolName} — kembali ke beranda`}
                        >
                            <span
                                className={`flex items-center justify-center rounded-full p-1.5 ring-1 ring-[#171717]/20 transition-all duration-300 md:p-2 ${
                                    scrolled
                                        ? 'size-9 md:size-11'
                                        : 'size-9 md:size-12'
                                } ${school?.logo_bg ? '' : 'bg-[#171717]/5'}`}
                                style={
                                    school?.logo_bg
                                        ? { backgroundColor: school.logo_bg }
                                        : undefined
                                }
                            >
                                <img
                                    src={logoUrl}
                                    alt=""
                                    className="h-full w-full object-contain"
                                />
                            </span>
                            <span className="flex flex-col leading-none">
                                <small className="font-serif text-[8px] tracking-[0.02em] text-[#646464] md:text-[10px]">
                                    PENERIMAAN MURID BARU
                                </small>
                                <strong className="mt-0.5 truncate font-serif text-[17px] font-medium tracking-[-0.06em] sm:text-[20px] md:text-[23px]">
                                    {shownName}
                                </strong>
                            </span>
                        </Link>

                        <nav
                            className="ml-auto hidden items-center gap-6 lg:flex xl:gap-8"
                            aria-label="Navigasi PMB"
                        >
                            {navLinks.map((link) => {
                                const current = isCurrent(link);

                                return (
                                    <a
                                        key={link.href}
                                        href={link.href}
                                        aria-current={
                                            current ? 'location' : undefined
                                        }
                                        className={`relative text-[14px] font-semibold whitespace-nowrap transition-colors after:absolute after:-bottom-2 after:left-0 after:h-0.5 after:bg-primary after:transition-all after:duration-300 hover:text-primary hover:after:w-full ${
                                            current
                                                ? 'text-primary after:w-full'
                                                : 'after:w-0'
                                        }`}
                                    >
                                        {link.label}
                                    </a>
                                );
                            })}
                            <a
                                href="/pmb#daftar"
                                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[13px] font-semibold whitespace-nowrap text-primary-foreground transition hover:-translate-y-0.5 hover:shadow-[0_8px_20px_-6px_var(--primary)]"
                            >
                                Daftar Sekarang
                                <ArrowRight className="size-3.5" />
                            </a>
                        </nav>

                        <button
                            type="button"
                            onClick={() => setMenuOpen((open) => !open)}
                            aria-expanded={menuOpen}
                            aria-controls="pmb-mobile-menu"
                            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
                            className="ml-auto grid size-11 shrink-0 place-items-center lg:hidden"
                        >
                            {menuOpen ? (
                                <X className="size-6" />
                            ) : (
                                <Menu className="size-6" />
                            )}
                        </button>
                    </div>

                    {menuOpen && (
                        <nav
                            id="pmb-mobile-menu"
                            className="absolute inset-x-0 top-full z-10 flex flex-col bg-white px-6 py-3 shadow-xl lg:hidden"
                            aria-label="Navigasi PMB"
                        >
                            {navLinks.map((link) => (
                                <a
                                    key={link.href}
                                    href={link.href}
                                    onClick={() => setMenuOpen(false)}
                                    className={`border-b border-[#eee] py-3.5 text-[15px] font-medium ${
                                        isCurrent(link) ? 'text-primary' : ''
                                    }`}
                                >
                                    {link.label}
                                </a>
                            ))}
                            <div className="flex items-center gap-4 py-4">
                                <a
                                    href="/pmb#daftar"
                                    onClick={() => setMenuOpen(false)}
                                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-[14px] font-semibold text-primary-foreground"
                                >
                                    Daftar Sekarang
                                    <ArrowRight className="size-4" />
                                </a>
                                <Link
                                    href="/"
                                    className="text-[14px] font-semibold text-[#646464]"
                                >
                                    Beranda sekolah
                                </Link>
                            </div>
                        </nav>
                    )}
                </header>

                <main id="konten" tabIndex={-1} className="flex-1 outline-none">
                    {children}
                </main>

                <footer
                    className={`text-[#f6f1e7] ${
                        school?.footer_bg ? '' : 'bg-[#15161a]'
                    }`}
                    style={
                        school?.footer_bg
                            ? { backgroundColor: school.footer_bg }
                            : undefined
                    }
                >
                    <div className="mx-auto w-full max-w-[1280px] px-6 pt-14 pb-10 md:px-8 md:pt-16">
                        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-[1.3fr_0.9fr_0.9fr_1.2fr] lg:gap-10">
                            <div>
                                <Link
                                    href="/"
                                    className="inline-flex items-center gap-3"
                                >
                                    <span
                                        className={`flex size-12 shrink-0 items-center justify-center rounded-xl p-1.5 ring-1 ring-white/10 ${
                                            school?.logo_bg ? '' : 'bg-white/5'
                                        }`}
                                        style={
                                            school?.logo_bg
                                                ? {
                                                      backgroundColor:
                                                          school.logo_bg,
                                                  }
                                                : undefined
                                        }
                                    >
                                        <img
                                            src={logoUrl}
                                            alt=""
                                            className="h-full w-full object-contain"
                                        />
                                    </span>
                                    <span className="text-[15px] font-bold tracking-wide">
                                        {schoolName}
                                    </span>
                                </Link>
                                <p className="mt-4 max-w-[320px] text-[14px] leading-[1.7] text-[#f6f1e7]/60">
                                    Pendaftaran murid baru secara online: isi
                                    formulir, unggah berkas, lalu pantau
                                    statusnya dari mana saja.
                                </p>
                                {whatsapp && (
                                    <a
                                        href={`https://wa.me/${whatsapp}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="mt-6 inline-flex items-center gap-2.5 rounded-full bg-[#25d366] px-5 py-2.5 text-[14px] font-semibold text-[#0b2e17] shadow-[0_10px_24px_-10px_#25d366] transition-all hover:-translate-y-0.5 hover:brightness-105"
                                    >
                                        <Phone className="size-4" />
                                        Tanya lewat WhatsApp
                                    </a>
                                )}
                            </div>

                            <FooterGroup title="Pendaftaran" links={pmbLinks} />
                            <FooterGroup title="Sekolah" links={schoolLinks} />

                            <div>
                                <h2 className="mb-5 text-[13px] font-bold tracking-[0.14em] text-[#f6f1e7]/50 uppercase">
                                    Kontak
                                </h2>
                                <ul className="space-y-3 text-[14px] text-[#f6f1e7]/85">
                                    <li className="flex gap-3">
                                        <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                                        <span>
                                            {school?.address
                                                ? `${school.address}, ${city}`
                                                : city}
                                        </span>
                                    </li>
                                    {school?.phone && (
                                        <li>
                                            <a
                                                href={`tel:${school.phone}`}
                                                className="flex gap-3 transition hover:text-white"
                                            >
                                                <Phone className="mt-0.5 size-4 shrink-0 text-primary" />
                                                {school.phone}
                                            </a>
                                        </li>
                                    )}
                                    {school?.email && (
                                        <li>
                                            <a
                                                href={`mailto:${school.email}`}
                                                className="flex gap-3 break-all transition hover:text-white"
                                            >
                                                <Mail className="mt-0.5 size-4 shrink-0 text-primary" />
                                                {school.email}
                                            </a>
                                        </li>
                                    )}
                                </ul>
                            </div>
                        </div>

                        <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-6 text-[13px] text-[#f6f1e7]/60 md:flex-row md:items-center md:justify-between">
                            <p>
                                &copy; {new Date().getFullYear()} {schoolName}
                                {school?.npsn ? ` · NPSN ${school.npsn}` : ''}
                            </p>
                            <Link
                                href={operatorHref}
                                className="transition hover:text-white"
                            >
                                {auth.user ? 'Dashboard' : 'Masuk operator'}
                            </Link>
                        </div>
                    </div>
                </footer>

                <button
                    type="button"
                    onClick={() =>
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                    }
                    aria-label="Kembali ke atas"
                    tabIndex={showBackToTop ? 0 : -1}
                    aria-hidden={!showBackToTop}
                    className={`group fixed right-5 bottom-6 z-30 transition-all duration-300 md:right-6 md:bottom-7 ${
                        showBackToTop
                            ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
                            : 'pointer-events-none translate-y-4 scale-90 opacity-0'
                    }`}
                >
                    <span className="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_12px_28px_-10px_var(--primary)] ring-4 ring-white/70 transition duration-200 group-hover:-translate-y-1 group-hover:brightness-110">
                        <ArrowUp className="size-5" />
                    </span>
                </button>
            </div>
        </>
    );
}

function FooterGroup({
    title,
    links,
}: {
    title: string;
    links: { href: string; label: string; external?: boolean }[];
}) {
    return (
        <nav aria-label={title}>
            <h2 className="mb-5 text-[13px] font-bold tracking-[0.14em] text-[#f6f1e7]/50 uppercase">
                {title}
            </h2>
            <ul className="flex flex-col gap-3">
                {links.map((link) => (
                    <li key={link.href}>
                        <a
                            href={link.href}
                            {...(link.external
                                ? {
                                      target: '_blank',
                                      rel: 'noopener noreferrer',
                                  }
                                : {})}
                            className="group/link inline-flex items-center gap-1.5 text-[15px] font-medium text-[#f6f1e7]/85 transition hover:text-white"
                        >
                            <span className="bg-gradient-to-r from-primary to-primary bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-0.5 transition-[background-size] duration-300 group-hover/link:bg-[length:100%_1px]">
                                {link.label}
                            </span>
                            <ArrowUpRight
                                className="size-3.5 -translate-x-1 opacity-0 transition group-hover/link:translate-x-0 group-hover/link:opacity-100"
                                aria-hidden="true"
                            />
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
