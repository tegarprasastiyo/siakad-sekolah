import { Head, Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import {
    Activity,
    ArrowRight,
    ArrowUpRight,
    Bell,
    BookOpen,
    Building2,
    CalendarDays,
    ChartNoAxesColumnIncreasing,
    ChevronRight,
    CircleHelp,
    Clock3,
    FileText,
    GraduationCap,
    LayoutGrid,
    MapPin,
    School,
    ScrollText,
    ShieldCheck,
    Users,
    UserCog,
    UserRound,
} from 'lucide-react';
import { iconMap } from '@/components/app-sidebar';
import { SiakadDashboardLayout } from '@/layouts/app/siakad-dashboard-layout';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';

type Stat = { label: string; value: number | string; key?: string };
type AdminStat = Stat & { key: string; color: string };
type ProfileRow = { label: string; value: string };
type SummaryRow = {
    label: string;
    total: number;
    active: number;
    inactive: number;
};
type MajorSummary = {
    total: number;
    majors: number;
    items: { name: string; count: number }[];
};
type AnnouncementCard = {
    title: string;
    body: string;
    audience: string;
    date: string | null;
    author: string | null;
};
type AppInfoRow = { label: string; value: string };
type QuickLink = { label: string; href: string; key: string };
type QuickAction = { title: string; href: string };
type LogEntry = {
    id: number;
    user: string;
    description: string;
    module: string | null;
    created_at: string;
};
type MasterCounts = {
    students: number;
    teachers: number;
    staff: number;
    guardians: number;
    subjects: number;
};

type PageProps = {
    auth?: {
        user?: { name: string; role_labels?: string[] } | null;
    };
    canSeeMasters?: boolean;
    stats: Stat[];
    adminStats?: AdminStat[];
    schoolProfile?: ProfileRow[];
    dataSummary?: SummaryRow[];
    majorSummary?: MajorSummary;
    latestAnnouncement?: AnnouncementCard | null;
    appInfo?: AppInfoRow[];
    quickLinks?: QuickLink[];
    roles: string[];
    roleLabels: string[];
    academicYear: { name: string; semester: string } | null;
    quickActions: QuickAction[];
    recentLogs?: LogEntry[];
    masters?: MasterCounts;
    school?: { school_name: string; headmaster: string | null };
};

const statIcons: Record<string, React.ComponentType<{ className?: string }>> = {
    students: UserRound,
    teachers: GraduationCap,
    staff: UserCog,
    classes: School,
    majors: Building2,
    users: Users,
    studyGroups: LayoutGrid,
    subjects: BookOpen,
    attendance: ShieldCheck,
    grades: ChartNoAxesColumnIncreasing,
    'school-year': CalendarDays,
    semester: CalendarDays,
    system: ShieldCheck,
    module: LayoutGrid,
};

const quickLinkIcons: Record<
    string,
    React.ComponentType<{ className?: string }>
> = {
    teachers: GraduationCap,
    students: UserRound,
    'study-groups': Users,
    grades: BookOpen,
    guardians: Users,
    logs: ScrollText,
};

function captionSemester(semester: string): string {
    return semester.charAt(0).toUpperCase() + semester.slice(1);
}

function Panel({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <section className={cn('dashboard-glass-panel', className)}>
            {children}
        </section>
    );
}

function PanelHeading({
    icon: Icon,
    title,
    detail,
    action,
}: {
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    detail?: string;
    action?: ReactNode;
}) {
    return (
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4">
            <div className="flex min-w-0 items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#0075ff]/15 text-[#42a5ff]">
                    <Icon className="size-4" />
                </span>
                <div className="min-w-0">
                    <h2 className="truncate text-[14px] leading-5 font-semibold text-white">
                        {title}
                    </h2>
                    {detail && (
                        <p className="mt-1 text-[11px] leading-4 text-[#a0aec0]">
                            {detail}
                        </p>
                    )}
                </div>
            </div>
            {action}
        </div>
    );
}

function MetricCard({ stat }: { stat: Stat }) {
    const Icon = statIcons[stat.key ?? ''] ?? LayoutGrid;
    const value =
        typeof stat.value === 'number'
            ? new Intl.NumberFormat('id-ID').format(stat.value)
            : stat.value;

    return (
        <div className="dashboard-stat-card flex min-h-[84px] items-center justify-between gap-3 rounded-[18px] px-4 py-3.5">
            <div className="min-w-0">
                <p className="truncate text-[11px] font-medium text-[#a0aec0]">
                    {stat.label}
                </p>
                <p
                    className={cn(
                        'mt-1 line-clamp-1 leading-6 font-bold tracking-[-0.04em] text-white',
                        typeof stat.value === 'number'
                            ? 'text-[20px] tabular-nums'
                            : 'text-[12px]',
                    )}
                >
                    {value}
                </p>
            </div>
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#0075ff] text-white shadow-[0_8px_24px_rgba(0,117,255,0.28)]">
                <Icon className="size-[18px]" />
            </span>
        </div>
    );
}

function AcademicYearPill({
    academicYear,
}: {
    academicYear: PageProps['academicYear'];
}) {
    return (
        <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/10 bg-[#080f2d]/65 px-3 py-2 text-[11px] text-[#c5cee3] backdrop-blur-xl">
            <CalendarDays className="size-3.5 shrink-0 text-[#42a5ff]" />
            <span className="truncate">
                {academicYear
                    ? academicYear.name +
                      ' · Semester ' +
                      captionSemester(academicYear.semester)
                    : 'Tahun ajaran belum diatur'}
            </span>
        </div>
    );
}

function WelcomePanel({
    name,
    schoolName,
    academicYear,
    roleLabels,
    action,
}: {
    name: string;
    schoolName: string;
    academicYear: PageProps['academicYear'];
    roleLabels: string[];
    action?: { label: string; href: string } | null;
}) {
    return (
        <section
            className="dashboard-glass-panel relative flex min-h-[260px] overflow-hidden rounded-[20px]"
            style={{
                backgroundImage:
                    "linear-gradient(90deg, rgba(6,11,38,.96) 0%, rgba(6,11,38,.82) 46%, rgba(6,11,38,.3) 100%), url('/images/dashboard/vision-support.png')",
                backgroundPosition: 'center, center 42%',
                backgroundSize: 'cover, cover',
            }}
        >
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_78%_45%,rgba(0,117,255,0.18),transparent_38%)]" />
            <div className="relative z-10 flex w-full flex-col justify-between gap-5 p-5 sm:p-6">
                <div>
                    <p className="text-[10px] font-semibold tracking-[0.15em] text-[#74bdff] uppercase">
                        SIAKAD · {schoolName}
                    </p>
                    <p className="mt-7 text-[12px] font-medium text-[#a0aec0]">
                        Selamat datang kembali,
                    </p>
                    <h2 className="mt-1 max-w-[520px] text-[26px] leading-tight font-bold tracking-[-0.045em] text-white sm:text-[30px]">
                        {name}
                    </h2>
                    <p className="mt-2 max-w-[390px] text-[12px] leading-5 text-[#c4cee1]">
                        Ringkasan aktivitas sekolah dan layanan yang tersedia
                        untuk akun Anda.
                    </p>
                </div>
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div className="flex flex-wrap gap-1.5">
                        {roleLabels.slice(0, 3).map((label) => (
                            <span
                                key={label}
                                className="rounded-full border border-white/10 bg-[#071332]/70 px-2.5 py-1 text-[10px] font-medium text-white/80 backdrop-blur"
                            >
                                {label}
                            </span>
                        ))}
                        <AcademicYearPill academicYear={academicYear} />
                    </div>
                    {action && (
                        <Link
                            href={action.href}
                            className="inline-flex items-center gap-2 rounded-full bg-[#0075ff] px-3.5 py-2 text-[11px] font-semibold text-white transition-colors hover:bg-[#1684ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                        >
                            {action.label}
                            <ArrowRight className="size-3.5" />
                        </Link>
                    )}
                </div>
            </div>
        </section>
    );
}

