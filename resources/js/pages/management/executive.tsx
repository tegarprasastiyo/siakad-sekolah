import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    BookOpenCheck,
    CalendarCheck,
    TriangleAlert,
    Users,
    Wallet,
} from 'lucide-react';
import { formatDate, rupiah } from '@/components/finance/format';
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
import { cn } from '@/lib/utils';

type Rate = number | null;

type Props = {
    generated_at: string;
    trend: {
        weeks: string[];
        majors: { major: string; rates: Rate[] }[];
        school: Rate[];
    };
    early_warning: {
        students: number;
        at_risk: number;
        absence: number;
        academic: number;
        both: number;
        thresholds: { absence: number; below_kkm: number };
        classes: { class_name: string; students: number; at_risk: number }[];
        top: {
            id: number;
            name: string;
            nis: string;
            class_name: string;
            reasons: string[];
        }[];
    };
    teachers: {
        from: string;
        to: string;
        working_days: number;
        presence_in_use: boolean;
        journal_rate: Rate;
        presence_rate: Rate;
        rows: {
            id: number;
            name: string;
            sessions: number;
            journals: number;
            journal_rate: Rate;
            present: number;
            excused: number;
            presence_rate: Rate;
        }[];
    };
    finance: {
        outstanding: number;
        overdue: number;
        overdue_students: number;
        collected_this_month: number;
        pending_verification: number;
        collection_rate: Rate;
        months: { month: string; total: number }[];
    } | null;
};

/** Di bawah ambang ini sebuah angka kinerja ditandai perlu perhatian. */
const ATTENTION_BELOW = 75;

const percent = (value: Rate) => (value === null ? '—' : `${value}%`);

const weekLabel = (iso: string) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
    });

const monthLabel = (ym: string) =>
    new Date(`${ym}-01T00:00:00`).toLocaleDateString('id-ID', {
        month: 'short',
    });

/** Satu rona, makin pekat makin tinggi kehadirannya; angka selalu tertulis. */
function rateTint(rate: Rate): string {
    if (rate === null) return 'text-muted-foreground';
    if (rate >= 95) return 'bg-primary text-primary-foreground';
    if (rate >= 90) return 'bg-primary/60 text-primary-foreground';
    if (rate >= 80) return 'bg-primary/30 text-foreground';
    return 'bg-primary/10 text-foreground';
}

function RateCell({ rate, title }: { rate: Rate; title: string }) {
    return (
        <td className="p-0.5">
            <div
                title={title}
                className={cn(
                    'rounded-sm px-2 py-1.5 text-center text-xs font-medium tabular-nums',
                    rateTint(rate),
                )}
            >
                {percent(rate)}
            </div>
        </td>
    );
}

function Attention({ rate }: { rate: Rate }) {
    if (rate === null) return <span className="text-muted-foreground">—</span>;

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 tabular-nums',
                rate < ATTENTION_BELOW &&
                    'font-medium text-red-600 dark:text-red-400',
            )}
        >
            {rate < ATTENTION_BELOW && (
                <TriangleAlert
                    className="size-3.5"
                    aria-label="Perlu perhatian"
                />
            )}
            {rate}%
        </span>
    );
}

