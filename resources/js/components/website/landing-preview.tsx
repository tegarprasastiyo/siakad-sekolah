import { ArrowRight, MapPin, Phone } from 'lucide-react';
import { Icon3D } from '@/components/ui/icon-3d';
import type { LandingItem, LandingTone, WebsiteLanding } from '@/types';

const TONES: Record<LandingTone, { bg: string; fg: string }> = {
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
};

function tone(value: LandingItem['tone'], fallback: LandingTone): LandingTone {
    return value ?? fallback;
}

function SectionTitle({
    eyebrow,
    title,
}: {
    eyebrow?: string;
    title?: string;
}) {
    return (
        <div className="mb-4">
            {eyebrow && (
                <p className="mb-2 text-[9px] font-bold tracking-[0.16em] text-[#b45309] uppercase">
                    {eyebrow}
                </p>
            )}
            {title && (
                <h3 className="font-serif text-lg leading-tight font-medium text-[#171717]">
                    {title}
                </h3>
            )}
        </div>
    );
}

function TonePanel({
    tone: panelTone,
    icon,
    className,
    children,
}: {
    tone: LandingTone;
    icon?: string | null;
    className?: string;
    children?: React.ReactNode;
}) {
    const t = TONES[panelTone];

    return (
        <div
            className={`relative flex items-center justify-center overflow-hidden rounded-lg ${className ?? ''}`}
            style={{ background: t.bg, color: t.fg }}
        >
            <Icon3D name={icon} className="size-11 drop-shadow-sm" />
            {children}
        </div>
    );
}

/**
 * Live, condensed preview of the public landing page. Purely presentational —
 * it renders from the same data the form edits, so changes show instantly.
 */