function MasterHealthPanel({
    dataSummary = [],
}: {
    dataSummary?: SummaryRow[];
}) {
    const total = dataSummary.reduce((sum, row) => sum + row.total, 0);
    const active = dataSummary.reduce((sum, row) => sum + row.active, 0);
    const percentage = total > 0 ? Math.round((active / total) * 100) : 0;
    const ring =
        'conic-gradient(#0075ff ' +
        percentage +
        '%, rgba(255,255,255,.08) ' +
        percentage +
        '% 100%)';

    return (
        <Panel className="min-h-[260px]">
            <PanelHeading
                icon={ChartNoAxesColumnIncreasing}
                title="Status data master"
                detail="Proporsi data yang berstatus aktif"
            />
            <div className="flex h-[182px] flex-col items-center justify-center px-5 pb-5">
                <div
                    className="relative grid size-[116px] place-items-center rounded-full p-[9px]"
                    style={{ background: ring }}
                    role="img"
                    aria-label={percentage + ' persen data berstatus aktif'}
                >
                    <div className="grid size-full place-items-center rounded-full bg-[#07132f]">
                        <div className="text-center">
                            <strong className="block text-[28px] leading-8 font-bold tracking-[-0.05em] text-white">
                                {percentage}%
                            </strong>
                            <span className="text-[10px] text-[#a0aec0]">
                                Aktif
                            </span>
                        </div>
                    </div>
                </div>
                <div className="mt-3 flex w-full items-center justify-between text-[11px]">
                    <span className="text-[#a0aec0]">Total data</span>
                    <strong className="font-semibold text-white tabular-nums">
                        {new Intl.NumberFormat('id-ID').format(total)}
                    </strong>
                </div>
            </div>
        </Panel>
    );
}

