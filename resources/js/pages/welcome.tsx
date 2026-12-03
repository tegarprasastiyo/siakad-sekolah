import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowUp,
    ArrowUpRight,
    ArrowRight,
    Award,
    Building2,
    BriefcaseBusiness,
    CircleCheck,
    ClipboardCheck,
    Download,
    Facebook,
    Factory,
    GraduationCap,
    Instagram,
    Linkedin,
    Mail,
    MapPin,
    Menu,
    MessageCircle,
    Newspaper,
    Phone,
    Search,
    ShieldCheck,
    Sparkles,
    Users,
    X,
    Youtube,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { ReactNode, SVGProps } from 'react';
import { KhatamPattern } from '@/components/school-mark';
import { ThemeToggle } from '@/components/theme-toggle';
import { DuotoneIcon } from '@/components/website/duotone-icon';
import {
    useActiveSection,
    useParallax,
    useScrollProgress,
    useScrollReveal,
    useScrollThreshold,
    useStaggerReveal,
} from '@/hooks/use-scroll-reveal';
import { LandingLocaleProvider, useLandingLocale } from '@/lib/landing-i18n';
import { dashboard, login } from '@/routes';
import type { LandingTone, NewsCard, WebsiteLanding } from '@/types';

const TONES = {
    ink: {
        bg: 'linear-gradient(150deg, #15161a 0%, #2a1410 100%)',
        fg: '#f6f1e7',
    },
    jacaranda: {
        bg: 'linear-gradient(150deg, #3f2d68 0%, #5f4b8b 100%)',
        fg: '#f6f1e7',
    },
    sandstone: {
        bg: 'linear-gradient(150deg, #e7dcc6 0%, #efe6d6 100%)',
        fg: '#2a2620',
    },
} as const;

type Tone = keyof typeof TONES;

type OrganizationPerson = {
    title: string;
    name: string | null;
    photo_url?: string;
};
type OrganizationStructure = {
    leadership: OrganizationPerson[];
    committee: OrganizationPerson;
    vicePrincipals: OrganizationPerson[];
    departments: { title: string; items: OrganizationPerson[] }[];
};
type OrganizationRosterPerson = OrganizationPerson;

/** WhatsApp mark: speech bubble with a handset, drawn in the Lucide style. */
function WhatsAppIcon(props: SVGProps<SVGSVGElement>) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            {...props}
        >
            <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
            <path
                transform="translate(7.3 6.6) scale(0.4)"
                vectorEffect="non-scaling-stroke"
                strokeWidth={1.6}
                d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
            />
        </svg>
    );
}

const socialLinks = [
    { label: 'Facebook', Icon: Facebook },
    { label: 'Instagram', Icon: Instagram },
    { label: 'YouTube', Icon: Youtube },
    { label: 'WhatsApp', Icon: WhatsAppIcon },
    { label: 'Komunitas', Icon: MessageCircle },
    { label: 'LinkedIn', Icon: Linkedin },
];