export function LandingPreview({
    content,
    schoolName,
    logoUrl,
    heroUrl,
    lang,
}: {
    content: WebsiteLanding;
    schoolName: string;
    logoUrl: string | null;
    heroUrl: string | null;
    lang: 'id' | 'en';
}) {
    const programs = content.programs?.areas ?? [];
    const levels = content.levels?.items ?? [];
    const stats = content.stats ?? [];
    const systemCards = content.system?.cards ?? [];
    const newsItems = content.news?.items ?? [];

    const nav = [
        content.programs?.eyebrow ?? (lang === 'en' ? 'Programs' : 'Program'),
        lang === 'en' ? 'System' : 'Sistem',
        lang === 'en' ? 'Profile' : 'Profil',
        lang === 'en' ? 'Information' : 'Informasi',
        lang === 'en' ? 'Contact' : 'Kontak',
    ];

    return (
        <div className="overflow-hidden rounded-xl border bg-white text-[#171717] shadow-sm">
            {/* Browser chrome */}
            <div className="flex items-center gap-2 border-b bg-[#f3f4f6] px-3 py-2">
                <span className="size-2.5 rounded-full bg-[#ff5f57]" />
                <span className="size-2.5 rounded-full bg-[#febc2e]" />
                <span className="size-2.5 rounded-full bg-[#28c840]" />
                <div className="ml-2 flex-1 truncate rounded-md bg-white px-3 py-1 text-[10px] text-[#6b7280]">
                    siakadsmksassyifa.ac.id
                </div>
            </div>

            <div className="max-h-[68vh] overflow-y-auto">
                {/* Header strip */}
                <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#151515] px-4 py-2.5">
                    <div className="flex items-center gap-2">
                        {logoUrl ? (
                            <img
                                src={logoUrl}
                                alt=""
                                className="size-7 rounded-md bg-white object-contain p-0.5"
                            />
                        ) : (
                            <span className="grid size-7 place-items-center rounded-md bg-white text-[10px] font-bold text-[#151515]">
                                {schoolName.slice(0, 2).toUpperCase()}
                            </span>
                        )}
                        <span className="text-xs font-semibold text-white">
                            {schoolName}
                        </span>
                    </div>
                    <div className="hidden gap-4 text-[10px] font-medium tracking-wide text-white/70 uppercase sm:flex">
                        {nav.map((label) => (
                            <span key={label}>{label}</span>
                        ))}
                    </div>
                </div>

                {/* Hero */}
                <div className="relative flex min-h-[190px] flex-col justify-end overflow-hidden bg-[#15161a] p-5 text-white">
                    {heroUrl ? (
                        <img
                            src={heroUrl}
                            alt=""
                            className="absolute inset-0 h-full w-full object-cover opacity-45"
                        />
                    ) : (
                        <div className="absolute inset-0 bg-[linear-gradient(135deg,#1f2937_0%,#7c2d12_100%)]" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
                    <div className="relative">
                        <p className="text-[9px] font-bold tracking-[0.18em] text-amber-300 uppercase">
                            {content.hero?.label}
                        </p>
                        <h2 className="mt-1.5 max-w-[90%] font-serif text-2xl leading-tight font-medium">
                            {content.hero?.title}
                        </h2>
                        <p className="mt-2 max-w-[80%] text-[11px] leading-relaxed text-white/80">
                            {content.hero?.lede}
                        </p>
                        <span className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-orange-600 px-3 py-1.5 text-[10px] font-semibold">
                            {lang === 'en'
                                ? 'Explore & Sign in'
                                : 'Jelajahi & Masuk'}
                            <ArrowRight className="size-3" />
                        </span>
                    </div>
                </div>

                <div className="space-y-6 p-5">
                    {/* Programs */}
                    <section>
                        <SectionTitle
                            eyebrow={content.programs?.eyebrow}
                            title={content.programs?.title}
                        />
                        <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
                            {programs.map((item, index) => (
                                <div
                                    key={`${item.label}-${index}`}
                                    className="flex items-center gap-3 border-t border-[#e5e5e5] py-2"
                                >
                                    <Icon3D
                                        name={item.icon}
                                        className="size-7 shrink-0"
                                    />
                                    <span className="flex-1 text-[12px] font-medium">
                                        {item.label}
                                    </span>
                                    <ArrowRight className="size-3.5 text-orange-600" />
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Levels + Stats */}
                    <section className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <SectionTitle
                                eyebrow={content.levels?.eyebrow}
                                title={content.levels?.title}
                            />
                            <div className="space-y-1">
                                {levels.map((item, index) => (
                                    <div
                                        key={`${item.label}-${index}`}
                                        className="flex items-center gap-3 border-t border-[#e5e5e5] py-2"
                                    >
                                        <Icon3D
                                            name={item.icon}
                                            className="size-7 shrink-0"
                                        />
                                        <span className="flex-1 text-[12px] font-medium">
                                            {item.label}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div className="grid gap-3">
                            {stats.map((item, index) => (
                                <div
                                    key={`${item.title}-${index}`}
                                    className="flex items-start gap-3 rounded-lg border border-[#eee] p-3"
                                >
                                    <Icon3D
                                        name={item.icon ?? 'chart'}
                                        className="size-9 shrink-0"
                                    />
                                    <div>
                                        <p className="text-[12px] font-semibold">
                                            {item.title}
                                        </p>
                                        <p className="mt-0.5 text-[10px] leading-relaxed text-[#555]">
                                            {item.description}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* System */}
                    <section className="rounded-lg bg-[#f7f7f7] p-4">
                        <SectionTitle
                            eyebrow={content.system?.eyebrow}
                            title={content.system?.title}
                        />
                        {content.system?.subtitle && (
                            <p className="-mt-2 mb-4 max-w-[80%] text-[10px] leading-relaxed text-[#555]">
                                {content.system.subtitle}
                            </p>
                        )}
                        <div className="grid gap-3 sm:grid-cols-3">
                            {systemCards.map((card, index) => (
                                <div
                                    key={`${card.title}-${index}`}
                                    className="overflow-hidden rounded-lg border bg-white"
                                >
                                    <TonePanel
                                        tone={tone(card.tone, 'sandstone')}
                                        icon={card.icon}
                                        className="aspect-[3/2]"
                                    />
                                    <div className="p-2.5">
                                        <p className="text-[11px] font-semibold">
                                            {card.title}
                                        </p>
                                        <p className="mt-1 text-[9px] leading-relaxed text-[#666]">
                                            {card.description}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* News */}
                    <section>
                        <SectionTitle
                            eyebrow={content.news?.eyebrow}
                            title={content.news?.title}
                        />
                        <div className="grid gap-3 sm:grid-cols-3">
                            {newsItems.map((item, index) => (
                                <div
                                    key={`${item.title}-${index}`}
                                    className="overflow-hidden rounded-lg border"
                                >
                                    <TonePanel
                                        tone={tone(item.tone, 'jacaranda')}
                                        icon={item.icon}
                                        className="aspect-[16/9]"
                                    />
                                    <div className="p-2.5">
                                        <p className="text-[11px] font-semibold">
                                            {item.title}
                                        </p>
                                        <p className="mt-1 text-[9px] leading-relaxed text-[#666]">
                                            {item.description}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Profile (vision & mission) */}
                    {(content.profile?.vision ||
                        (content.profile?.missions?.length ?? 0) > 0) && (
                        <section className="rounded-lg bg-[#f6f6f5] p-4">
                            <p className="text-[9px] font-bold tracking-[0.16em] text-[#b45309] uppercase">
                                {lang === 'en'
                                    ? 'Vision & Mission'
                                    : 'Visi & Misi'}
                            </p>
                            {content.profile?.vision && (
                                <p className="mt-2 border-l-2 border-orange-600 pl-3 text-[11px] leading-relaxed text-[#333]">
                                    {content.profile.vision}
                                </p>
                            )}
                            {(content.profile?.missions?.length ?? 0) > 0 && (
                                <ol className="mt-3 space-y-1.5">
                                    {content.profile?.missions?.map(
                                        (mission, index) => (
                                            <li
                                                key={`${index}-${mission}`}
                                                className="flex gap-2 text-[10px] leading-relaxed text-[#333]"
                                            >
                                                <span className="font-bold text-orange-600">
                                                    {String(index + 1).padStart(
                                                        2,
                                                        '0',
                                                    )}
                                                </span>
                                                <span>{mission}</span>
                                            </li>
                                        ),
                                    )}
                                </ol>
                            )}
                        </section>
                    )}
                </div>

                {/* Footer */}
                <div className="bg-[#15161a] px-5 py-5 text-white/80">
                    <div className="flex items-center gap-2">
                        {logoUrl ? (
                            <img
                                src={logoUrl}
                                alt=""
                                className="size-7 rounded-md bg-white object-contain p-0.5"
                            />
                        ) : null}
                        <span className="text-xs font-semibold text-white">
                            {schoolName}
                        </span>
                    </div>
                    <p className="mt-2 max-w-[80%] text-[10px] leading-relaxed">
                        {content.footer?.tagline}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-4 text-[9px] text-white/60">
                        <span className="inline-flex items-center gap-1">
                            <Phone className="size-3" />{' '}
                            {content.contact?.heading}
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3" /> Kisaran
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default LandingPreview;