function SchoolProfilePanel({
    rows = [],
    schoolName,
    headmaster,
}: {
    rows?: ProfileRow[];
    schoolName: string;
    headmaster?: string | null;
}) {
    const details =
        rows.length > 0
            ? rows.slice(0, 5)
            : [
                  { label: 'Nama Sekolah', value: schoolName },
                  { label: 'Kepala Sekolah', value: headmaster ?? '-' },
              ];

    return (
        <Panel>
            <PanelHeading
                icon={School}
                title="Profil sekolah"
                detail={schoolName}
            />
            <dl className="grid gap-0 px-5 pb-4">
                {details.map((row) => (
                    <div
                        key={row.label}
                        className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-3 border-t border-white/[0.07] py-2.5 text-[11px]"
                    >
                        <dt className="flex min-w-0 items-center gap-1.5 text-[#8291b1]">
                            {row.label.toLowerCase().includes('alamat') ? (
                                <MapPin className="size-3 shrink-0" />
                            ) : (
                                <span className="size-3 shrink-0" />
                            )}
                            <span className="truncate">{row.label}</span>
                        </dt>
                        <dd className="min-w-0 text-right font-medium break-words text-[#e4ebfa]">
                            {row.value || '-'}
                        </dd>
                    </div>
                ))}
            </dl>
        </Panel>
    );
}