const allowedFooterHref = (href: string) =>
    /^(https?:\/\/[^\s]+|\/(?!\/)[^\s]*|#[\w-]+)$/i.test(href.trim());

/** "0821-7340-765" / "62 821…" → "628217340765" (international, digits only). */
function internationalPhone(phone?: string | null): string | null {
    const digits = (phone ?? '').replace(/\D/g, '');
    if (digits.length < 8) return null;
    if (digits.startsWith('0')) return `62${digits.slice(1)}`;
    return digits;
}

const schoolMarks = [
    { Icon: Sparkles, name: 'SMK BISA', sub: 'KEMENDIKBUDRISTEK' },
    { Icon: BriefcaseBusiness, name: 'BKK', sub: 'BURSA KERJA KHUSUS' },
    { Icon: Factory, name: 'DUDI', sub: 'DUNIA USAHA & INDUSTRI' },
];

function MediaPanel({
    tone,
    icon,
    className,
    image,
    imageAlt,
}: {
    tone: Tone;
    icon: string;
    className?: string;
    image?: string | null;
    imageAlt?: string;
}) {
    const t = TONES[tone];

    return (
        <div
            className={`relative overflow-hidden ${className ?? ''}`}
            style={{ background: t.bg, color: t.fg }}
        >
            {image ? (
                <img
                    src={image}
                    alt={imageAlt ?? ''}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                />
            ) : (
                <>
                    <div className="absolute inset-0 opacity-[0.14]">
                        <KhatamPattern className="h-full w-full" />
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <DuotoneIcon
                            name={icon}
                            size="xl"
                            variant={tone === 'sandstone' ? 'brand' : 'light'}
                            className="shadow-[0_10px_30px_rgba(0,0,0,0.12)] group-hover:scale-110"
                        />
                    </div>
                </>
            )}
        </div>
    );
}

function Eyebrow({
    children,
    light = false,
}: {
    children: ReactNode;
    light?: boolean;
}) {
    return (
        <p
            className={`mb-[22px] text-[11px] font-bold tracking-[0.13em] uppercase ${
                light ? 'text-white' : 'text-[#303030] dark:text-[#aaa]'
            }`}
        >
            {children}
        </p>
    );
}

function SectionHeading({
    eyebrow,
    title,
    center = false,
}: {
    eyebrow?: string;
    title: string;
    center?: boolean;
}) {
    const ref = useScrollReveal<HTMLDivElement>();

    return (
        <div ref={ref} className={center ? 'text-center' : ''}>
            {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
            <h2 className="font-serif text-[32px] leading-[1.15] font-medium tracking-[-0.03em] text-balance text-[#171717] md:text-[clamp(36px,3.2vw,52px)] dark:text-[#e8e8e8]">
                {title}
            </h2>
        </div>
    );
}

function withMeta<T extends { icon?: string; tone?: LandingTone }>(
    rows: T[],
    defaults: T[],
): T[] {
    return (rows.length > 0 ? rows : defaults).map((row, index) => {
        const fallback = defaults[index] ?? {};

        return {
            ...fallback,
            ...row,
            icon: row.icon || fallback.icon,
            tone: (row.tone ?? fallback.tone) as LandingTone | undefined,
        };
    });
}

function FeatureSplit({
    kicker,
    title,
    body,
    links,
    tone,
    icon,
    flip = false,
    theme = 'peach',
    linkHref = '#kontak',
    linkLabel,
    image,
    imageAlt,
    id,
}: {
    kicker: string;
    title: string;
    body: string;
    links: string[];
    tone: Tone;
    icon: string;
    flip?: boolean;
    theme?: 'peach' | 'lavender' | 'soft';
    linkHref?: string;
    linkLabel: string;
    image?: string | null;
    imageAlt?: string;
    id?: string;
}) {
    const themes = {
        peach: 'bg-[#fbede3] dark:bg-[#1e1a18]',
        lavender: 'bg-[#d9deed] dark:bg-[#191c24]',
        soft: 'bg-[#f6f6f5] dark:bg-[#1a1a1a]',
    };
    const contentRef = useScrollReveal<HTMLDivElement>(0.15);

    return (
        <section id={id} className="group grid scroll-mt-20 md:grid-cols-2">
            <MediaPanel
                tone={tone}
                icon={icon}
                image={image}
                imageAlt={imageAlt}
                className={`min-h-[300px] md:min-h-full ${flip ? 'md:order-2' : ''}`}
            />
            <div
                ref={contentRef}
                className={`self-center px-6 py-14 md:px-12 lg:px-[clamp(36px,7vw,120px)] lg:py-20 ${themes[theme]}`}
            >
                <Eyebrow>{kicker}</Eyebrow>
                <h2 className="font-serif text-[clamp(30px,3vw,46px)] leading-[1.15] font-medium tracking-[-0.03em] text-balance text-[#171717] dark:text-[#e8e8e8]">
                    {title}
                </h2>
                <p className="mt-6 max-w-[550px] text-[15px] leading-[1.9] text-[#171717]/70 md:text-base dark:text-white/60">
                    {body}
                </p>
                <ul className="mt-5 max-w-[550px]">
                    {links.map((label) => (
                        <li
                            key={label}
                            className="flex min-h-[56px] items-center gap-3.5 border-t border-[#171717]/15 py-3 text-[15px] last:border-b dark:border-white/10"
                        >
                            <CircleCheck
                                className="size-5 shrink-0 text-primary"
                                strokeWidth={1.75}
                                fill="currentColor"
                                fillOpacity={0.15}
                                aria-hidden="true"
                            />
                            <span>{label}</span>
                        </li>
                    ))}
                </ul>
                <a
                    href={linkHref}
                    className="group/cta mt-7 inline-flex items-center gap-2 border-b border-primary pb-2 text-[15px] font-medium text-primary transition-[gap] hover:gap-3"
                >
                    {linkLabel}
                    <ArrowRight className="size-4 transition-transform group-hover/cta:translate-x-0.5" />
                </a>
            </div>
        </section>
    );
}

function ProfileDetails({
    vision,
    missions,
    history,
    organizationStructure,
    teachers,
    supportStaff,
}: {
    vision: string;
    missions: string[];
    history: string;
    organizationStructure: OrganizationStructure;
    teachers: OrganizationRosterPerson[];
    supportStaff: OrganizationRosterPerson[];
}) {
    const { t } = useLandingLocale();
    const leftRef = useScrollReveal<HTMLDivElement>(0.15);
    const rightRef = useScrollReveal<HTMLDivElement>(0.15);

    return (
        <section className="scroll-mt-20 bg-[#f6f6f5] py-[70px] md:py-[90px] dark:bg-[#1a1a1a]">
            <div className="mx-auto w-full max-w-[1280px] px-6 md:px-[32px]">
                <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
                    <div ref={leftRef}>
                        <Eyebrow>{t('profile.eyebrow')}</Eyebrow>
                        <h3 className="font-serif text-[26px] leading-[1.2] font-medium tracking-[-0.03em] text-[#171717] md:text-[32px] dark:text-[#e8e8e8]">
                            {t('profile.vision')}
                        </h3>
                        <p className="mt-4 border-l-2 border-primary pl-5 text-[15px] leading-[1.9] text-[#171717]/75 md:text-base dark:text-white/60">
                            {vision}
                        </p>
                        <h3 className="mt-10 font-serif text-[26px] leading-[1.2] font-medium tracking-[-0.03em] text-[#171717] md:text-[32px] dark:text-[#e8e8e8]">
                            {t('profile.misi')}
                        </h3>
                        <ol className="mt-5 space-y-4">
                            {missions.map((mission, index) => (
                                <li
                                    key={`${index}-${mission}`}
                                    className="flex gap-4"
                                >
                                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[13px] font-bold text-primary">
                                        {index + 1}
                                    </span>
                                    <span className="text-[15px] leading-[1.8] text-[#171717]/75 md:text-base dark:text-white/60">
                                        {mission}
                                    </span>
                                </li>
                            ))}
                        </ol>
                    </div>
                    <div ref={rightRef}>
                        <Eyebrow>{t('profile.historyEyebrow')}</Eyebrow>
                        <h3 className="font-serif text-[26px] leading-[1.2] font-medium tracking-[-0.03em] text-[#171717] md:text-[32px] dark:text-[#e8e8e8]">
                            {t('profile.historyTitle')}
                        </h3>
                        <p className="mt-4 text-[15px] leading-[1.9] text-[#171717]/75 md:text-base dark:text-white/60">
                            {history}
                        </p>
                    </div>
                </div>
                <OrganizationShowcase
                    structure={organizationStructure}
                    teachers={teachers}
                    supportStaff={supportStaff}
                />
            </div>
        </section>
    );
}

function OrganizationPortrait({
    person,
    roleLevel = 'staff',
    badgeText,
}: {
    person: OrganizationPerson;
    roleLevel?:
        | 'chair'
        | 'principal'
        | 'committee'
        | 'vice'
        | 'department'
        | 'teacher'
        | 'staff';
    badgeText?: string;
}) {
    const initials = (person.name || person.title)
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join('');

    const styles = {
        chair: {
            card: 'max-w-[280px]',
            frame: 'border-2 border-[#102f2b] shadow-[6px_6px_0_#102f2b]',
            badge: 'border-2 border-[#102f2b] bg-[#102f2b] font-bold text-[#ffbe0b]',
            initials: 'text-[#102f2b]/50',
            bg: 'bg-[#f5e88a]',
        },
        principal: {
            card: 'max-w-[260px]',
            frame: 'border-2 border-[#102f2b] shadow-[6px_6px_0_#102f2b]',
            badge: 'border-2 border-[#102f2b] bg-[#102f2b] font-bold text-white',
            initials: 'text-[#102f2b]/50',
            bg: 'bg-[#f5bfb0]',
        },
        committee: {
            card: 'max-w-[250px]',
            frame: 'border-2 border-[#102f2b] shadow-[6px_6px_0_#102f2b]',
            badge: 'border-2 border-[#102f2b] bg-[#102f2b] font-bold text-[#80e5d8]',
            initials: 'text-[#102f2b]/50',
            bg: 'bg-[#8fa5e8]',
        },
        vice: {
            card: 'max-w-[240px]',
            frame: 'border-2 border-[#102f2b] shadow-[5px_5px_0_#102f2b]',
            badge: 'border-2 border-[#102f2b] bg-[#102f2b] font-bold text-[#80e5d8]',
            initials: 'text-[#102f2b]/45',
            bg: 'bg-[#a8e8e3]',
        },
        department: {
            card: 'max-w-[230px]',
            frame: 'border-2 border-[#102f2b] shadow-[4px_4px_0_#102f2b]',
            badge: 'border border-[#102f2b]/25 bg-[#80e5d8]/45 font-bold text-[#102f2b]',
            initials: 'text-[#102f2b]/35',
            bg: 'bg-[#fffdf6]',
        },
        teacher: {
            card: 'max-w-[220px]',
            frame: 'border-2 border-[#102f2b] shadow-[4px_4px_0_#102f2b] hover:border-[#304de5]',
            badge: 'border border-[#102f2b]/25 bg-[#ffbe0b]/35 font-bold text-[#102f2b]',
            initials: 'text-[#102f2b]/35',
            bg: 'bg-[#fffdf6]',
        },
        staff: {
            card: 'max-w-[220px]',
            frame: 'border-2 border-[#102f2b] shadow-[4px_4px_0_#102f2b]',
            badge: 'border border-[#102f2b]/25 bg-[#ff6347]/15 font-bold text-[#102f2b]',
            initials: 'text-[#102f2b]/35',
            bg: 'bg-[#fffdf6]',
        },
    }[roleLevel];

    return (
        <article
            className={`group mx-auto flex w-full flex-col transition-all duration-300 hover:-translate-y-1.5 ${styles.card}`}
        >
            <div
                className={`relative aspect-[4/5] overflow-hidden rounded-[18px] ${styles.bg} ${styles.frame}`}
            >
                <div className="absolute inset-0 text-[#102f2b] opacity-[0.05]">
                    <KhatamPattern className="size-full" />
                </div>
                <div
                    className={`absolute inset-0 flex items-center justify-center font-sans text-5xl font-black tracking-tight ${styles.initials}`}
                >
                    {initials}
                </div>
                {person.photo_url && (
                    <img
                        src={person.photo_url}
                        alt={`Foto ${person.name || person.title}`}
                        loading="lazy"
                        className="absolute inset-0 size-full object-cover object-top transition duration-500 group-hover:scale-105"
                        onError={(event) => {
                            event.currentTarget.style.display = 'none';
                        }}
                    />
                )}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/35 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
            </div>

            <div className="mt-3.5 flex flex-1 flex-col items-center px-1 text-center">
                <span
                    className={`inline-block rounded-lg px-2.5 py-1 text-[9px] font-bold tracking-[0.12em] uppercase transition ${styles.badge}`}
                >
                    {badgeText || person.title}
                </span>
                <h4 className="mt-1.5 text-sm leading-snug font-bold text-balance text-[#102f2b] sm:text-[15px] dark:text-[#e8e8e8]">
                    {person.name || 'Nama belum dicantumkan'}
                </h4>
            </div>
        </article>
    );
}

function supportRole(title: string): 'satpam' | 'cs' | null {
    if (/satpam|security/i.test(title)) return 'satpam';
    if (/\bcs\b|customer service|layanan pelanggan|front office/i.test(title))
        return 'cs';
    return null;
}

function isTeacherRole(title: string, groupTitle: string): boolean {
    return (
        /\bguru\b|tenaga pendidik/i.test(title) ||
        /\bguru\b|tenaga pendidik/i.test(groupTitle)
    );
}

function OrganizationShowcase({
    structure,
    teachers,
    supportStaff,
}: {
    structure: OrganizationStructure;
    teachers: OrganizationRosterPerson[];
    supportStaff: OrganizationRosterPerson[];
}) {
    const { t } = useLandingLocale();
    const [viewTab, setViewTab] = useState<
        'chart' | 'teachers' | 'staff' | 'all'
    >('chart');
    const [teacherFilter, setTeacherFilter] = useState('');

    const chair = structure.leadership[0];
    const principal = structure.leadership[1];
    const manualPeople = structure.departments.flatMap(
        (department) => department.items,
    );
    const manualTeachers = structure.departments.flatMap((department) =>
        department.items
            .filter(
                (person) =>
                    isTeacherRole(person.title, department.title) &&
                    person.name,
            )
            .map((person) => ({ ...person, name: person.name as string })),
    );
    const teacherRoster = (teachers.length > 0 ? teachers : manualTeachers).map(
        (person) => {
            const matchingPhoto = manualTeachers.find(
                (manual) =>
                    manual.name?.trim().toLocaleLowerCase() ===
                    person.name?.trim().toLocaleLowerCase(),
            );
            return {
                ...person,
                photo_url: person.photo_url ?? matchingPhoto?.photo_url,
            };
        },
    );
    const manualSupport = manualPeople.filter((person) =>
        supportRole(person.title),
    );
    const supportRoster: OrganizationRosterPerson[] = (
        ['satpam', 'cs'] as const
    ).flatMap((role) => {
        const activePeople = supportStaff.filter(
            (person) => supportRole(person.title) === role,
        );
        const configuredPeople = manualSupport.filter(
            (person) => supportRole(person.title) === role,
        );
        const people =
            activePeople.length > 0 ? activePeople : configuredPeople;
        if (people.length === 0) {
            return [
                {
                    title: role === 'satpam' ? 'Satpam' : 'Customer Service',
                    name: null,
                    photo_url: undefined,
                },
            ];
        }
        return people.map((person) => {
            const matchingPhoto = configuredPeople.find(
                (manual) =>
                    manual.name?.trim().toLocaleLowerCase() ===
                    person.name?.trim().toLocaleLowerCase(),
            );
            const name =
                person.name === 'Nama petugas tidak tercantum pada bagan'
                    ? null
                    : person.name;
            return {
                ...person,
                name,
                photo_url: person.photo_url ?? matchingPhoto?.photo_url,
            };
        });
    });
    const departments = structure.departments
        .map((department) => ({
            ...department,
            items: department.items.filter(
                (person) =>
                    !supportRole(person.title) &&
                    !isTeacherRole(person.title, department.title),
            ),
        }))
        .filter((department) => department.items.length > 0);

    const filteredTeachers = teacherRoster.filter((person) => {
        if (!teacherFilter.trim()) return true;
        const q = teacherFilter.toLowerCase();
        return (
            (person.name ?? '').toLowerCase().includes(q) ||
            person.title.toLowerCase().includes(q)
        );
    });

    const teachersRef = useStaggerReveal<HTMLDivElement>(undefined, 60, 0.1, [
        filteredTeachers.length,
        teacherFilter,
    ]);

    return (
        <section id="struktur-organisasi" className="scroll-mt-24">
            <div className="relative isolate mt-16 overflow-hidden rounded-[26px] border-2 border-[#102f2b] bg-[#00c8b1] px-4 py-10 shadow-[8px_8px_0_#102f2b] sm:px-8 sm:py-14 lg:px-12">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-24 -right-8 -z-10 font-sans text-[100px] leading-none font-black tracking-[-0.08em] text-[#102f2b]/[0.07] select-none sm:text-[180px] lg:text-[230px]"
                >
                    AS SYIFA
                </div>

                <div className="mx-auto max-w-[1280px]">
                    <div className="mx-auto mb-10 max-w-2xl text-center">
                        <span className="inline-flex items-center gap-2 rounded-lg border-2 border-[#102f2b] bg-[#ffbe0b] px-3 py-1.5 text-[10px] font-black tracking-[0.16em] text-[#102f2b] uppercase sm:text-xs">
                            <Building2 className="size-3.5" />
                            {t('organization.eyebrow')}
                        </span>
                        <h3 className="mt-4 font-sans text-3xl font-black tracking-[-0.05em] text-[#102f2b] sm:text-4xl md:text-[48px]">
                            {t('organization.title')}
                        </h3>
                        <p className="mx-auto mt-3 max-w-lg text-sm leading-6 font-medium text-[#102f2b]/80 sm:text-base">
                            {t('organization.description')}
                        </p>

                        {/* Interactive View Navigation */}
                        <div
                            className="mx-auto mt-8 grid max-w-4xl grid-cols-2 gap-1.5 rounded-[18px] border-2 border-[#102f2b] bg-[#102f2b] p-1.5 shadow-[4px_4px_0_rgba(16,47,43,0.2)] md:grid-cols-4"
                            role="tablist"
                            aria-label="Pilihan tampilan struktur"
                        >
                            {[
                                {
                                    key: 'chart',
                                    label: 'Bagan Pimpinan & Unit',
                                    icon: Building2,
                                },
                                {
                                    key: 'teachers',
                                    label: `Dewan Guru (${teacherRoster.length})`,
                                    icon: GraduationCap,
                                },
                                {
                                    key: 'staff',
                                    label: 'Tenaga Kependidikan',
                                    icon: ShieldCheck,
                                },
                                {
                                    key: 'all',
                                    label: 'Tampilkan Semua',
                                    icon: Users,
                                },
                            ].map((tab) => {
                                const Icon = tab.icon;
                                const isActive = viewTab === tab.key;
                                return (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        role="tab"
                                        aria-selected={isActive}
                                        onClick={() =>
                                            setViewTab(
                                                tab.key as typeof viewTab,
                                            )
                                        }
                                        className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-xs font-bold transition-all duration-200 sm:px-4 ${
                                            isActive
                                                ? 'bg-[#ffbe0b] text-[#102f2b] shadow-[2px_2px_0_#061c19]'
                                                : 'text-white/85 hover:bg-white/15 hover:text-white'
                                        }`}
                                    >
                                        <Icon className="size-3.5" />
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* VIEW: CHART HIERARCHY */}
                    {(viewTab === 'chart' || viewTab === 'all') && (
                        <div className="mt-8 space-y-12">
                            {/* LEVEL 1: KETUA YAYASAN */}
                            {chair && (
                                <div className="flex flex-col items-center">
                                    <div className="mb-3 inline-flex items-center gap-1.5 rounded-lg border-2 border-[#102f2b] bg-[#ffbe0b] px-3 py-1.5 text-[10px] font-black tracking-[0.14em] text-[#102f2b] uppercase">
                                        <Award className="size-3.5" />
                                        Pembina / Pimpinan Yayasan
                                    </div>
                                    <OrganizationPortrait
                                        person={chair}
                                        roleLevel="chair"
                                        badgeText="Ketua Yayasan"
                                    />

                                    {/* Hierarchy stem connector */}
                                    <div className="relative mt-4 flex flex-col items-center">
                                        <div className="h-10 w-0.5 bg-gradient-to-b from-[#102f2b] to-[#102f2b]/60" />
                                        <div className="size-3 rounded-full border-2 border-[#102f2b] bg-[#ff6347] ring-4 ring-[#102f2b]/15" />
                                        <div className="h-8 w-0.5 bg-[#102f2b]/60" />
                                    </div>
                                </div>
                            )}

                            {/* LEVEL 2: KEPALA SEKOLAH & KOMITE SEKOLAH */}
                            <div className="relative mx-auto max-w-3xl">
                                <div className="mx-auto grid gap-8 sm:grid-cols-2 sm:gap-14">
                                    <div className="flex flex-col items-center">
                                        <span className="mb-3 inline-flex items-center gap-1.5 rounded-lg border-2 border-[#102f2b] bg-[#ff6347] px-3 py-1.5 text-[10px] font-black tracking-[0.12em] text-[#102f2b] uppercase">
                                            Garis Komando Eksekutif
                                        </span>
                                        {principal && (
                                            <OrganizationPortrait
                                                person={principal}
                                                roleLevel="principal"
                                                badgeText="Kepala Sekolah"
                                            />
                                        )}
                                    </div>
                                    <div className="flex flex-col items-center">
                                        <span className="mb-3 inline-flex items-center gap-1.5 rounded-lg border-2 border-[#102f2b] bg-[#304de5] px-3 py-1.5 text-[10px] font-black tracking-[0.12em] text-white uppercase">
                                            Garis Koordinasi / Kemitraan
                                        </span>
                                        {structure.committee && (
                                            <OrganizationPortrait
                                                person={structure.committee}
                                                roleLevel="committee"
                                                badgeText="Komite Sekolah"
                                            />
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* LEVEL 3: WAKIL KEPALA SEKOLAH */}
                            {structure.vicePrincipals.length > 0 && (
                                <div className="mt-14 border-t-2 border-[#102f2b]/30 pt-10">
                                    <div className="relative mx-auto mb-8 flex flex-col items-center">
                                        <div className="h-6 w-0.5 bg-[#102f2b]/60" />
                                        <div className="inline-flex items-center gap-2 rounded-lg border-2 border-[#102f2b] bg-[#102f2b] px-4 py-1.5 text-[11px] font-black tracking-[0.14em] text-[#80e5d8] uppercase shadow-[3px_3px_0_#ffbe0b]">
                                            <Users className="size-3.5" />
                                            {t('organization.leadership')} ·
                                            Wakil Kepala Sekolah
                                        </div>
                                    </div>
                                    <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 sm:grid-cols-3 sm:gap-8">
                                        {structure.vicePrincipals.map(
                                            (person, index) => (
                                                <OrganizationPortrait
                                                    key={`${person.title}-${index}`}
                                                    person={person}
                                                    roleLevel="vice"
                                                />
                                            ),
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* LEVEL 4: DEPARTEMEN & KEPALA PROGRAM KEAHLIAN */}
                            {departments.map((department) =>
                                department.items.length > 0 ? (
                                    <div
                                        key={department.title}
                                        className="mt-14 border-t-2 border-[#102f2b]/30 pt-10"
                                    >
                                        <div className="mb-8 text-center">
                                            <p className="inline-flex rounded-md border border-[#102f2b] bg-[#ffbe0b] px-2.5 py-1 text-[10px] font-black tracking-[0.16em] text-[#102f2b] uppercase">
                                                {t('organization.units')}
                                            </p>
                                            <h4 className="mt-2 font-sans text-2xl font-black tracking-tight text-[#102f2b] sm:text-3xl">
                                                {department.title}
                                            </h4>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4 xl:grid-cols-5">
                                            {department.items.map(
                                                (person, index) => (
                                                    <OrganizationPortrait
                                                        key={`${person.title}-${index}`}
                                                        person={person}
                                                        roleLevel="department"
                                                    />
                                                ),
                                            )}
                                        </div>
                                    </div>
                                ) : null,
                            )}
                        </div>
                    )}

                    {/* VIEW: DEWAN GURU */}
                    {(viewTab === 'teachers' || viewTab === 'all') && (
                        <div
                            className={`${viewTab === 'all' ? 'mt-16 border-t-2 border-[#102f2b]/30 pt-12' : 'mt-8'}`}
                        >
                            <div className="mb-8 text-center">
                                <p className="inline-flex rounded-md border border-[#102f2b] bg-[#ffbe0b] px-2.5 py-1 text-[10px] font-black tracking-[0.16em] text-[#102f2b] uppercase">
                                    Tenaga Pendidik
                                </p>
                                <h4 className="mt-2 font-sans text-2xl font-black tracking-tight text-[#102f2b] sm:text-3xl">
                                    {t('organization.teachers')}
                                </h4>
                                <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-[#102f2b]/80">
                                    {t('organization.teachersDescription')}
                                </p>

                                {/* Search Filter for Teachers */}
                                <div className="mx-auto mt-6 max-w-md">
                                    <div className="relative flex items-center">
                                        <Search className="absolute left-4 size-4 text-[#102f2b]/70" />
                                        <input
                                            type="search"
                                            value={teacherFilter}
                                            onChange={(e) =>
                                                setTeacherFilter(e.target.value)
                                            }
                                            placeholder="Cari nama guru..."
                                            className="w-full rounded-xl border-2 border-[#102f2b] bg-[#fffdf6] py-2.5 pr-4 pl-11 text-sm text-[#102f2b] shadow-[3px_3px_0_#102f2b] transition outline-none focus:ring-2 focus:ring-[#ffbe0b]"
                                        />
                                    </div>
                                    {teacherFilter && (
                                        <p className="mt-2 text-xs text-[#555]">
                                            Menampilkan{' '}
                                            {filteredTeachers.length} dari{' '}
                                            {teacherRoster.length} guru
                                        </p>
                                    )}
                                </div>
                            </div>

                            {filteredTeachers.length > 0 ? (
                                <div
                                    ref={teachersRef}
                                    className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4 xl:grid-cols-5"
                                >
                                    {filteredTeachers.map((person, index) => (
                                        <OrganizationPortrait
                                            key={`teacher-${person.name}-${index}`}
                                            person={person}
                                            roleLevel="teacher"
                                        />
                                    ))}
                                </div>
                            ) : (
                                <div className="rounded-2xl border-2 border-dashed border-[#102f2b]/50 bg-[#fffdf6]/80 p-10 text-center">
                                    <GraduationCap className="mx-auto size-8 text-muted-foreground" />
                                    <p className="mt-3 text-sm text-[#102f2b]/75">
                                        {teacherFilter
                                            ? `Tidak ada guru dengan kata kunci "${teacherFilter}".`
                                            : t('organization.teachersEmpty')}
                                    </p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* VIEW: STAF & TENAGA KEPENDIDIKAN */}
                    {(viewTab === 'staff' || viewTab === 'all') && (
                        <div
                            className={`${viewTab === 'all' ? 'mt-16 border-t-2 border-[#102f2b]/30 pt-12' : 'mt-8'}`}
                        >
                            <div className="mb-8 text-center">
                                <p className="inline-flex rounded-md border border-[#102f2b] bg-[#ffbe0b] px-2.5 py-1 text-[10px] font-black tracking-[0.16em] text-[#102f2b] uppercase">
                                    Layanan & Keamanan
                                </p>
                                <h4 className="mt-2 font-sans text-2xl font-black tracking-tight text-[#102f2b] sm:text-3xl">
                                    {t('organization.supportStaff')}
                                </h4>
                                <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-[#102f2b]/80">
                                    {t('organization.supportStaffDescription')}
                                </p>
                            </div>
                            <div className="mx-auto grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-2 sm:gap-8">
                                {supportRoster.map((person, index) => (
                                    <OrganizationPortrait
                                        key={`support-${person.title}-${person.name}-${index}`}
                                        person={person}
                                        roleLevel="staff"
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}

export default function Welcome() {
    return (
        <LandingLocaleProvider>
            <LandingPage />
        </LandingLocaleProvider>
    );
}

function LandingPage() {
    const { auth, school } = usePage().props;
    const { locale, setLocale, t } = useLandingLocale();
    const isEn = locale === 'en';
    const l: WebsiteLanding =
        (isEn ? school?.landing_en : school?.landing) ?? {};
    const mediaUrls = school?.landing_media_urls ?? {};
    const {
        latestNews,
        organizationStructure,
        organizationTeachers = [],
        organizationSupportStaff = [],
    } = usePage<{
        latestNews?: NewsCard[];
        organizationStructure: OrganizationStructure;
        organizationTeachers?: OrganizationRosterPerson[];
        organizationSupportStaff?: OrganizationRosterPerson[];
    }>().props;
    const dbNews = latestNews ?? [];

    const [menuOpen, setMenuOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [areaQuery, setAreaQuery] = useState('');
    const [activeSlide, setActiveSlide] = useState(0);

    const logoUrl = school?.logo_url ?? '/images/logo-smk.png';
    const schoolName = school?.school_name ?? 'SMKS As Syifa Kisaran';
    const shownName = schoolName.replace(/^SMKS?\s+/i, '');
    const city = school?.city ?? 'Asahan, Sumatera Utara';

    const utilityLinks = [
        { href: '/berita', label: t('util.berita') },
        { href: '#struktur-organisasi', label: t('util.guru') },
        { href: '/pmb/status', label: t('util.statusPmb') },
        { href: '#kontak', label: t('util.kontak') },
    ];

    const navLinks = [
        { href: '#program', label: t('nav.program') },
        { href: '#sistem', label: t('nav.sistem') },
        { href: '#profil', label: t('nav.profil') },
        { href: '#berita', label: t('nav.informasi') },
        { href: '#kontak', label: t('nav.kontak') },
        { href: '/pmb', label: t('nav.pmb') },
    ];
    const activeSection = useActiveSection([
        'program',
        'sistem',
        'profil',
        'berita',
        'kontak',
    ]);
    const scrolled = useScrollThreshold(40);
    const progressRef = useScrollProgress<HTMLDivElement>();
    const heroMediaRef = useParallax<HTMLDivElement>(0.28);
    const heroTextRef = useParallax<HTMLDivElement>(0.12, true);
    const waNumber = internationalPhone(school?.phone);

    const areaItems = [
        { label: t('area.tkj'), icon: 'network' },
        { label: t('area.rpl'), icon: 'code' },
        { label: t('area.akl'), icon: 'calculator' },
        { label: t('area.umum'), icon: 'book' },
        { label: t('area.ekskul'), icon: 'users' },
        { label: t('area.pkl'), icon: 'briefcase' },
    ];

    const levelItems = [
        { label: t('level.x'), icon: 'cap' },
        { label: t('level.xi'), icon: 'book' },
        { label: t('level.xii'), icon: 'award' },
        { label: t('level.pkl'), icon: 'briefcase' },
    ];

    const academicLinks = [
        t('academic.link.1'),
        t('academic.link.2'),
        t('academic.link.3'),
        t('academic.link.4'),
    ];

    const profileLinks = [
        t('profile.link.1'),
        t('profile.link.2'),
        t('profile.link.3'),
        t('profile.link.4'),
    ];

    const profileVisionDefault = t('profile.visionText');

    const profileMissionsDefault = [
        t('profile.mission.1'),
        t('profile.mission.2'),
        t('profile.mission.3'),
        t('profile.mission.4'),
    ];

    const profileHistoryDefault = t('profile.history');

    const alumniDefaultLinks = [
        t('alumni.link.1'),
        t('alumni.link.2'),
        t('alumni.link.3'),
    ];

    const industryDefaultLinks = [
        t('industry.link.1'),
        t('industry.link.2'),
        t('industry.link.3'),
    ];

    const stats = [
        {
            title: t('stat.1.title'),
            description: t('stat.1.description'),
            note: t('stat.1.note'),
            icon: 'cap',
            tone: 'sandstone' as Tone,
        },
        {
            title: t('stat.2.title'),
            description: t('stat.2.description'),
            note: t('stat.2.note'),
            icon: 'gear',
            tone: 'jacaranda' as Tone,
        },
    ];

    const systemCards = [
        {
            title: t('system.card.1.title'),
            description: t('system.card.1.description'),
            icon: 'grade',
            tone: 'sandstone' as Tone,
        },
        {
            title: t('system.card.2.title'),
            description: t('system.card.2.description'),
            icon: 'calendar',
            tone: 'jacaranda' as Tone,
        },
        {
            title: t('system.card.3.title'),
            description: t('system.card.3.description'),
            icon: 'users',
            tone: 'ink' as Tone,
        },
    ];

    const news = [
        {
            title: t('news.item.1.title'),
            description: t('news.item.1.description'),
            icon: 'chart',
            tone: 'sandstone' as Tone,
        },
        {
            title: t('news.item.2.title'),
            description: t('news.item.2.description'),
            icon: 'book',
            tone: 'jacaranda' as Tone,
        },
        {
            title: t('news.item.3.title'),
            description: t('news.item.3.description'),
            icon: 'globe',
            tone: 'ink' as Tone,
        },
    ];

    const configuredSocialLinks = (school?.landing?.footer?.socials ?? [])
        .filter(
            (item): item is typeof item & { label: string; href: string } =>
                !!item.label?.trim() &&
                !!item.href?.trim() &&
                allowedFooterHref(item.href),
        )
        .map((item) => ({
            ...item,
            Icon:
                socialLinks.find(
                    (link) =>
                        link.label.toLowerCase() === item.label.toLowerCase(),
                )?.Icon ?? MessageCircle,
        }));
    const legalLinks = (l.footer?.legal_links ?? []).filter(
        (item): item is typeof item & { label: string; href: string } =>
            !!item.label?.trim() &&
            !!item.href?.trim() &&
            allowedFooterHref(item.href),
    );

    const heroSlides = useMemo(() => {
        const slides = [
            'hero_slide_1',
            'hero_slide_2',
            'hero_slide_3',
            'hero_slide_4',
        ]
            .map((key) => mediaUrls[key])
            .filter((url): url is string => !!url)
            .map((image, index) => ({ image, index }));

        return slides.length > 0
            ? slides
            : [{ image: school?.hero_url ?? null, index: 0 }];
    }, [mediaUrls, school?.hero_url]);

    useEffect(() => {
        if (heroSlides.length < 2) {
            setActiveSlide(0);
            return;
        }

        const timer = window.setInterval(() => {
            setActiveSlide((current) => (current + 1) % heroSlides.length);
        }, 6000);

        return () => window.clearInterval(timer);
    }, [heroSlides.length]);

    const areaRows = withMeta(l.programs?.areas ?? [], areaItems);
    const filteredAreas = useMemo(
        () =>
            areaRows.filter((item) =>
                (item.label ?? '')
                    .toLowerCase()
                    .includes(areaQuery.toLowerCase()),
            ),
        [areaQuery, areaRows],
    );

    const showBackToTop = useScrollThreshold(350);
    const programsRef = useStaggerReveal<HTMLUListElement>(undefined, 60, 0.1, [
        filteredAreas.length,
        areaQuery,
    ]);
    const levelsRef = useStaggerReveal<HTMLOListElement>(undefined, 70, 0.1);
    const statsRef = useStaggerReveal<HTMLDivElement>(3, 90, 0.1);
    const systemCardsRef = useStaggerReveal<HTMLDivElement>(3, 90, 0.1);
    const newsRef = useStaggerReveal<HTMLDivElement>(3, 90, 0.1, [
        dbNews.length,
    ]);
    const contactRef = useScrollReveal<HTMLDivElement>(0.15);

    const footerGroups = [
        {
            title: t('footer.group.explore'),
            links: navLinks
                .filter((link) => link.href.startsWith('#'))
                .map((link) => ({ label: link.label, href: link.href })),
        },
        {
            title: t('footer.group.services'),
            links: [
                { label: t('footer.service.pmb'), href: '/pmb' },
                { label: t('footer.service.status'), href: '/pmb/status' },
                { label: t('footer.service.news'), href: '/berita' },
                {
                    label: t('footer.service.brochure'),
                    href: '/pmb/brosur?print=1',
                },
                {
                    label: auth.user
                        ? t('auth.dashboard')
                        : t('footer.service.login'),
                    href: auth.user ? dashboard().url : login().url,
                },
            ],
        },
    ];

    const telHref = waNumber ? `tel:+${waNumber}` : null;
    const waHref = waNumber ? `https://wa.me/${waNumber}` : null;
    const mapQuery = [schoolName, school?.address, city]
        .filter(Boolean)
        .join(', ');
    const mapEmbed = `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&z=15&output=embed`;
    const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
    const footerSocials = configuredSocialLinks;

    return (
        <>
            <Head title={t('head.title')} />
            <style>{`
                @keyframes heroZoom { from { transform: scale(1.015); } to { transform: scale(1.055); } }
                @keyframes heroTextIn {
                    from { opacity: 0; transform: translateY(18px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes heroWordIn {
                    from { opacity: 0; transform: translateY(0.45em); filter: blur(6px); }
                    to { opacity: 1; transform: translateY(0); filter: blur(0); }
                }
                @keyframes heroBarIn { from { transform: scaleX(0); } to { transform: scaleX(1); } }
                .hero-in-1 { animation: heroTextIn 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.1s backwards; }
                .hero-in-2 { animation: heroBarIn 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.45s backwards; transform-origin: left; }
                .hero-in-3 { animation: heroTextIn 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.6s backwards; }
                .hero-in-4 { animation: heroTextIn 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.75s backwards; }
                .hero-word { display: inline-block; animation: heroWordIn 0.75s cubic-bezier(0.16, 1, 0.3, 1) backwards; }
                .landing :is(a, button, input, iframe):focus-visible {
                    outline: 2px solid var(--primary);
                    outline-offset: 3px;
                    border-radius: 2px;
                }
                @media (prefers-reduced-motion: reduce) {
                    .hero-in-1, .hero-in-2, .hero-in-3, .hero-in-4, .hero-word {
                        animation: none !important;
                        opacity: 1 !important;
                        transform: none !important;
                        filter: none !important;
                    }
                    .landing *, .landing *::before, .landing *::after {
                        transition-duration: 0.01ms !important;
                    }
                }
            `}</style>

            <div className="landing min-h-svh bg-white text-[#171717] dark:bg-[#111] dark:text-[#e8e8e8]">
                <a
                    href="#konten"
                    className="sr-only z-[60] bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
                >
                    {t('aria.skip')}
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
                    <div className="mx-auto flex h-full w-full max-w-[1500px] items-center justify-end gap-3 px-3 md:gap-[34px] md:px-6">
                        <nav
                            aria-label={t('aria.navUtility')}
                            className="flex min-w-0 flex-1 items-center gap-4 overflow-x-auto md:flex-none md:gap-5 [&::-webkit-scrollbar]:hidden"
                        >
                            {utilityLinks.map((link) =>
                                link.href.startsWith('#') ? (
                                    <a
                                        key={link.label}
                                        href={link.href}
                                        className="text-xs font-semibold whitespace-nowrap transition hover:text-[#ff9b83]"
                                    >
                                        {link.label}
                                    </a>
                                ) : (
                                    <Link
                                        key={link.label}
                                        href={link.href}
                                        className="text-xs font-semibold whitespace-nowrap transition hover:text-[#ff9b83]"
                                    >
                                        {link.label}
                                    </Link>
                                ),
                            )}
                            <Link
                                href="/pmb"
                                className="text-xs font-semibold whitespace-nowrap text-[#ff9b83] transition hover:text-white"
                            >
                                {t('util.pmb')}
                            </Link>
                            <Link
                                href={auth.user ? dashboard() : login()}
                                className="text-xs font-semibold whitespace-nowrap transition hover:text-[#ff9b83]"
                            >
                                {auth.user
                                    ? t('auth.dashboard')
                                    : t('auth.masuk')}
                            </Link>
                            <div
                                className="flex items-center gap-1 text-xs font-semibold"
                                role="group"
                                aria-label="Pilih bahasa"
                            >
                                {(['id', 'en'] as const).map((code) => (
                                    <button
                                        key={code}
                                        type="button"
                                        onClick={() => setLocale(code)}
                                        aria-pressed={locale === code}
                                        className={`rounded px-1.5 py-0.5 uppercase transition ${
                                            locale === code
                                                ? 'bg-white/30 font-bold text-white ring-1 ring-white/50'
                                                : 'text-white/70 hover:text-white'
                                        }`}
                                    >
                                        {code}
                                    </button>
                                ))}
                            </div>
                        </nav>
                        <ThemeToggle className="shrink-0 text-white hover:bg-white/10 hover:text-white" />
                    </div>
                </div>

                <header
                    className={`sticky top-0 z-40 transition-[background-color,box-shadow,backdrop-filter] duration-300 ${
                        scrolled
                            ? 'bg-white/85 shadow-[0_8px_30px_rgba(0,0,0,0.08)] backdrop-blur-xl backdrop-saturate-150 dark:bg-[#111]/80 dark:shadow-[0_8px_30px_rgba(0,0,0,0.5)]'
                            : 'bg-white dark:bg-[#111]'
                    }`}
                >
                    <div
                        className={`flex items-center border-b transition-[height] duration-300 ${
                            scrolled
                                ? 'h-[64px] border-transparent md:h-[68px]'
                                : 'h-[76px] border-[#e8e8e8] md:h-[88px] dark:border-[#2a2a2a]'
                        }`}
                    >
                        <Link
                            href="/"
                            className="flex min-w-0 flex-shrink-0 items-center gap-2 pl-3 text-[#171717] md:gap-2.5 md:pl-[max(24px,calc((100vw-1660px)/2))] dark:text-[#e8e8e8]"
                            aria-label={t('head.title')}
                        >
                            <span
                                className={`flex items-center justify-center rounded-full p-1.5 ring-1 ring-[#171717]/20 transition-all duration-300 md:p-2 dark:ring-white/20 ${
                                    scrolled
                                        ? 'size-9 md:size-11'
                                        : 'size-9 md:size-14'
                                } ${
                                    school?.logo_bg
                                        ? ''
                                        : 'bg-[#171717]/5 dark:bg-white/5'
                                }`}
                                style={
                                    school?.logo_bg
                                        ? { backgroundColor: school.logo_bg }
                                        : undefined
                                }
                            >
                                <img
                                    src={logoUrl}
                                    alt={`Logo ${schoolName}`}
                                    className="h-full w-full object-contain"
                                />
                            </span>
                            <span className="flex flex-col leading-none">
                                <small className="font-serif text-[8px] tracking-[0.02em] text-[#646464] md:text-[11px] dark:text-[#888]">
                                    {t('brand.small')}
                                </small>
                                <strong className="mt-0.5 truncate font-serif text-[17px] font-medium tracking-[-0.06em] sm:text-[20px] md:text-[26px]">
                                    {shownName}
                                </strong>
                            </span>
                        </Link>

                        <nav
                            className="ml-auto hidden items-center gap-6 pr-6 lg:flex xl:gap-8"
                            aria-label={t('aria.navMain')}
                        >
                            {navLinks.map((link) => {
                                const isActive =
                                    link.href === `#${activeSection}`;
                                const className = `relative text-[14px] font-semibold whitespace-nowrap transition-colors after:absolute after:-bottom-2 after:left-0 after:h-0.5 after:bg-primary after:transition-all after:duration-300 hover:text-primary hover:after:w-full ${
                                    isActive
                                        ? 'text-primary after:w-full'
                                        : 'text-[#171717] after:w-0 dark:text-[#e8e8e8]'
                                }`;

                                return link.href.startsWith('#') ? (
                                    <a
                                        key={link.label}
                                        href={link.href}
                                        aria-current={
                                            isActive ? 'location' : undefined
                                        }
                                        className={className}
                                    >
                                        {link.label}
                                    </a>
                                ) : (
                                    <Link
                                        key={link.label}
                                        href={link.href}
                                        className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[13px] font-semibold whitespace-nowrap text-primary-foreground transition hover:-translate-y-0.5 hover:shadow-[0_8px_20px_-6px_var(--primary)]"
                                    >
                                        {link.label}
                                        <ArrowRight className="size-3.5" />
                                    </Link>
                                );
                            })}
                        </nav>

                        <div className="ml-auto flex h-full items-center lg:ml-0">
                            <button
                                type="button"
                                onClick={() => setSearchOpen((open) => !open)}
                                aria-expanded={searchOpen}
                                aria-controls="header-search"
                                aria-label={t('aria.search')}
                                className="grid size-11 shrink-0 place-items-center bg-primary text-primary-foreground transition hover:brightness-110 md:aspect-square md:size-auto md:h-full"
                            >
                                {searchOpen ? (
                                    <X className="size-6" />
                                ) : (
                                    <Search className="size-6 md:size-7" />
                                )}
                            </button>
                            <button
                                type="button"
                                onClick={() => setMenuOpen((open) => !open)}
                                aria-expanded={menuOpen}
                                aria-controls="mobile-menu"
                                aria-label={t('aria.menu')}
                                className="grid size-11 shrink-0 place-items-center text-[#171717] md:size-14 lg:hidden dark:text-white"
                            >
                                {menuOpen ? (
                                    <X className="size-6" />
                                ) : (
                                    <Menu className="size-6" />
                                )}
                            </button>
                        </div>
                    </div>

                    {menuOpen && (
                        <nav
                            id="mobile-menu"
                            className="absolute inset-x-0 top-full z-10 flex flex-col bg-white px-6 py-3 shadow-xl lg:hidden dark:bg-[#1a1a1a]"
                            aria-label={t('aria.navMobile')}
                        >
                            {navLinks.map((link) => (
                                <a
                                    key={link.label}
                                    href={link.href}
                                    onClick={() => setMenuOpen(false)}
                                    aria-current={
                                        link.href === `#${activeSection}`
                                            ? 'location'
                                            : undefined
                                    }
                                    className={`border-b border-[#eee] py-3.5 text-[15px] font-medium dark:border-[#2a2a2a] ${
                                        link.href === `#${activeSection}`
                                            ? 'text-primary'
                                            : 'text-[#171717] dark:text-[#e8e8e8]'
                                    }`}
                                >
                                    {link.label}
                                </a>
                            ))}
                        </nav>
                    )}

                    {searchOpen && (
                        <form
                            id="header-search"
                            className="absolute top-full right-0 z-10 w-full max-w-[620px] bg-white p-7 shadow-[0_18px_35px_rgba(0,0,0,0.13)] dark:bg-[#1a1a1a]"
                            onSubmit={(event) => {
                                event.preventDefault();
                                const value = new FormData(
                                    event.currentTarget,
                                ).get('q');
                                const query =
                                    typeof value === 'string'
                                        ? value.trim()
                                        : '';
                                setSearchOpen(false);
                                if (query) setAreaQuery(query);
                                document
                                    .getElementById('cari')
                                    ?.scrollIntoView({ behavior: 'smooth' });
                                document
                                    .getElementById('cari-program')
                                    ?.focus({ preventScroll: true });
                            }}
                        >
                            <label
                                htmlFor="header-query"
                                className="mb-3 block text-sm font-bold"
                            >
                                {t('search.prompt')}
                            </label>
                            <div className="flex">
                                <input
                                    id="header-query"
                                    name="q"
                                    autoFocus
                                    placeholder={t('search.placeholder')}
                                    className="min-w-0 flex-1 border border-[#ddd] bg-[#f7f7f7] px-4 py-3.5 text-sm text-[#171717] outline-none dark:border-[#333] dark:bg-[#252525] dark:text-[#e8e8e8]"
                                />
                                <button
                                    type="submit"
                                    className="flex items-center gap-2 bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:brightness-110"
                                >
                                    <Search className="size-5" />
                                    {t('search.submit')}
                                </button>
                            </div>
                        </form>
                    )}
                </header>

                <main id="konten" tabIndex={-1} className="outline-none">
                    <section className="relative h-[min(660px,60vw)] min-h-[640px] overflow-hidden bg-[#2b2b2b] text-white sm:min-h-[520px]">
                        <div
                            ref={heroMediaRef}
                            className="absolute inset-x-0 -top-[6%] h-[112%] will-change-transform"
                        >
                            {heroSlides.map((slide, index) =>
                                slide.image ? (
                                    <img
                                        key={slide.image}
                                        src={slide.image}
                                        alt=""
                                        loading={index === 0 ? 'eager' : 'lazy'}
                                        className={`absolute inset-0 h-full w-full object-cover object-[center_38%] transition-opacity duration-1000 ${
                                            index === activeSlide
                                                ? 'opacity-100'
                                                : 'opacity-0'
                                        }`}
                                        style={
                                            index === activeSlide
                                                ? {
                                                      transform: 'scale(1.015)',
                                                      animation:
                                                          'heroZoom 6s ease-out forwards',
                                                  }
                                                : undefined
                                        }
                                    />
                                ) : null,
                            )}
                            {!heroSlides.some((slide) => slide.image) && (
                                <div
                                    className="absolute inset-0"
                                    style={{
                                        background:
                                            'linear-gradient(150deg, #15161a 0%, #1d1e24 55%, #2a1410 100%)',
                                    }}
                                >
                                    <div className="absolute inset-0 text-primary opacity-[0.14]">
                                        <KhatamPattern className="h-full w-full" />
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-r from-black/65 via-black/35 to-black/5" />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-1/3 bg-gradient-to-t from-black/40 to-transparent" />

                        <div className="absolute top-1/2 right-6 left-6 z-10 max-w-[760px] -translate-y-[43%] md:right-auto md:left-[max(32px,calc((100vw-1280px)/2))]">
                            <div
                                ref={heroTextRef}
                                className="will-change-transform"
                            >
                                <div className="hero-in-1">
                                    <Eyebrow light>
                                        {l.hero?.label ?? t('hero.label')}
                                    </Eyebrow>
                                </div>
                                <h1 className="font-serif text-[38px] leading-[1.15] font-medium tracking-[-0.045em] text-balance italic sm:text-[clamp(42px,5vw,76px)]">
                                    {(l.hero?.title ?? t('hero.title'))
                                        .split(/\s+/)
                                        .filter(Boolean)
                                        .map((word, index, words) => (
                                            <span key={`${index}-${word}`}>
                                                <span
                                                    className="hero-word"
                                                    style={{
                                                        animationDelay: `${150 + index * 65}ms`,
                                                    }}
                                                >
                                                    {word}
                                                </span>
                                                {index < words.length - 1 &&
                                                    ' '}
                                            </span>
                                        ))}
                                </h1>
                                <span
                                    className="hero-in-2 mt-[34px] mb-[22px] block h-[5px] w-[78px] bg-primary"
                                    aria-hidden="true"
                                />
                                <p className="hero-in-3 mb-7 max-w-xl text-[16px] leading-[1.6] text-white/85 md:text-[19px]">
                                    {l.hero?.lede ??
                                        t('hero.lede', { name: shownName })}
                                </p>
                                <div className="hero-in-4 flex flex-wrap items-center gap-x-8 gap-y-5">
                                    <Link
                                        href="/pmb"
                                        className="group inline-flex items-center gap-3 bg-primary px-6 py-3.5 text-[15px] font-semibold text-primary-foreground shadow-[0_12px_30px_-10px_var(--primary)] transition-all hover:gap-5 hover:brightness-110"
                                    >
                                        {t('hero.cta.pmb')}
                                        <ArrowRight className="size-[18px]" />
                                    </Link>
                                    <a
                                        href="/pmb/brosur?print=1"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="group inline-flex items-center gap-3 border border-white/45 px-6 py-3.5 text-[15px] font-semibold backdrop-blur-sm transition-all hover:gap-5 hover:border-white hover:bg-white/10"
                                    >
                                        <Download className="size-[18px] transition-transform group-hover:translate-y-0.5" />
                                        {t('hero.cta.brosur')}
                                    </a>
                                    <Link
                                        href={auth.user ? dashboard() : login()}
                                        className="group inline-flex items-center gap-4 border-b border-white pb-3 text-[15px] font-semibold transition-all hover:gap-6"
                                    >
                                        {auth.user
                                            ? t('hero.cta.dashboard')
                                            : t('hero.cta.explore')}
                                        <ArrowRight className="size-[18px]" />
                                    </Link>
                                </div>
                            </div>
                        </div>

                        <div className="absolute right-6 bottom-4 left-6 flex justify-between text-[11px] tracking-[0.08em] uppercase opacity-80 md:right-[max(32px,calc((100vw-1280px)/2))] md:left-[max(32px,calc((100vw-1280px)/2))]">
                            <span>{schoolName}</span>
                            <span className="flex items-center gap-[9px] capitalize opacity-90">
                                {heroSlides.length > 1 && (
                                    <span className="flex items-center gap-[9px]">
                                        {heroSlides.map((slide, index) => (
                                            <button
                                                key={slide.image ?? index}
                                                type="button"
                                                onClick={() =>
                                                    setActiveSlide(index)
                                                }
                                                aria-label={t(
                                                    'hero.slide.aria',
                                                    { n: index + 1 },
                                                )}
                                                aria-pressed={
                                                    activeSlide === index
                                                }
                                                className={`size-2 rounded-full border transition ${
                                                    activeSlide === index
                                                        ? 'scale-125 border-primary bg-primary'
                                                        : 'border-white bg-transparent'
                                                }`}
                                            />
                                        ))}
                                        <span className="ml-[7px]">
                                            {String(activeSlide + 1).padStart(
                                                2,
                                                '0',
                                            )}{' '}
                                            /{' '}
                                            {String(heroSlides.length).padStart(
                                                2,
                                                '0',
                                            )}
                                        </span>
                                    </span>
                                )}
                            </span>
                        </div>
                    </section>

                    <section
                        id="cari"
                        className="scroll-mt-24 bg-white py-[70px] md:py-[90px] md:pb-[100px] dark:bg-[#111]"
                    >
                        <div className="mx-auto w-full max-w-[1280px] px-6 md:px-[32px]">
                            <div className="text-center">
                                <Eyebrow>
                                    {l.programs?.eyebrow ??
                                        t('programs.eyebrow')}
                                </Eyebrow>
                                <h2 className="font-serif text-[32px] leading-[1.15] font-medium tracking-[-0.03em] text-balance text-[#171717] md:text-[clamp(36px,3.2vw,52px)] dark:text-[#e8e8e8]">
                                    {l.programs?.title ?? t('programs.title')}
                                </h2>
                            </div>

                            <form
                                className="mx-auto mt-10 flex min-h-[64px] max-w-[1120px] md:mt-12 md:min-h-[72px]"
                                onSubmit={(event) => event.preventDefault()}
                            >
                                <input
                                    id="cari-program"
                                    type="search"
                                    value={areaQuery}
                                    onChange={(event) =>
                                        setAreaQuery(event.target.value)
                                    }
                                    placeholder={t(
                                        'programs.search.placeholder',
                                    )}
                                    className="min-w-0 flex-1 bg-[#f5f5f5] px-5 text-[15px] text-[#171717] outline-none placeholder:text-[#777] md:px-7 md:text-base dark:bg-[#1e1e1e] dark:text-[#e8e8e8] dark:placeholder:text-[#555]"
                                />
                                <button
                                    type="submit"
                                    aria-label={t('programs.search.aria')}
                                    className="grid w-[64px] place-items-center bg-primary text-primary-foreground transition hover:brightness-110 md:w-[82px]"
                                >
                                    <Search className="size-6" />
                                </button>
                            </form>

                            <div className="mx-auto mt-3.5 flex max-w-[1120px] items-center justify-between gap-4 text-[13px] text-[#686868] dark:text-[#999]">
                                <span>
                                    {areaQuery
                                        ? t('programs.count', {
                                              count: filteredAreas.length,
                                          })
                                        : t('programs.browse')}
                                </span>
                                <a
                                    href="#berita"
                                    className="inline-flex items-center gap-2 border-b border-primary pb-1.5 font-medium text-primary"
                                >
                                    {t('programs.latest')}
                                    <ArrowRight className="size-4" />
                                </a>
                            </div>

                            <div
                                id="program"
                                className="mt-14 scroll-mt-24 md:mt-[92px]"
                            >
                                {filteredAreas.length > 0 ? (
                                    <ul
                                        ref={programsRef}
                                        className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                                    >
                                        {filteredAreas.map((item) => (
                                            <li
                                                key={item.label}
                                                className="group flex items-center gap-4 rounded-2xl border border-[#e6e6e6] bg-white p-4 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_14px_32px_-14px_rgba(0,0,0,0.25)] md:p-5 dark:border-[#2a2a2a] dark:bg-[#161616] dark:hover:border-primary/50"
                                            >
                                                <DuotoneIcon
                                                    name={item.icon}
                                                    className="group-hover:scale-110 group-hover:-rotate-6"
                                                />
                                                <span className="flex-1 text-[15px] font-medium md:text-[16px]">
                                                    {item.label ?? ''}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <div className="flex flex-col items-center gap-3 py-12 text-center text-[#646464] dark:text-[#888]">
                                        <Search className="size-8 opacity-30" />
                                        <p className="text-[15px]">
                                            {t('programs.empty', {
                                                query: areaQuery,
                                            })}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>

                    <FeatureSplit
                        kicker={t('kicker.academic')}
                        title={l.academic?.title ?? t('academic.title')}
                        body={l.academic?.body ?? t('academic.body')}
                        links={l.academic?.links ?? academicLinks}
                        tone="jacaranda"
                        icon="grade"
                        image={mediaUrls.akademik}
                        imageAlt="Kegiatan akademik"
                        theme="peach"
                        linkHref="#sistem"
                        linkLabel={t('link.sistem')}
                    />

                    <section className="bg-white py-[70px] md:py-[86px] md:pb-[94px] dark:bg-[#111]">
                        <div className="mx-auto w-full max-w-[1280px] px-6 md:px-[32px]">
                            <SectionHeading
                                eyebrow={
                                    l.levels?.eyebrow ?? t('levels.eyebrow')
                                }
                                title={l.levels?.title ?? t('levels.title')}
                            />
                            <ol
                                ref={levelsRef}
                                className="mt-8 grid gap-4 sm:grid-cols-2 md:mt-[38px] lg:grid-cols-4"
                            >
                                {withMeta(
                                    l.levels?.items ?? [],
                                    levelItems,
                                ).map((item, index) => (
                                    <li
                                        key={item.label}
                                        className="group relative flex flex-col gap-5 overflow-hidden rounded-2xl border border-[#e6e6e6] bg-[#fafafa] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_14px_32px_-14px_rgba(0,0,0,0.25)] md:p-6 dark:border-[#2a2a2a] dark:bg-[#161616] dark:hover:border-primary/50"
                                    >
                                        <span
                                            aria-hidden="true"
                                            className="absolute top-3 right-4 font-serif text-[44px] leading-none font-medium text-[#171717]/[0.06] italic transition-colors group-hover:text-primary/15 dark:text-white/[0.06]"
                                        >
                                            {String(index + 1).padStart(2, '0')}
                                        </span>
                                        <DuotoneIcon
                                            name={item.icon}
                                            className="group-hover:scale-110 group-hover:-rotate-6"
                                        />
                                        <span className="text-[16px] font-semibold md:text-[17px]">
                                            {item.label ?? ''}
                                        </span>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </section>

                    <section className="grid bg-[#f6f6f5] md:grid-cols-2 dark:bg-[#1a1a1a]">
                        <div className="self-center px-6 py-16 md:px-[max(32px,calc((100vw-1280px)/2))] md:py-[88px] md:pr-[8%]">
                            <Eyebrow>
                                {l.events?.eyebrow ?? t('events.eyebrow')}
                            </Eyebrow>
                            <h2 className="font-serif text-[clamp(36px,3vw,48px)] leading-[1.15] font-medium tracking-[-0.035em] text-balance text-[#171717] dark:text-[#e8e8e8]">
                                {l.events?.title ?? t('events.title')}
                            </h2>
                            <p className="mt-5 mb-8 max-w-[620px] text-[15px] leading-[1.9] text-[#171717]/70 md:text-[16px] dark:text-white/60">
                                {l.events?.body ?? t('events.body')}
                            </p>
                            <a
                                href="#berita"
                                className="inline-flex items-center gap-2 border-b border-primary pb-1.5 text-[15px] font-medium text-primary transition hover:gap-4"
                            >
                                {l.events?.link ?? t('events.link')}
                                <ArrowRight className="size-4" />
                            </a>
                        </div>
                        <MediaPanel
                            tone="jacaranda"
                            icon="calendar"
                            image={mediaUrls.kegiatan}
                            imageAlt="Kegiatan sekolah"
                            className="min-h-[300px] md:min-h-full"
                        />
                    </section>

                    <section className="bg-white pt-4 pb-[70px] md:pb-[100px] dark:bg-[#111]">
                        <div className="mx-auto w-full max-w-[1280px] px-6 md:px-[32px]">
                            <SectionHeading
                                eyebrow={t('stats.eyebrow')}
                                title={t('stats.title')}
                                center
                            />
                            <div
                                ref={statsRef}
                                className="mt-10 grid gap-10 md:mt-12 md:grid-cols-3"
                            >
                                {withMeta(l.stats ?? [], stats).map((item) => (
                                    <div
                                        key={item.title}
                                        className="group rounded-2xl p-1 transition-transform duration-300 hover:-translate-y-1"
                                    >
                                        <DuotoneIcon
                                            name={item.icon}
                                            size="lg"
                                            className="group-hover:scale-110 group-hover:-rotate-6"
                                        />
                                        <h3 className="mt-5 text-[20px] font-medium text-[#171717] dark:text-[#e8e8e8]">
                                            {item.title}
                                        </h3>
                                        <p className="mt-3 text-[14px] leading-[1.8] text-[#444] md:text-[15px] dark:text-[#aaa]">
                                            {item.description}
                                        </p>
                                        {item.note && (
                                            <p className="mt-3 text-[10px] font-bold tracking-[0.16em] text-primary uppercase">
                                                {item.note}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    <FeatureSplit
                        id="profil"
                        kicker={t('kicker.profile')}
                        title={l.profile?.title ?? t('profile.title')}
                        body={
                            l.profile?.body ??
                            t('profile.body', { name: schoolName })
                        }
                        links={l.profile?.links ?? profileLinks}
                        tone="sandstone"
                        icon="users"
                        image={mediaUrls.profil}
                        imageAlt="Gedung sekolah"
                        theme="lavender"
                        linkHref="#kontak"
                        linkLabel={t('link.kontak')}
                    />

                    <ProfileDetails
                        vision={l.profile?.vision ?? profileVisionDefault}
                        missions={
                            l.profile?.missions && l.profile.missions.length > 0
                                ? l.profile.missions
                                : profileMissionsDefault
                        }
                        history={l.profile?.history ?? profileHistoryDefault}
                        organizationStructure={organizationStructure}
                        teachers={organizationTeachers}
                        supportStaff={organizationSupportStaff}
                    />

                    <section
                        id="sistem"
                        className="scroll-mt-24 bg-[#f7f7f7] py-[70px] md:py-[90px] md:pb-[96px] dark:bg-[#1a1a1a]"
                    >
                        <div className="mx-auto w-full max-w-[1280px] px-6 md:px-[32px]">
                            <SectionHeading
                                eyebrow={
                                    l.system?.eyebrow ?? t('system.eyebrow')
                                }
                                title={l.system?.title ?? t('system.title')}
                            />
                            <p className="mt-4 max-w-[800px] text-[15px] leading-[1.85] text-[#171717]/75 md:text-[16px] dark:text-white/60">
                                {l.system?.subtitle ?? t('system.subtitle')}
                            </p>
                            <div
                                ref={systemCardsRef}
                                className="mt-9 grid gap-7 md:mt-[42px] md:grid-cols-3"
                            >
                                {withMeta(
                                    l.system?.cards ?? [],
                                    systemCards,
                                ).map((card, index) => (
                                    <article
                                        key={card.title}
                                        className="group overflow-hidden rounded-2xl bg-white shadow-[0_1px_0_rgba(0,0,0,0.04)] ring-1 ring-[#e8e8e8] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_22px_40px_-18px_rgba(0,0,0,0.3)] dark:bg-[#161616] dark:ring-[#2a2a2a]"
                                    >
                                        <MediaPanel
                                            tone={
                                                (card.tone ??
                                                    'sandstone') as Tone
                                            }
                                            icon={card.icon ?? 'gear'}
                                            image={
                                                mediaUrls[`sistem_${index + 1}`]
                                            }
                                            imageAlt={card.title}
                                            className="aspect-[3/2]"
                                        />
                                        <div className="p-5 md:p-6">
                                            <h3 className="text-[19px] font-semibold text-[#171717] md:text-[20px] dark:text-[#e8e8e8]">
                                                {card.title}
                                            </h3>
                                            <p className="mt-2.5 text-[14px] leading-[1.85] text-[#414141] md:text-[15px] dark:text-[#aaa]">
                                                {card.description}
                                            </p>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </div>
                    </section>

                    <FeatureSplit
                        kicker={t('kicker.alumni')}
                        title={l.alumni?.title ?? t('alumni.title')}
                        body={l.alumni?.body ?? t('alumni.body')}
                        links={l.alumni?.links ?? alumniDefaultLinks}
                        tone="ink"
                        icon="award"
                        image={mediaUrls.alumni}
                        imageAlt="Alumni dan wisuda"
                        theme="soft"
                        flip
                        linkHref="#kontak"
                        linkLabel={t('link.selengkapnya')}
                    />

                    <FeatureSplit
                        kicker={t('kicker.industry')}
                        title={l.industry?.title ?? t('industry.title')}
                        body={l.industry?.body ?? t('industry.body')}
                        links={l.industry?.links ?? industryDefaultLinks}
                        tone="jacaranda"
                        icon="briefcase"
                        image={mediaUrls.industri}
                        imageAlt="Kerja sama dengan industri"
                        theme="peach"
                        linkHref="#kontak"
                        linkLabel={t('link.kemitraan')}
                    />

                    <section
                        id="berita"
                        className="scroll-mt-24 bg-white py-[70px] md:py-[88px] md:pb-[100px] dark:bg-[#111]"
                    >
                        <div className="mx-auto w-full max-w-[1280px] px-6 md:px-[32px]">
                            <div className="flex flex-wrap items-end justify-between gap-6">
                                <div>
                                    <SectionHeading
                                        eyebrow={
                                            l.news?.eyebrow ?? t('news.eyebrow')
                                        }
                                        title={l.news?.title ?? t('news.title')}
                                    />
                                    <p className="mt-4 max-w-[800px] text-[14px] leading-[1.8] text-[#171717]/70 md:text-[15px] dark:text-white/60">
                                        {t('news.subtitle')}
                                    </p>
                                </div>
                                <Link
                                    href="/berita"
                                    className="group/all mb-1 inline-flex items-center gap-2 rounded-full border border-primary/40 px-4 py-2 text-sm font-semibold whitespace-nowrap text-primary transition hover:border-primary hover:bg-primary hover:text-primary-foreground"
                                >
                                    <Newspaper className="size-4" />
                                    {t('news.all')}
                                    <ArrowRight className="size-4 transition-transform group-hover/all:translate-x-0.5" />
                                </Link>
                            </div>
                            <div
                                ref={newsRef}
                                className="mt-9 grid gap-8 md:mt-[38px] md:grid-cols-3"
                            >
                                {dbNews.length > 0
                                    ? dbNews.map((item) => (
                                          <article
                                              key={item.id}
                                              className="group relative transition-transform duration-300 hover:-translate-y-1.5"
                                          >
                                              <MediaPanel
                                                  tone="sandstone"
                                                  icon="book"
                                                  image={
                                                      item.cover_url ??
                                                      undefined
                                                  }
                                                  imageAlt={item.title}
                                                  className="aspect-[3/2] rounded-2xl shadow-[0_18px_36px_-22px_rgba(0,0,0,0.45)]"
                                              />
                                              <p className="mt-5 text-[10px] font-bold tracking-[0.13em] text-primary uppercase">
                                                  {item.category ??
                                                      t('news.eyebrow')}
                                              </p>
                                              <h3 className="mt-2 text-[18px] leading-[1.5] font-semibold text-balance text-[#171717] transition group-hover:text-primary md:text-[21px] dark:text-[#e8e8e8]">
                                                  {item.title}
                                              </h3>
                                              {item.excerpt && (
                                                  <p className="mt-3 text-[14px] leading-[1.85] text-[#444] dark:text-[#aaa]">
                                                      {item.excerpt}
                                                  </p>
                                              )}
                                              <Link
                                                  href={`/berita/${item.slug}`}
                                                  aria-label={`${t('news.readmore')}: ${item.title}`}
                                                  className="mt-4 inline-flex items-center gap-2 border-b border-primary pb-1.5 text-[14px] text-primary transition-[gap] group-hover:gap-3 after:absolute after:inset-0 after:content-['']"
                                              >
                                                  {t('news.readmore')}
                                                  <ArrowRight className="size-4" />
                                              </Link>
                                          </article>
                                      ))
                                    : withMeta(l.news?.items ?? [], news).map(
                                          (item, index) => (
                                              <article
                                                  key={item.title}
                                                  className="group relative transition-transform duration-300 hover:-translate-y-1.5"
                                              >
                                                  <MediaPanel
                                                      tone={
                                                          (item.tone ??
                                                              'sandstone') as Tone
                                                      }
                                                      icon={item.icon ?? 'book'}
                                                      image={
                                                          mediaUrls[
                                                              `berita_${index + 1}`
                                                          ]
                                                      }
                                                      imageAlt={item.title}
                                                      className="aspect-[3/2] rounded-2xl shadow-[0_18px_36px_-22px_rgba(0,0,0,0.45)]"
                                                  />
                                                  <p className="mt-5 text-[10px] font-bold tracking-[0.13em] text-primary uppercase">
                                                      {t('news.badge', {
                                                          n: index + 1,
                                                      })}
                                                  </p>
                                                  <h3 className="mt-2 text-[18px] leading-[1.5] font-semibold text-balance text-[#171717] transition group-hover:text-primary md:text-[21px] dark:text-[#e8e8e8]">
                                                      {item.title}
                                                  </h3>
                                                  <p className="mt-3 text-[14px] leading-[1.85] text-[#444] dark:text-[#aaa]">
                                                      {item.description}
                                                  </p>
                                                  <Link
                                                      href="/berita"
                                                      className="mt-4 inline-flex items-center gap-2 border-b border-primary pb-1.5 text-[14px] text-primary transition-[gap] group-hover:gap-3 after:absolute after:inset-0 after:content-['']"
                                                  >
                                                      {t('news.readmore')}
                                                      <ArrowRight className="size-4" />
                                                  </Link>
                                              </article>
                                          ),
                                      )}
                            </div>
                        </div>
                    </section>

                    <section
                        id="kontak"
                        className="scroll-mt-24 bg-[#f6f6f6] py-[64px] md:py-[80px] dark:bg-[#1a1a1a]"
                    >
                        <div
                            ref={contactRef}
                            className="mx-auto grid w-full max-w-[1280px] gap-6 px-6 md:grid-cols-2 md:px-[32px] lg:grid-cols-[1.1fr_repeat(3,1fr)] lg:gap-6"
                        >
                            <h2 className="font-serif text-[clamp(32px,3.5vw,50px)] leading-[1.15] font-medium tracking-[-0.04em] text-[#171717] md:col-span-2 lg:col-span-1 dark:text-[#e8e8e8]">
                                {l.contact?.heading ? (
                                    l.contact.heading
                                ) : (
                                    <>
                                        {t('contact.need')}{' '}
                                        <em className="block font-medium">
                                            {t('contact.help')}
                                        </em>
                                    </>
                                )}
                            </h2>
                            {[
                                {
                                    icon: 'mail',
                                    title: t('contact.email'),
                                    body: school?.email ?? '—',
                                    links: school?.email
                                        ? [
                                              {
                                                  href: `mailto:${school.email}`,
                                                  label: t('contact.emailCta'),
                                              },
                                          ]
                                        : [],
                                },
                                {
                                    icon: 'phone',
                                    title: t('contact.phone'),
                                    body: school?.phone ?? '—',
                                    links: [
                                        telHref && {
                                            href: telHref,
                                            label: t('contact.phoneCta'),
                                        },
                                        waHref && {
                                            href: waHref,
                                            label: t('contact.whatsappCta'),
                                            external: true,
                                        },
                                    ].filter(
                                        (
                                            link,
                                        ): link is {
                                            href: string;
                                            label: string;
                                            external?: boolean;
                                        } => !!link,
                                    ),
                                },
                                {
                                    icon: 'pin',
                                    title: t('contact.address'),
                                    body: [
                                        school?.address ?? 'Kisaran',
                                        city,
                                        school?.npsn
                                            ? `NPSN ${school.npsn}`
                                            : null,
                                    ]
                                        .filter(Boolean)
                                        .join('\n'),
                                    links: [
                                        {
                                            href: mapLink,
                                            label: t('footer.map.open'),
                                            external: true,
                                        },
                                    ],
                                },
                            ].map((card) => (
                                <div
                                    key={card.icon}
                                    className="group rounded-2xl bg-white p-6 ring-1 ring-[#e6e6e6] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_36px_-20px_rgba(0,0,0,0.3)] dark:bg-[#111] dark:ring-[#2a2a2a]"
                                >
                                    <DuotoneIcon
                                        name={card.icon}
                                        className="group-hover:scale-110 group-hover:-rotate-6"
                                    />
                                    <h3 className="mt-4 mb-2 text-[18px] font-semibold dark:text-[#e8e8e8]">
                                        {card.title}
                                    </h3>
                                    <p className="text-[14px] leading-[1.85] break-words whitespace-pre-line text-[#383838] dark:text-[#bbb]">
                                        {card.body}
                                    </p>
                                    {card.links.length > 0 && (
                                        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
                                            {card.links.map((link) => (
                                                <a
                                                    key={link.href}
                                                    href={link.href}
                                                    {...('external' in link &&
                                                    link.external
                                                        ? {
                                                              target: '_blank',
                                                              rel: 'noopener noreferrer',
                                                          }
                                                        : {})}
                                                    className="group/link inline-flex items-center gap-1.5 border-b border-primary pb-1 text-[14px] font-medium text-primary transition-[gap] hover:gap-2.5"
                                                >
                                                    {link.label}
                                                    <ArrowRight className="size-4" />
                                                </a>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </section>

                    <section
                        aria-labelledby="cta-pmb-title"
                        className="relative isolate overflow-hidden bg-primary text-primary-foreground"
                    >
                        <div
                            aria-hidden="true"
                            className="absolute inset-0 -z-10 opacity-[0.12]"
                        >
                            <KhatamPattern className="h-full w-full" />
                        </div>
                        <div
                            aria-hidden="true"
                            className="absolute -top-24 -right-24 -z-10 size-[420px] rounded-full bg-white/10 blur-3xl"
                        />
                        <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-8 px-6 py-14 md:px-[32px] md:py-16 lg:flex-row lg:items-center lg:justify-between">
                            <div className="max-w-2xl">
                                <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold tracking-[0.14em] uppercase ring-1 ring-white/25">
                                    <GraduationCap className="size-3.5" />
                                    {t('cta.eyebrow')}
                                </p>
                                <h2
                                    id="cta-pmb-title"
                                    className="mt-4 font-serif text-[clamp(30px,3.4vw,48px)] leading-[1.12] font-medium tracking-[-0.035em] text-balance"
                                >
                                    {t('cta.title', { name: shownName })}
                                </h2>
                                <p className="mt-3 max-w-xl text-[15px] leading-[1.7] opacity-90 md:text-[16px]">
                                    {t('cta.body')}
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-3">
                                <Link
                                    href="/pmb"
                                    className="group inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-[15px] font-semibold text-[#171717] shadow-[0_14px_30px_-12px_rgba(0,0,0,0.45)] transition-all hover:-translate-y-0.5 hover:gap-3"
                                >
                                    {t('cta.primary')}
                                    <ArrowRight className="size-[18px]" />
                                </Link>
                                <Link
                                    href="/pmb/status"
                                    className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-semibold ring-1 ring-white/50 transition hover:bg-white/10 hover:ring-white"
                                >
                                    <ClipboardCheck className="size-[18px]" />
                                    {t('cta.status')}
                                </Link>
                                <a
                                    href="/pmb/brosur?print=1"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="group inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-semibold ring-1 ring-white/50 transition hover:bg-white/10 hover:ring-white"
                                >
                                    <Download className="size-[18px] transition-transform group-hover:translate-y-0.5" />
                                    {t('cta.brochure')}
                                </a>
                            </div>
                        </div>
                    </section>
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
                    <div className="mx-auto w-full max-w-[1280px] px-6 pt-14 pb-10 md:px-[32px] md:pt-16">
                        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-[1.3fr_0.8fr_0.9fr_1.4fr] lg:gap-10">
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
                                    {l.footer?.tagline ?? t('footer.tagline')}
                                </p>
                                {footerSocials.length > 0 && (
                                    <ul
                                        className="mt-6 flex flex-wrap items-center gap-2.5"
                                        aria-label={t('aria.social')}
                                    >
                                        {footerSocials.map(
                                            ({ label, href, Icon }) => (
                                                <li key={`${label}-${href}`}>
                                                    <a
                                                        href={href}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        aria-label={label}
                                                        title={label}
                                                        className="grid size-10 place-items-center rounded-full bg-white/5 ring-1 ring-white/10 transition-all duration-300 hover:-translate-y-1 hover:bg-primary hover:text-primary-foreground hover:ring-primary"
                                                    >
                                                        <Icon
                                                            className="size-[18px]"
                                                            aria-hidden="true"
                                                        />
                                                    </a>
                                                </li>
                                            ),
                                        )}
                                    </ul>
                                )}
                                {waHref && (
                                    <a
                                        href={waHref}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="mt-6 inline-flex items-center gap-2.5 rounded-full bg-[#25d366] px-5 py-2.5 text-[14px] font-semibold text-[#0b2e17] shadow-[0_10px_24px_-10px_#25d366] transition-all hover:-translate-y-0.5 hover:brightness-105"
                                    >
                                        <WhatsAppIcon className="size-[18px]" />
                                        {t('footer.whatsapp')}
                                    </a>
                                )}
                            </div>

                            {footerGroups.map((group) => (
                                <nav key={group.title} aria-label={group.title}>
                                    <h2 className="mb-5 font-sans text-[13px] font-bold tracking-[0.14em] text-[#f6f1e7]/50 uppercase">
                                        {group.title}
                                    </h2>
                                    <ul className="flex flex-col gap-3">
                                        {group.links.map((link) => (
                                            <li key={link.label}>
                                                <a
                                                    href={link.href}
                                                    {...(link.href.includes(
                                                        'brosur',
                                                    )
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
                            ))}

                            <div className="md:col-span-2 lg:col-span-1">
                                <h2 className="mb-5 font-sans text-[13px] font-bold tracking-[0.14em] text-[#f6f1e7]/50 uppercase">
                                    {t('footer.group.contact')}
                                </h2>
                                <ul className="space-y-3 text-[14px] text-[#f6f1e7]/85">
                                    <li className="flex gap-3">
                                        <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                                        <span>
                                            {school?.address ?? 'Kisaran'},{' '}
                                            {city}
                                        </span>
                                    </li>
                                    {telHref && (
                                        <li>
                                            <a
                                                href={telHref}
                                                className="flex gap-3 transition hover:text-white"
                                            >
                                                <Phone className="mt-0.5 size-4 shrink-0 text-primary" />
                                                {school?.phone}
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
                                <div className="mt-5 overflow-hidden rounded-2xl ring-1 ring-white/10">
                                    <iframe
                                        title={t('footer.map.iframe', {
                                            name: schoolName,
                                        })}
                                        src={mapEmbed}
                                        loading="lazy"
                                        referrerPolicy="no-referrer-when-downgrade"
                                        className="block h-[180px] w-full border-0 grayscale-[35%] transition duration-500 hover:grayscale-0"
                                    />
                                </div>
                                <a
                                    href={mapLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-primary transition hover:gap-2.5"
                                >
                                    {t('footer.map.open')}
                                    <ArrowUpRight className="size-3.5" />
                                </a>
                            </div>
                        </div>

                        <ul
                            className="mt-14 flex flex-wrap gap-3 border-t border-white/10 pt-8"
                            aria-label={t('aria.marks')}
                        >
                            {schoolMarks.map(({ Icon, name, sub }) => (
                                <li
                                    key={name}
                                    className="inline-flex items-center gap-3 rounded-full bg-white/5 py-2 pr-5 pl-2 ring-1 ring-white/10 transition hover:bg-white/10"
                                >
                                    <span className="grid size-9 place-items-center rounded-full bg-primary/20 text-primary">
                                        <Icon
                                            className="size-[18px]"
                                            fill="currentColor"
                                            fillOpacity={0.2}
                                            aria-hidden="true"
                                        />
                                    </span>
                                    <span className="leading-tight">
                                        <span className="block text-[14px] font-bold">
                                            {name}
                                        </span>
                                        <span className="block text-[9px] tracking-[0.12em] text-[#f6f1e7]/55">
                                            {sub}
                                        </span>
                                    </span>
                                </li>
                            ))}
                        </ul>

                        <div className="mt-8 flex flex-col gap-4 border-t border-white/10 pt-6 text-[13px] text-[#f6f1e7]/60 md:flex-row md:items-center md:justify-between">
                            <p>
                                &copy; {new Date().getFullYear()} {schoolName}
                                {school?.npsn
                                    ? ` · NPSN ${school.npsn}`
                                    : ''} ·{' '}
                                {t('footer.copyright')}
                            </p>
                            {legalLinks.length > 0 && (
                                <nav
                                    className="flex flex-wrap gap-x-6 gap-y-2"
                                    aria-label={t('aria.legal')}
                                >
                                    {legalLinks.map((link) => (
                                        <a
                                            key={`${link.label}-${link.href}`}
                                            href={link.href}
                                            {...(link.href.startsWith('http')
                                                ? {
                                                      target: '_blank',
                                                      rel: 'noopener noreferrer',
                                                  }
                                                : {})}
                                            className="transition hover:text-white"
                                        >
                                            {link.label}
                                        </a>
                                    ))}
                                </nav>
                            )}
                        </div>
                    </div>
                </footer>

                <button
                    type="button"
                    onClick={() =>
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                    }
                    aria-label={t('aria.backToTop')}
                    title={t('backtotop')}
                    tabIndex={showBackToTop ? 0 : -1}
                    aria-hidden={!showBackToTop}
                    className={`group fixed right-5 bottom-6 z-30 transition-all duration-300 md:right-6 md:bottom-7 ${
                        showBackToTop
                            ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
                            : 'pointer-events-none translate-y-4 scale-90 opacity-0'
                    }`}
                >
                    <span className="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_12px_28px_-10px_var(--primary)] ring-4 ring-white/70 transition duration-200 group-hover:-translate-y-1 group-hover:brightness-110 md:size-[54px] dark:ring-black/40">
                        <ArrowUp className="size-5 transition-transform group-hover:-translate-y-0.5 md:size-6" />
                    </span>
                </button>
            </div>
        </>
    );
}
