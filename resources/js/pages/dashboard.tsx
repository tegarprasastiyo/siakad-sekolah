import { Head, Link, usePage } from '@inertiajs/react';
import type { ComponentType } from 'react';
import {
    ArrowUpRight,
    Bell,
    BookOpen,
    Building2,
    ChevronRight,
    GraduationCap,
    LayoutGrid,
    School,
    UserCog,
    UserRound,
    Users,
} from 'lucide-react';
import { iconMap } from '@/components/app-sidebar';
import Heading from '@/components/heading';
import StatCard from '@/components/stat-card';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { dashboard } from '@/routes';

type Stat = { label: string; value: number | string; key?: string };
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
    auth?: { user?: { name: string } | null };
    canSeeMasters?: boolean;
    stats: Stat[];
    adminStats?: Stat[];
    schoolProfile?: ProfileRow[];
    dataSummary?: SummaryRow[];
    majorSummary?: MajorSummary;
    latestAnnouncement?: AnnouncementCard | null;
    quickLinks?: QuickLink[];
    roleLabels: string[];
    academicYear: { name: string; semester: string } | null;
    quickActions: QuickAction[];
    recentLogs?: LogEntry[];
    masters?: MasterCounts;
    school?: { school_name: string; headmaster: string | null };
};

type Icon = ComponentType<{ className?: string }>;

const statIcons: Record<string, Icon> = {
    students: UserRound,
    teachers: GraduationCap,
    staff: UserCog,
    classes: School,
    majors: Building2,
    users: Users,
    studyGroups: LayoutGrid,
    subjects: BookOpen,
};

const number = (value: number) => new Intl.NumberFormat('id-ID').format(value);

const capitalize = (value: string) =>
    value.charAt(0).toUpperCase() + value.slice(1);

function EmptyText({ children }: { children: string }) {
    return <p className="text-sm text-muted-foreground">{children}</p>;
}