export default function ExecutiveDashboard({
    generated_at,
    trend,
    early_warning: warning,
    teachers,
    finance,
}: Props) {
    const lastWeek = trend.school.at(-1) ?? null;
    const previousWeek = trend.school.at(-2) ?? null;
    const maxMonth = Math.max(
        1,
        ...(finance?.months.map((m) => m.total) ?? []),
    );

    return (
        <>
            <Head title="Dashboard Eksekutif" />
            <div className="space-y-6 p-4 sm:p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <Heading
                        variant="small"
                        title="Dashboard Eksekutif"
                        description={`Ringkasan kehadiran, siswa berisiko, kinerja guru${finance ? ', dan keuangan' : ''}. Diperbarui ${new Date(generated_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}.`}
                    />
                    <Link
                        href="/reports/management"
                        className="text-sm font-medium text-primary hover:underline"
                    >
                        Laporan manajemen lengkap
                    </Link>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        icon={CalendarCheck}
                        label="Kehadiran siswa minggu ini"
                        value={percent(lastWeek)}
                        hint={
                            previousWeek !== null
                                ? `Minggu lalu ${previousWeek}%`
                                : undefined
                        }
                    />
                    <StatCard
                        icon={AlertTriangle}
                        label="Siswa berisiko"
                        value={warning.at_risk}
                        hint={`dari ${warning.students} siswa aktif`}
                    />
                    <StatCard
                        icon={BookOpenCheck}
                        label="Kelengkapan jurnal guru"
                        value={percent(teachers.journal_rate)}
                        hint="30 hari terakhir"
                    />
                    {finance ? (
                        <StatCard
                            icon={Wallet}
                            label="Tunggakan jatuh tempo"
                            value={rupiah(finance.overdue)}
                            hint={`${finance.overdue_students} siswa`}
                        />
                    ) : (
                        <StatCard
                            icon={Users}
                            label="Kehadiran guru"
                            value={percent(teachers.presence_rate)}
                            hint={`${teachers.working_days} hari kerja`}
                        />
                    )}
                </div>

                <Card>
                    <CardHeader>
                        <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                            LM-01
                        </div>
                        <CardTitle className="mt-1 text-xl">
                            Tren kehadiran mingguan per jurusan
                        </CardTitle>
                        <CardDescription>
                            Persentase siswa hadir dari presensi harian yang
                            tercatat, {trend.weeks.length} minggu terakhir.
                            Makin pekat makin tinggi.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="overflow-x-auto">
                        {trend.majors.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Belum ada presensi pada rentang ini.
                            </p>
                        ) : (
                            <table className="w-full min-w-[640px] border-separate border-spacing-0 text-sm">
                                <thead>
                                    <tr>
                                        <th className="py-2 pr-3 text-left font-medium text-muted-foreground">
                                            Jurusan
                                        </th>
                                        {trend.weeks.map((week) => (
                                            <th
                                                key={week}
                                                className="px-0.5 py-2 text-center text-xs font-medium whitespace-nowrap text-muted-foreground"
                                            >
                                                {weekLabel(week)}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {trend.majors.map((row) => (
                                        <tr key={row.major}>
                                            <th className="py-0.5 pr-3 text-left font-normal whitespace-nowrap">
                                                {row.major}
                                            </th>
                                            {row.rates.map((rate, index) => (
                                                <RateCell
                                                    key={trend.weeks[index]}
                                                    rate={rate}
                                                    title={`${row.major}, minggu ${weekLabel(trend.weeks[index])}: ${percent(rate)} hadir`}
                                                />
                                            ))}
                                        </tr>
                                    ))}
                                    <tr>
                                        <th className="border-t pt-1.5 pr-3 text-left font-semibold">
                                            Sekolah
                                        </th>
                                        {trend.school.map((rate, index) => (
                                            <RateCell
                                                key={trend.weeks[index]}
                                                rate={rate}
                                                title={`Seluruh sekolah, minggu ${weekLabel(trend.weeks[index])}: ${percent(rate)} hadir`}
                                            />
                                        ))}
                                    </tr>
                                </tbody>
                            </table>
                        )}
                    </CardContent>
                </Card>

                <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                    <Card>
                        <CardHeader>
                            <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                LM-02 · Peringatan dini
                            </div>
                            <CardTitle className="mt-1 text-xl">
                                {warning.at_risk} siswa berisiko
                            </CardTitle>
                            <CardDescription>
                                Alpa {warning.thresholds.absence} hari atau
                                lebih dalam 30 hari, atau{' '}
                                {warning.thresholds.below_kkm} mapel atau lebih
                                di bawah KKM. Kriteria sama dengan rekap wali
                                kelas.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-5">
                            <dl className="grid grid-cols-3 gap-3 text-center">
                                {[
                                    ['Kehadiran', warning.absence],
                                    ['Akademik', warning.academic],
                                    ['Keduanya', warning.both],
                                ].map(([label, value]) => (
                                    <div
                                        key={label}
                                        className="rounded-lg border p-3"
                                    >
                                        <dt className="text-xs text-muted-foreground">
                                            {label}
                                        </dt>
                                        <dd className="mt-1 text-xl font-semibold tabular-nums">
                                            {value}
                                        </dd>
                                    </div>
                                ))}
                            </dl>

                            {warning.classes.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    Tidak ada kelas dengan siswa berisiko.
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    <h3 className="text-sm font-medium">
                                        Kelas yang perlu perhatian
                                    </h3>
                                    {warning.classes.slice(0, 8).map((row) => {
                                        const share =
                                            (row.at_risk /
                                                Math.max(1, row.students)) *
                                            100;
                                        return (
                                            <div key={row.class_name}>
                                                <div className="mb-1 flex justify-between gap-3 text-sm">
                                                    <span>
                                                        {row.class_name}
                                                    </span>
                                                    <span className="tabular-nums">
                                                        {row.at_risk}
                                                        <span className="text-muted-foreground">
                                                            {' '}
                                                            / {row.students}
                                                        </span>
                                                    </span>
                                                </div>
                                                <div className="h-2 overflow-hidden rounded-full bg-muted">
                                                    <div
                                                        className="h-full rounded-full bg-primary"
                                                        style={{
                                                            width: `${share}%`,
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                Prioritas pendampingan
                            </div>
                            <CardTitle className="mt-1 text-xl">
                                Siswa dengan risiko terbanyak
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            {warning.top.length === 0 ? (
                                <p className="px-6 pb-6 text-sm text-muted-foreground">
                                    Tidak ada siswa yang memenuhi kriteria.
                                </p>
                            ) : (
                                <ul className="divide-y border-t">
                                    {warning.top.map((student) => (
                                        <li
                                            key={student.id}
                                            className="flex flex-wrap items-start justify-between gap-2 px-6 py-2.5 text-sm"
                                        >
                                            <div>
                                                <div className="font-medium">
                                                    {student.name}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {student.class_name} ·{' '}
                                                    {student.nis}
                                                </div>
                                            </div>
                                            <div className="flex flex-wrap justify-end gap-1">
                                                {student.reasons.map(
                                                    (reason) => (
                                                        <Badge
                                                            key={reason}
                                                            variant="outline"
                                                        >
                                                            {reason}
                                                        </Badge>
                                                    ),
                                                )}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                            LM-03
                        </div>
                        <CardTitle className="mt-1 text-xl">
                            Rekap kinerja guru
                        </CardTitle>
                        <CardDescription>
                            {formatDate(teachers.from)} –{' '}
                            {formatDate(teachers.to)}. Jurnal dibandingkan
                            dengan sesi terjadwal;{' '}
                            {teachers.presence_in_use
                                ? `kehadiran dari presensi GTK terhadap ${teachers.working_days} hari kerja.`
                                : 'presensi GTK belum dipakai pada rentang ini, jadi kolom kehadiran kosong.'}{' '}
                            Di bawah {ATTENTION_BELOW}% ditandai.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="overflow-x-auto p-0">
                        {teachers.rows.length === 0 ? (
                            <p className="px-6 pb-6 text-sm text-muted-foreground">
                                Belum ada jadwal mengajar atau presensi GTK pada
                                rentang ini.
                            </p>
                        ) : (
                            <table className="w-full min-w-[560px] text-sm">
                                <thead className="border-y bg-muted/40 text-left text-xs text-muted-foreground">
                                    <tr>
                                        <th className="px-6 py-2 font-medium">
                                            Guru
                                        </th>
                                        <th className="px-3 py-2 font-medium">
                                            Jurnal / sesi
                                        </th>
                                        <th className="px-3 py-2 font-medium">
                                            Kelengkapan jurnal
                                        </th>
                                        <th className="px-3 py-2 font-medium">
                                            Hadir / izin
                                        </th>
                                        <th className="px-6 py-2 font-medium">
                                            Kehadiran
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {teachers.rows.map((row) => (
                                        <tr key={row.id}>
                                            <td className="px-6 py-2 font-medium">
                                                {row.name}
                                            </td>
                                            <td className="px-3 py-2 tabular-nums">
                                                {row.sessions > 0
                                                    ? `${row.journals} / ${row.sessions}`
                                                    : '—'}
                                            </td>
                                            <td className="px-3 py-2">
                                                <Attention
                                                    rate={row.journal_rate}
                                                />
                                            </td>
                                            <td className="px-3 py-2 tabular-nums">
                                                {row.presence_rate !== null
                                                    ? `${row.present} / ${row.excused}`
                                                    : '—'}
                                            </td>
                                            <td className="px-6 py-2">
                                                <Attention
                                                    rate={row.presence_rate}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </CardContent>
                </Card>

                {finance && (
                    <Card>
                        <CardHeader className="flex flex-col gap-2 space-y-0 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                                <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                    LM-04
                                </div>
                                <CardTitle className="mt-1 text-xl">
                                    Ringkasan keuangan
                                </CardTitle>
                            </div>
                            <Link
                                href="/keuangan/laporan"
                                className="text-sm font-medium text-primary hover:underline"
                            >
                                Laporan keuangan
                            </Link>
                        </CardHeader>
                        <CardContent className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                            <dl className="grid grid-cols-2 gap-3">
                                {[
                                    [
                                        'Sisa tagihan',
                                        rupiah(finance.outstanding),
                                    ],
                                    [
                                        'Diterima bulan ini',
                                        rupiah(finance.collected_this_month),
                                    ],
                                    [
                                        'Tingkat pelunasan',
                                        percent(finance.collection_rate),
                                    ],
                                    [
                                        'Bukti menunggu verifikasi',
                                        String(finance.pending_verification),
                                    ],
                                ].map(([label, value]) => (
                                    <div
                                        key={label}
                                        className="rounded-lg border p-3"
                                    >
                                        <dt className="text-xs text-muted-foreground">
                                            {label}
                                        </dt>
                                        <dd className="mt-1 font-semibold tabular-nums">
                                            {value}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                            <div>
                                <h3 className="text-sm font-medium">
                                    Penerimaan 6 bulan terakhir
                                </h3>
                                <div className="mt-3 flex h-36 items-end gap-2 border-b">
                                    {finance.months.map((month) => (
                                        <div
                                            key={month.month}
                                            className="flex h-full flex-1 items-end"
                                            title={`${monthLabel(month.month)}: ${rupiah(month.total)}`}
                                        >
                                            <div
                                                className="w-full rounded-t bg-primary"
                                                style={{
                                                    height: `${(month.total / maxMonth) * 100}%`,
                                                    minHeight:
                                                        month.total > 0 ? 2 : 0,
                                                }}
                                            />
                                        </div>
                                    ))}
                                </div>
                                <div className="mt-1 flex gap-2">
                                    {finance.months.map((month) => (
                                        <div
                                            key={month.month}
                                            className="flex-1 text-center text-xs text-muted-foreground"
                                        >
                                            {monthLabel(month.month)}
                                        </div>
                                    ))}
                                </div>
                                <p className="mt-2 text-xs text-muted-foreground">
                                    Tertinggi{' '}
                                    {rupiah(
                                        Math.max(
                                            0,
                                            ...finance.months.map(
                                                (m) => m.total,
                                            ),
                                        ),
                                    )}
                                    . Arahkan kursor ke batang untuk nilainya.
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </>
    );
}

ExecutiveDashboard.layout = {
    breadcrumbs: [{ title: 'Dashboard Eksekutif', href: '/reports/eksekutif' }],
};