function AnnouncementPanel({
    announcement,
}: {
    announcement: AnnouncementCard | null | undefined;
}) {
    return (
        <Panel className="min-h-[260px]">
            <PanelHeading
                icon={Bell}
                title="Informasi sekolah"
                detail="Pengumuman terbaru untuk Anda"
                action={
                    <Link
                        href="/announcements"
                        className="rounded-lg p-1.5 text-[#8291b1] transition-colors hover:bg-white/5 hover:text-white"
                        aria-label="Lihat pengumuman"
                    >
                        <ArrowUpRight className="size-4" />
                    </Link>
                }
            />
            <div className="px-5 pb-5">
                {announcement ? (
                    <>
                        <span className="inline-flex rounded-full bg-[#0075ff]/15 px-2.5 py-1 text-[10px] font-semibold text-[#71baff]">
                            {announcement.audience}
                        </span>
                        <h3 className="mt-3 line-clamp-2 text-[15px] leading-5 font-semibold text-white">
                            {announcement.title}
                        </h3>
                        <p className="mt-2 line-clamp-3 text-[11px] leading-[1.65] text-[#a0aec0]">
                            {announcement.body}
                        </p>
                        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[#8190ae]">
                            <span className="inline-flex items-center gap-1.5">
                                <Clock3 className="size-3" />
                                {announcement.date ?? 'Tanggal tidak tersedia'}
                            </span>
                            {announcement.author && (
                                <span>· {announcement.author}</span>
                            )}
                        </div>
                    </>
                ) : (
                    <div className="flex min-h-[154px] flex-col items-center justify-center text-center">
                        <span className="grid size-10 place-items-center rounded-2xl bg-white/[0.05] text-[#8291b1]">
                            <Bell className="size-4" />
                        </span>
                        <p className="mt-3 text-[12px] font-medium text-white">
                            Belum ada pengumuman baru
                        </p>
                        <p className="mt-1 max-w-[220px] text-[10px] leading-4 text-[#8291b1]">
                            {announcement === undefined
                                ? 'Informasi akan tampil di sini saat tersedia untuk akun Anda.'
                                : 'Informasi sekolah akan tampil di sini saat diterbitkan.'}
                        </p>
                    </div>
                )}
            </div>
        </Panel>
    );
}

function DataSummaryPanel({ rows = [] }: { rows?: SummaryRow[] }) {
    const maxTotal = Math.max(...rows.map((row) => row.total), 1);

    return (
        <Panel className="min-h-[300px]">
            <PanelHeading
                icon={Activity}
                title="Ringkasan data master"
                detail="Jumlah data dan status aktif per kategori"
            />
            {rows.length === 0 ? (
                <p className="px-5 pb-5 text-[11px] text-[#a0aec0]">
                    Belum ada data untuk ditampilkan.
                </p>
            ) : (
                <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
                    {rows.map((row) => {
                        const activeRate =
                            row.total > 0
                                ? Math.round((row.active / row.total) * 100)
                                : 0;
                        const totalRate =
                            row.total > 0 ? (row.total / maxTotal) * 100 : 0;

                        return (
                            <div
                                key={row.label}
                                className="rounded-2xl border border-white/[0.06] bg-[#06102b]/55 p-3.5"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="truncate text-[11px] font-medium text-[#b4c0d8]">
                                            {row.label}
                                        </p>
                                        <p className="mt-1 text-[20px] leading-6 font-bold tracking-[-0.04em] text-white tabular-nums">
                                            {new Intl.NumberFormat(
                                                'id-ID',
                                            ).format(row.total)}
                                        </p>
                                    </div>
                                    <span className="rounded-full bg-[#01b574]/10 px-2 py-1 text-[9px] font-semibold text-[#35d7a0]">
                                        {activeRate}% aktif
                                    </span>
                                </div>
                                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                                    <div
                                        className="h-full rounded-full bg-gradient-to-r from-[#0075ff] to-[#39c9ff]"
                                        style={{ width: totalRate + '%' }}
                                        role="presentation"
                                    />
                                </div>
                                <p className="mt-2 text-[10px] text-[#7889aa]">
                                    {new Intl.NumberFormat('id-ID').format(
                                        row.active,
                                    )}{' '}
                                    aktif
                                    <span className="mx-1.5 text-white/20">
                                        /
                                    </span>
                                    {new Intl.NumberFormat('id-ID').format(
                                        row.inactive,
                                    )}{' '}
                                    nonaktif
                                </p>
                            </div>
                        );
                    })}
                </div>
            )}
        </Panel>
    );
}

function MajorSummaryPanel({ summary }: { summary?: MajorSummary }) {
    const maxCount = Math.max(
        ...(summary?.items.map((item) => item.count) ?? []),
        1,
    );

    return (
        <Panel>
            <PanelHeading
                icon={GraduationCap}
                title="Peserta didik per jurusan"
                detail={
                    summary
                        ? new Intl.NumberFormat('id-ID').format(summary.total) +
                          ' siswa · ' +
                          summary.majors +
                          ' jurusan'
                        : 'Ringkasan program keahlian'
                }
            />
            {!summary || summary.items.length === 0 ? (
                <p className="px-5 pb-5 text-[11px] text-[#a0aec0]">
                    Belum ada data peserta didik per jurusan.
                </p>
            ) : (
                <div className="grid gap-4 px-5 pb-5">
                    {summary.items.slice(0, 6).map((item) => (
                        <div key={item.name}>
                            <div className="mb-2 flex items-center justify-between gap-3 text-[11px]">
                                <span className="truncate text-[#c6d0e4]">
                                    {item.name}
                                </span>
                                <span className="shrink-0 font-semibold text-white tabular-nums">
                                    {new Intl.NumberFormat('id-ID').format(
                                        item.count,
                                    )}
                                </span>
                            </div>
                            <div
                                className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]"
                                role="progressbar"
                                aria-label={item.name}
                                aria-valuemin={0}
                                aria-valuemax={summary.total}
                                aria-valuenow={item.count}
                            >
                                <div
                                    className="h-full rounded-full bg-gradient-to-r from-[#0075ff] to-[#27b7ff]"
                                    style={{
                                        width:
                                            Math.min(
                                                (item.count / maxCount) * 100,
                                                100,
                                            ) + '%',
                                    }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </Panel>
    );
}

type DashboardLinkItem = { label: string; href: string; key: string };

function QuickLinksPanel({
    title,
    detail,
    items,
}: {
    title: string;
    detail: string;
    items: DashboardLinkItem[];
}) {
    return (
        <Panel>
            <PanelHeading icon={ShieldCheck} title={title} detail={detail} />
            {items.length === 0 ? (
                <p className="px-5 pb-5 text-[11px] leading-5 text-[#a0aec0]">
                    Belum ada pintasan yang tersedia untuk akun Anda.
                </p>
            ) : (
                <div className="px-3 pb-3">
                    {items.slice(0, 6).map((item) => {
                        const Icon =
                            iconMap[item.key] ??
                            quickLinkIcons[item.key] ??
                            ArrowUpRight;

                        return (
                            <Link
                                key={item.key}
                                href={item.href}
                                className="group flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#42a5ff]"
                            >
                                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#0075ff]/15 text-[#42a5ff] transition-colors group-hover:bg-[#0075ff] group-hover:text-white">
                                    <Icon className="size-4" />
                                </span>
                                <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-[#c7d1e5] group-hover:text-white">
                                    {item.label}
                                </span>
                                <ChevronRight className="size-3.5 shrink-0 text-[#667694] transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
                            </Link>
                        );
                    })}
                </div>
            )}
        </Panel>
    );
}

function ActivityPanel({ logs }: { logs: LogEntry[] }) {
    return (
        <Panel>
            <PanelHeading
                icon={ScrollText}
                title="Aktivitas terbaru"
                detail="Perubahan terakhir di sistem"
                action={
                    <Link
                        href="/logs"
                        className="rounded-lg p-1.5 text-[#8291b1] transition-colors hover:bg-white/5 hover:text-white"
                        aria-label="Lihat seluruh log aktivitas"
                    >
                        <ArrowUpRight className="size-4" />
                    </Link>
                }
            />
            {logs.length === 0 ? (
                <p className="px-5 pb-5 text-[11px] text-[#a0aec0]">
                    Belum ada aktivitas tercatat.
                </p>
            ) : (
                <div className="px-5 pb-3">
                    {logs.slice(0, 5).map((log) => (
                        <div
                            key={log.id}
                            className="relative flex gap-3 border-t border-white/[0.07] py-3 first:border-0"
                        >
                            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-[#0075ff] shadow-[0_0_12px_rgba(0,117,255,.5)]" />
                            <div className="min-w-0 flex-1">
                                <p className="line-clamp-2 text-[11px] leading-4 font-medium text-[#e3eafa]">
                                    {log.description}
                                </p>
                                <p className="mt-1 truncate text-[10px] text-[#8291b1]">
                                    {log.user}
                                    {log.module ? ' · ' + log.module : ''}
                                </p>
                            </div>
                            <time className="shrink-0 pt-0.5 text-[9px] text-[#71809f]">
                                {log.created_at}
                            </time>
                        </div>
                    ))}
                </div>
            )}
        </Panel>
    );
}

function AppInfoPanel({ rows = [] }: { rows?: AppInfoRow[] }) {
    return (
        <Panel>
            <PanelHeading
                icon={InfoIcon}
                title="Informasi aplikasi"
                detail="Status layanan sekolah"
            />
            <dl className="px-5 pb-4">
                {rows.slice(0, 4).map((row) => (
                    <div
                        key={row.label}
                        className="flex items-center justify-between gap-3 border-t border-white/[0.07] py-2.5 text-[10px]"
                    >
                        <dt className="text-[#8291b1]">{row.label}</dt>
                        <dd className="text-right font-medium text-[#dce5f6]">
                            {row.value}
                        </dd>
                    </div>
                ))}
                {rows.length === 0 && (
                    <p className="border-t border-white/[0.07] pt-3 text-[11px] text-[#a0aec0]">
                        Informasi belum tersedia.
                    </p>
                )}
            </dl>
        </Panel>
    );
}

function MasterCountsPanel({ masters }: { masters: MasterCounts }) {
    const rows = [
        ['Peserta didik', masters.students, UserRound],
        ['Guru', masters.teachers, GraduationCap],
        ['Tenaga kependidikan', masters.staff, UserCog],
        ['Wali murid', masters.guardians, Users],
        ['Mata pelajaran', masters.subjects, BookOpen],
    ] as const;

    return (
        <Panel>
            <PanelHeading
                icon={Building2}
                title="Data sekolah"
                detail="Total entitas yang tercatat"
            />
            <div className="grid grid-cols-2 gap-2 px-4 pb-4 sm:grid-cols-3 xl:grid-cols-5">
                {rows.map(([label, value, Icon]) => (
                    <div
                        key={label}
                        className="rounded-2xl border border-white/[0.06] bg-[#06102b]/55 p-3"
                    >
                        <Icon className="size-4 text-[#42a5ff]" />
                        <p className="mt-3 text-[19px] leading-5 font-bold tracking-[-0.04em] text-white tabular-nums">
                            {new Intl.NumberFormat('id-ID').format(value)}
                        </p>
                        <p className="mt-1 text-[10px] leading-4 text-[#8291b1]">
                            {label}
                        </p>
                    </div>
                ))}
            </div>
        </Panel>
    );
}

function AdminDashboard(props: PageProps & { user?: { name: string } }) {
    const schoolName = props.school?.school_name ?? 'SMKS As Syifa Kisaran';
    const metricStats: Stat[] = props.adminStats?.length
        ? props.adminStats
        : props.stats;
    const action = props.quickLinks?.[0]
        ? {
              label: props.quickLinks[0].label,
              href: props.quickLinks[0].href,
          }
        : null;

    return (
        <div className="siakad-dashboard-page flex flex-col gap-4 px-4 py-5 sm:px-5 lg:gap-5 lg:px-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="text-[10px] font-semibold tracking-[0.14em] text-[#42a5ff] uppercase">
                        School management system
                    </p>
                    <h2 className="mt-1 text-[20px] leading-6 font-semibold tracking-[-0.035em] text-white">
                        Ringkasan sekolah
                    </h2>
                </div>
                <AcademicYearPill academicYear={props.academicYear} />
            </div>

            {metricStats.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                    {metricStats.map((stat) => (
                        <MetricCard key={stat.label} stat={stat} />
                    ))}
                </div>
            )}

            <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-[1.4fr_0.78fr_1.12fr]">
                <WelcomePanel
                    name={props.user?.name ?? 'Pengguna'}
                    schoolName={schoolName}
                    academicYear={props.academicYear}
                    roleLabels={props.roleLabels ?? []}
                    action={action}
                />
                <MasterHealthPanel dataSummary={props.dataSummary} />
                <AnnouncementPanel announcement={props.latestAnnouncement} />
            </div>

            <div className="grid gap-4 xl:grid-cols-[1.65fr_1fr]">
                <DataSummaryPanel rows={props.dataSummary} />
                <QuickLinksPanel
                    title="Akses cepat"
                    detail="Menu yang tersedia untuk akun Anda"
                    items={(props.quickLinks ?? []).map((item) => ({
                        label: item.label,
                        href: item.href,
                        key: item.key,
                    }))}
                />
            </div>

            <div className="grid gap-4 xl:grid-cols-[1.65fr_1fr]">
                <MajorSummaryPanel summary={props.majorSummary} />
                <div className="grid content-start gap-4">
                    <SchoolProfilePanel
                        rows={props.schoolProfile}
                        schoolName={schoolName}
                        headmaster={props.school?.headmaster}
                    />
                    {props.recentLogs !== undefined && (
                        <ActivityPanel logs={props.recentLogs} />
                    )}
                    <AppInfoPanel rows={props.appInfo} />
                </div>
            </div>

            <DashboardFooter schoolName={schoolName} />
        </div>
    );
}

function SimpleDashboard(props: PageProps & { user?: { name: string } }) {
    const schoolName = props.school?.school_name ?? 'SMKS As Syifa Kisaran';
    const quickActions = props.quickLinks?.length
        ? props.quickLinks
        : (props.quickActions ?? []).map((action, index) => ({
              label: action.title,
              href: action.href,
              key: 'action-' + index,
          }));
    const action = props.quickActions?.[0]
        ? {
              label: props.quickActions[0].title,
              href: props.quickActions[0].href,
          }
        : null;
    const fallbackStats: Stat[] = (props.appInfo ?? [])
        .filter((row) =>
            ['Tahun Ajaran', 'Semester', 'Status Sistem', 'Modul'].includes(
                row.label,
            ),
        )
        .map((row) => ({
            label: row.label,
            value: row.value,
            key:
                row.label === 'Tahun Ajaran'
                    ? 'school-year'
                    : row.label === 'Semester'
                      ? 'semester'
                      : row.label === 'Status Sistem'
                        ? 'system'
                        : 'module',
        }));
    const metricStats = props.stats.length > 0 ? props.stats : fallbackStats;

    return (
        <div className="siakad-dashboard-page flex flex-col gap-4 px-4 py-5 sm:px-5 lg:gap-5 lg:px-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="text-[10px] font-semibold tracking-[0.14em] text-[#42a5ff] uppercase">
                        School management system
                    </p>
                    <h2 className="mt-1 text-[20px] leading-6 font-semibold tracking-[-0.035em] text-white">
                        Ringkasan hari ini
                    </h2>
                </div>
            </div>

            {metricStats.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                    {metricStats.slice(0, 4).map((stat) => (
                        <MetricCard key={stat.label} stat={stat} />
                    ))}
                </div>
            )}

            <div className="grid gap-4 xl:grid-cols-[1.65fr_1fr]">
                <WelcomePanel
                    name={props.user?.name ?? 'Pengguna'}
                    schoolName={schoolName}
                    academicYear={props.academicYear}
                    roleLabels={props.roleLabels ?? []}
                    action={action}
                />
                <QuickLinksPanel
                    title="Akses cepat"
                    detail="Pintasan yang dapat Anda gunakan"
                    items={quickActions}
                />
            </div>

            {props.masters && <MasterCountsPanel masters={props.masters} />}

            <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
                {props.recentLogs !== undefined && (
                    <ActivityPanel logs={props.recentLogs} />
                )}
                <div className="grid content-start gap-4 sm:grid-cols-2 xl:grid-cols-1">
                    <SchoolProfilePanel
                        schoolName={schoolName}
                        headmaster={props.school?.headmaster}
                    />
                    <AppInfoPanel rows={props.appInfo} />
                </div>
            </div>

            <DashboardFooter schoolName={schoolName} />
        </div>
    );
}

function DashboardFooter({ schoolName }: { schoolName: string }) {
    return (
        <footer className="flex flex-col justify-between gap-2 border-t border-white/10 py-4 text-[10px] text-[#8291b1] sm:flex-row sm:items-center">
            <span>© {new Date().getFullYear()} AS SYIFA SCHOOL SYSTEM</span>
            <span>{schoolName} · Sistem Informasi Sekolah</span>
        </footer>
    );
}

function InfoIcon({ className }: { className?: string }) {
    return <CircleHelp className={className} />;
}

export default function Dashboard() {
    const { auth, ...props } = usePage<PageProps>().props;
    const user = auth?.user;

    return (
        <>
            <Head title="Dashboard" />
            {props.canSeeMasters ? (
                <AdminDashboard {...props} user={user} />
            ) : (
                <SimpleDashboard {...props} user={user} />
            )}
        </>
    );
}

Dashboard.layout = (page: ReactNode) => (
    <SiakadDashboardLayout title="Dashboard" section="Halaman / Dashboard">
        {page}
    </SiakadDashboardLayout>
);
