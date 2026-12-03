import { Head, Link, usePage } from '@inertiajs/react';
import { Mail, MapPin, Menu, Phone, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { FlashToasts } from '@/components/flash-toasts';
import { Button } from '@/components/ui/button';
import { dashboard, login } from '@/routes';

type Props = {
    title: string;
    children: ReactNode;
    active?: 'beranda' | 'berita' | 'pmb';
};

export default function NewsShell({ title, children, active }: Props) {
    const { auth, school } = usePage().props;
    const [menuOpen, setMenuOpen] = useState(false);

    const schoolName = school?.school_name ?? 'SMKS As Syifa Kisaran';
    const shownName = schoolName.replace(/^SMKS?\s+/i, '');
    const logoUrl = school?.logo_url ?? '/images/logo-smk.png';
    const city = school?.city ?? 'Asahan, Sumatera Utara';

    const navLinks = [
        { href: '/', label: 'Beranda', key: 'beranda' as const },
        { href: '/berita', label: 'Berita', key: 'berita' as const },
        { href: '/pmb', label: 'Pendaftaran', key: 'pmb' as const },
    ];

    return (
        <>
            <Head title={title} />
            <FlashToasts />

            <div className="flex min-h-svh flex-col bg-white text-[#171717]">
                <header className="sticky top-0 z-30 border-b border-[#e8e8e8] bg-white/95 backdrop-blur">
                    <div className="mx-auto flex h-[76px] w-full max-w-[1160px] items-center gap-4 px-6">
                        <Link
                            href="/"
                            className="flex shrink-0 items-center gap-2.5"
                            aria-label={schoolName}
                        >
                            <span className="flex size-11 items-center justify-center rounded-full bg-[#171717]/5 p-2 ring-1 ring-[#171717]/20">
                                <img
                                    src={logoUrl}
                                    alt={`Logo ${schoolName}`}
                                    className="h-full w-full object-contain"
                                />
                            </span>
                            <span className="flex flex-col leading-none">
                                <small className="font-serif text-[9px] tracking-[0.02em] text-[#646464]">
                                    SITUS RESMI SEKOLAH
                                </small>
                                <strong className="mt-0.5 font-serif text-[18px] font-medium tracking-[-0.04em]">
                                    {shownName}
                                </strong>
                            </span>
                        </Link>

                        <nav
                            className="ml-auto hidden items-center gap-6 lg:flex"
                            aria-label="Navigasi utama"
                        >
                            {navLinks.map((link) => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className={`text-[14px] font-semibold whitespace-nowrap transition hover:text-primary ${
                                        active === link.key
                                            ? 'text-primary'
                                            : 'text-[#171717]'
                                    }`}
                                >
                                    {link.label}
                                </Link>
                            ))}
                        </nav>

                        <div className="ml-auto flex items-center gap-2 lg:ml-6">
                            <Link
                                href={auth.user ? dashboard() : login()}
                                className="hidden text-[13px] font-semibold text-[#646464] transition hover:text-primary sm:inline"
                            >
                                {auth.user ? 'Dashboard' : 'Masuk Operator'}
                            </Link>
                            <Button
                                asChild
                                size="sm"
                                className="hidden sm:inline-flex"
                            >
                                <Link href="/pmb">Daftar Sekarang</Link>
                            </Button>
                            <button
                                type="button"
                                onClick={() => setMenuOpen((open) => !open)}
                                aria-expanded={menuOpen}
                                aria-label="Buka menu"
                                className="grid size-10 place-items-center rounded-md border border-[#e0e0e0] lg:hidden"
                            >
                                {menuOpen ? (
                                    <X className="size-5" />
                                ) : (
                                    <Menu className="size-5" />
                                )}
                            </button>
                        </div>
                    </div>

                    {menuOpen && (
                        <nav className="border-t border-[#eee] bg-white px-6 py-2 lg:hidden">
                            {navLinks.map((link) => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    onClick={() => setMenuOpen(false)}
                                    className="block border-b border-[#f0f0f0] py-3 text-[15px] font-medium last:border-b-0"
                                >
                                    {link.label}
                                </Link>
                            ))}
                            <div className="flex items-center gap-3 py-3">
                                <Button asChild size="sm" className="flex-1">
                                    <Link
                                        href="/pmb"
                                        onClick={() => setMenuOpen(false)}
                                    >
                                        Daftar Sekarang
                                    </Link>
                                </Button>
                                <Link
                                    href={auth.user ? dashboard() : login()}
                                    className="text-[13px] font-semibold text-[#646464]"
                                >
                                    {auth.user ? 'Dashboard' : 'Masuk'}
                                </Link>
                            </div>
                        </nav>
                    )}
                </header>

                <main className="flex-1">{children}</main>

                <footer className="bg-[#151515] text-white">
                    <div className="mx-auto grid w-full max-w-[1160px] gap-10 px-6 py-12 md:grid-cols-3">
                        <div>
                            <div className="flex items-center gap-3">
                                <span className="flex size-11 items-center justify-center rounded-full bg-white/10 p-2">
                                    <img
                                        src={logoUrl}
                                        alt={`Logo ${schoolName}`}
                                        className="h-full w-full object-contain"
                                    />
                                </span>
                                <p className="font-serif text-[18px] font-medium">
                                    {schoolName}
                                </p>
                            </div>
                            <p className="mt-5 text-[14px] leading-[1.8] text-white/70">
                                Berita, kegiatan, dan prestasi terbaru dari
                                lingkungan sekolah — diperbarui oleh tim
                                pengelola website.
                            </p>
                        </div>

                        <div>
                            <p className="text-[11px] font-bold tracking-[0.14em] text-white/60 uppercase">
                                Kontak
                            </p>
                            <ul className="mt-5 space-y-3 text-[14px] text-white/80">
                                {school?.address && (
                                    <li className="flex gap-3">
                                        <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                                        <span>
                                            {school.address}
                                            {school.city
                                                ? `, ${school.city}`
                                                : ''}
                                        </span>
                                    </li>
                                )}
                                {school?.phone && (
                                    <li className="flex gap-3">
                                        <Phone className="mt-0.5 size-4 shrink-0 text-primary" />
                                        <a
                                            href={`tel:${school.phone}`}
                                            className="hover:text-white"
                                        >
                                            {school.phone}
                                        </a>
                                    </li>
                                )}
                                {school?.email && (
                                    <li className="flex gap-3">
                                        <Mail className="mt-0.5 size-4 shrink-0 text-primary" />
                                        <a
                                            href={`mailto:${school.email}`}
                                            className="hover:text-white"
                                        >
                                            {school.email}
                                        </a>
                                    </li>
                                )}
                                {!school?.address && !school?.phone && (
                                    <li className="text-white/60">{city}</li>
                                )}
                            </ul>
                        </div>

                        <div>
                            <p className="text-[11px] font-bold tracking-[0.14em] text-white/60 uppercase">
                                Tautan
                            </p>
                            <ul className="mt-5 space-y-3 text-[14px] text-white/80">
                                <li>
                                    <Link href="/" className="hover:text-white">
                                        Beranda
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href="/berita"
                                        className="hover:text-white"
                                    >
                                        Berita Sekolah
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href="/pmb"
                                        className="hover:text-white"
                                    >
                                        Penerimaan Murid Baru
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href={auth.user ? dashboard() : login()}
                                        className="hover:text-white"
                                    >
                                        {auth.user
                                            ? 'Dashboard'
                                            : 'Masuk Operator'}
                                    </Link>
                                </li>
                            </ul>
                        </div>
                    </div>

                    <div className="border-t border-white/10">
                        <div className="mx-auto flex w-full max-w-[1160px] flex-col gap-2 px-6 py-6 text-[12px] text-white/50 sm:flex-row sm:items-center sm:justify-between">
                            <span>
                                &copy; {new Date().getFullYear()} {schoolName}.
                                Seluruh hak cipta dilindungi.
                            </span>
                            <span>{city}</span>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
}