function Bar({
    value,
    max,
    label,
}: {
    value: number;
    max: number;
    label: string;
}) {
    const width = max > 0 ? Math.min((value / max) * 100, 100) : 0;

    return (
        <div
            className="h-2 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={max}
            aria-valuenow={value}
        >
            <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${width}%` }}
            />
        </div>
    );
}

function QuickLinksCard({ items }: { items: QuickLink[] }) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base">Akses cepat</CardTitle>
                <CardDescription>
                    Menu utama yang tersedia untuk akun Anda.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {items.length === 0 ? (
                    <EmptyText>
                        Belum ada pintasan yang tersedia untuk akun Anda.
                    </EmptyText>
                ) : (
                    <ul className="divide-y">
                        {items.slice(0, 6).map((item) => {
                            const ItemIcon =
                                iconMap[item.key] ??
                                iconMap[item.key.split('-')[0]] ??
                                ArrowUpRight;

                            return (
                                <li key={item.key}>
                                    <Link
                                        href={item.href}
                                        className="group flex items-center gap-3 py-2.5 text-sm hover:text-primary"
                                    >
                                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                            <ItemIcon className="size-4" />
                                        </span>
                                        <span className="flex-1 truncate font-medium">
                                            {item.label}
                                        </span>
                                        <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}

function AnnouncementCardView({
    announcement,
}: {
    announcement: AnnouncementCard | null;
}) {
    return (
        <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
                <div>
                    <CardTitle className="text-base">
                        Pengumuman terbaru
                    </CardTitle>
                    <CardDescription>
                        Informasi sekolah untuk Anda.
                    </CardDescription>
                </div>
                <Link
                    href="/announcements"
                    className="text-sm font-medium text-primary hover:underline"
                >
                    Semua
                </Link>
            </CardHeader>
            <CardContent>
                {announcement ? (
                    <div className="space-y-2">
                        <Badge variant="secondary">
                            {announcement.audience}
                        </Badge>
                        <h3 className="font-medium">{announcement.title}</h3>
                        <p className="line-clamp-3 text-sm text-muted-foreground">
                            {announcement.body}
                        </p>
                        <p className="text-xs text-muted-foreground">
                            {announcement.date ?? 'Tanggal tidak tersedia'}
                            {announcement.author
                                ? ` · ${announcement.author}`
                                : ''}
                        </p>
                    </div>
                ) : (
                    <EmptyText>Belum ada pengumuman baru.</EmptyText>
                )}
            </CardContent>
        </Card>
    );
}

function DataSummaryCard({ rows }: { rows: SummaryRow[] }) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base">
                    Ringkasan data master
                </CardTitle>
                <CardDescription>
                    Jumlah data dan status aktif per kategori.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {rows.length === 0 ? (
                    <EmptyText>Belum ada data untuk ditampilkan.</EmptyText>
                ) : (
                    <ul className="space-y-4">
                        {rows.map((row) => (
                            <li key={row.label} className="space-y-1.5">
                                <div className="flex items-center justify-between gap-3 text-sm">
                                    <span className="font-medium">
                                        {row.label}
                                    </span>
                                    <span className="text-muted-foreground tabular-nums">
                                        {number(row.active)} aktif dari{' '}
                                        {number(row.total)}
                                    </span>
                                </div>
                                <Bar
                                    value={row.active}
                                    max={row.total}
                                    label={`${row.label} aktif`}
                                />
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}

function MajorSummaryCard({ summary }: { summary?: MajorSummary }) {
    const maxCount = Math.max(
        ...(summary?.items.map((item) => item.count) ?? []),
        1,
    );

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base">
                    Peserta didik per jurusan
                </CardTitle>
                <CardDescription>
                    {summary
                        ? `${number(summary.total)} siswa · ${summary.majors} jurusan`
                        : 'Ringkasan program keahlian.'}
                </CardDescription>
            </CardHeader>
            <CardContent>
                {!summary || summary.items.length === 0 ? (
                    <EmptyText>
                        Belum ada data peserta didik per jurusan.
                    </EmptyText>
                ) : (
                    <ul className="space-y-4">
                        {summary.items.map((item) => (
                            <li key={item.name} className="space-y-1.5">
                                <div className="flex items-center justify-between gap-3 text-sm">
                                    <span className="truncate">
                                        {item.name}
                                    </span>
                                    <span className="font-medium tabular-nums">
                                        {number(item.count)}
                                    </span>
                                </div>
                                <Bar
                                    value={item.count}
                                    max={maxCount}
                                    label={item.name}
                                />
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}

function DetailListCard({
    title,
    description,
    rows,
}: {
    title: string;
    description?: string;
    rows: { label: string; value: string }[];
}) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base">{title}</CardTitle>
                {description && (
                    <CardDescription>{description}</CardDescription>
                )}
            </CardHeader>
            <CardContent>
                {rows.length === 0 ? (
                    <EmptyText>Informasi belum tersedia.</EmptyText>
                ) : (
                    <dl className="divide-y text-sm">
                        {rows.map((row) => (
                            <div
                                key={row.label}
                                className="flex items-start justify-between gap-4 py-2"
                            >
                                <dt className="text-muted-foreground">
                                    {row.label}
                                </dt>
                                <dd className="text-right font-medium break-words">
                                    {row.value || '-'}
                                </dd>
                            </div>
                        ))}
                    </dl>
                )}
            </CardContent>
        </Card>
    );
}

function ActivityCard({ logs }: { logs: LogEntry[] }) {
    return (
        <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
                <div>
                    <CardTitle className="text-base">
                        Aktivitas terbaru
                    </CardTitle>
                    <CardDescription>
                        Perubahan terakhir di sistem.
                    </CardDescription>
                </div>
                <Link
                    href="/logs"
                    className="text-sm font-medium text-primary hover:underline"
                >
                    Semua
                </Link>
            </CardHeader>
            <CardContent>
                {logs.length === 0 ? (
                    <EmptyText>Belum ada aktivitas tercatat.</EmptyText>
                ) : (
                    <ul className="divide-y">
                        {logs.slice(0, 5).map((log) => (
                            <li
                                key={log.id}
                                className="flex items-start justify-between gap-3 py-2 text-sm"
                            >
                                <div className="min-w-0">
                                    <div className="line-clamp-2">
                                        {log.description}
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                        {log.user}
                                        {log.module ? ` · ${log.module}` : ''}
                                    </div>
                                </div>
                                <time className="shrink-0 text-xs text-muted-foreground">
                                    {log.created_at}
                                </time>
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}

export default function Dashboard() {
    const { auth, ...props } = usePage<PageProps>().props;
    const name = auth?.user?.name ?? 'Pengguna';
    const schoolName = props.school?.school_name ?? 'SMKS As Syifa Kisaran';
    const yearText = props.academicYear
        ? `Tahun ajaran ${props.academicYear.name} · Semester ${capitalize(props.academicYear.semester)}`
        : 'Tahun ajaran belum diatur';

    const stats = props.adminStats?.length ? props.adminStats : props.stats;

    const quickLinks = props.quickLinks?.length
        ? props.quickLinks
        : props.quickActions.map((action, index) => ({
              label: action.title,
              href: action.href,
              key: `action-${index}`,
          }));

    const masterRows = props.masters
        ? [
              { label: 'Peserta didik', value: number(props.masters.students) },
              { label: 'Guru', value: number(props.masters.teachers) },
              {
                  label: 'Tenaga kependidikan',
                  value: number(props.masters.staff),
              },
              { label: 'Wali murid', value: number(props.masters.guardians) },
              {
                  label: 'Mata pelajaran',
                  value: number(props.masters.subjects),
              },
          ]
        : null;

    const profileRows =
        props.schoolProfile && props.schoolProfile.length > 0
            ? props.schoolProfile
            : [
                  { label: 'Nama Sekolah', value: schoolName },
                  {
                      label: 'Kepala Sekolah',
                      value: props.school?.headmaster ?? '-',
                  },
              ];

    const bottomCards = [
        props.recentLogs !== undefined && (
            <ActivityCard key="logs" logs={props.recentLogs} />
        ),
        masterRows && !props.canSeeMasters && (
            <DetailListCard
                key="masters"
                title="Data sekolah"
                description="Total entitas yang tercatat."
                rows={masterRows}
            />
        ),
        props.latestAnnouncement !== undefined && (
            <DetailListCard
                key="profile"
                title="Profil sekolah"
                description={schoolName}
                rows={profileRows}
            />
        ),
    ].filter(Boolean);

    return (
        <>
            <Head title="Dashboard" />
            <div className="flex flex-col gap-4 p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                    <Heading
                        variant="small"
                        title={`Selamat datang, ${name}`}
                        description={`${schoolName} · ${yearText}`}
                    />
                    {props.roleLabels.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                            {props.roleLabels.slice(0, 3).map((label) => (
                                <Badge key={label} variant="secondary">
                                    {label}
                                </Badge>
                            ))}
                        </div>
                    )}
                </div>

                {stats.length > 0 && (
                    <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-5">
                        {stats.map((stat) => (
                            <StatCard
                                key={stat.label}
                                icon={statIcons[stat.key ?? ''] ?? LayoutGrid}
                                label={stat.label}
                                value={
                                    typeof stat.value === 'number'
                                        ? number(stat.value)
                                        : stat.value
                                }
                            />
                        ))}
                    </div>
                )}

                <div className="grid gap-4 lg:grid-cols-2">
                    <QuickLinksCard items={quickLinks} />
                    {props.latestAnnouncement !== undefined ? (
                        <AnnouncementCardView
                            announcement={props.latestAnnouncement}
                        />
                    ) : (
                        <DetailListCard
                            title="Profil sekolah"
                            description={schoolName}
                            rows={profileRows}
                        />
                    )}
                </div>

                {props.canSeeMasters && (
                    <div className="grid gap-4 lg:grid-cols-2">
                        <DataSummaryCard rows={props.dataSummary ?? []} />
                        <MajorSummaryCard summary={props.majorSummary} />
                    </div>
                )}

                {bottomCards.length > 0 && (
                    <div
                        className={
                            bottomCards.length > 1
                                ? 'grid items-start gap-4 lg:grid-cols-2'
                                : 'grid gap-4'
                        }
                    >
                        {bottomCards}
                    </div>
                )}
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Dashboard', href: dashboard().url }],
};
