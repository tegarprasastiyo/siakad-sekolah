import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    CalendarCheck,
    HandCoins,
    ListChecks,
    Trophy,
    Users,
} from 'lucide-react';
import StatCard from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { useCan } from '@/hooks/use-can';

type StudentRow = {
    id: number;
    name: string | null;
    nis: string | null;
    class_name: string | null;
    alpha: number;
    points: number;
};

type ClassRow = {
    id: number;
    name: string;
    students: number;
    attendance_rate: number | null;
    alpha: number;
    discipline: number;
    achievements: number;
};

type Props = {
    activeYear: string | null;
    period: { from: string; to: string };
    alphaWarning: number;
    stats: {
        active_students: number;
        attendance: {
            hadir: number;
            sakit: number;
            izin: number;
            alpha: number;
        };
        discipline_records: number;
        discipline_students: number;
        ekskul_participants: number;
        achievements: number;
        scholarships_active: number;
        scholarships_proposed: number;
    };
    achievementLevels: { key: string; label: string; total: number }[];
    warnings: StudentRow[];
    topPoints: StudentRow[];
    classes: ClassRow[];
};

const formatDate = (value: string) =>
    new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
    });

const percent = (part: number, whole: number) =>
    whole > 0 ? `${Math.round((part / whole) * 1000) / 10}%` : '—';

function StudentList({
    rows,
    empty,
    metric,
}: {
    rows: StudentRow[];
    empty: string;
    metric: (row: StudentRow) => string;
}) {
    if (rows.length === 0) {
        return <p className="text-sm text-muted-foreground">{empty}</p>;
    }

    return (
        <ul className="divide-y">
            {rows.map((row) => (
                <li
                    key={row.id}
                    className="flex items-center justify-between gap-3 py-2 text-sm"
                >
                    <div>
                        <div className="font-medium">{row.name ?? '—'}</div>
                        <div className="text-xs text-muted-foreground">
                            {row.class_name ?? 'Tanpa kelas'} · {row.nis}
                        </div>
                    </div>
                    <div className="text-right font-medium whitespace-nowrap">
                        {metric(row)}
                    </div>
                </li>
            ))}
        </ul>
    );
}

export default function StudentAffairsIndex({
    activeYear,
    period,
    alphaWarning,
    stats,
    achievementLevels,
    warnings,
    topPoints,
    classes,
}: Props) {
    const can = useCan();
    const attendanceTotal = Object.values(stats.attendance).reduce(
        (sum, value) => sum + value,
        0,
    );

    return (
        <>
            <Head title="Rekap Kesiswaan" />

            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="flex flex-col gap-4 space-y-0 md:flex-row md:items-start md:justify-between">
                        <div>
                            <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                Kesiswaan
                                {activeYear ? ` · ${activeYear}` : ''}
                            </div>
                            <CardTitle className="mt-1 text-xl">
                                Rekap Kesiswaan
                            </CardTitle>
                            <CardDescription>
                                Kehadiran {formatDate(period.from)} –{' '}
                                {formatDate(period.to)} (30 hari terakhir);
                                kedisiplinan, ekskul, prestasi, dan beasiswa
                                tahun ajaran aktif.
                            </CardDescription>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            {can('discipline.view') && (
                                <Button size="sm" variant="outline" asChild>
                                    <Link href="/bk/kedisiplinan">
                                        Kedisiplinan
                                    </Link>
                                </Button>
                            )}
                            {can('attendances.view') && (
                                <Button size="sm" variant="outline" asChild>
                                    <Link href="/attendances">Presensi</Link>
                                </Button>
                            )}
                        </div>
                    </CardHeader>
                </Card>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        icon={CalendarCheck}
                        label="Kehadiran 30 hari"
                        value={percent(stats.attendance.hadir, attendanceTotal)}
                        hint={`S ${stats.attendance.sakit} · I ${stats.attendance.izin} · A ${stats.attendance.alpha}`}
                    />
                    <StatCard
                        icon={ListChecks}
                        label="Catatan pelanggaran"
                        value={stats.discipline_records}
                        hint={`${stats.discipline_students} siswa tercatat`}
                    />
                    <StatCard
                        icon={Users}
                        label="Ikut ekskul/organisasi"
                        value={percent(
                            stats.ekskul_participants,
                            stats.active_students,
                        )}
                        hint={`${stats.ekskul_participants} dari ${stats.active_students} siswa aktif`}
                    />
                    <StatCard
                        icon={Trophy}
                        label="Prestasi"
                        value={stats.achievements}
                        hint={`${stats.scholarships_active} penerima beasiswa · ${stats.scholarships_proposed} diusulkan`}
                    />
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <AlertTriangle className="size-4 text-destructive" />
                                Peringatan dini: alpa berulang
                            </CardTitle>
                            <CardDescription>
                                Siswa dengan {alphaWarning} kali alpa atau lebih
                                dalam 30 hari terakhir — koordinasikan dengan
                                wali kelas dan guru BK.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <StudentList
                                rows={warnings}
                                empty="Tidak ada siswa dengan alpa berulang."
                                metric={(row) =>
                                    `${row.alpha}× alpa${row.points ? ` · ${row.points} poin` : ''}`
                                }
                            />
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                Poin pelanggaran tertinggi
                            </CardTitle>
                            <CardDescription>
                                Akumulasi poin tata tertib tahun ajaran aktif.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <StudentList
                                rows={topPoints}
                                empty="Belum ada catatan pelanggaran."
                                metric={(row) => `${row.points} poin`}
                            />
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                Prestasi per tingkat
                            </CardTitle>
                            <CardDescription>
                                Tahun ajaran aktif.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ul className="divide-y text-sm">
                                {achievementLevels.map((item) => (
                                    <li
                                        key={item.key}
                                        className="flex justify-between py-2"
                                    >
                                        <span>{item.label}</span>
                                        <span className="font-medium">
                                            {item.total}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                            <div className="mt-3 flex flex-wrap gap-2">
                                <Button size="sm" variant="outline" asChild>
                                    <Link href="/kesiswaan/prestasi">
                                        <Trophy className="size-4" />
                                        Prestasi
                                    </Link>
                                </Button>
                                <Button size="sm" variant="outline" asChild>
                                    <Link href="/kesiswaan/beasiswa">
                                        <HandCoins className="size-4" />
                                        Beasiswa & PIP
                                    </Link>
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                Rekap per kelas
                            </CardTitle>
                            <CardDescription>
                                Kehadiran 30 hari terakhir; pelanggaran dan
                                prestasi tahun ajaran aktif.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="overflow-x-auto rounded-md border">
                                <table className="w-full text-sm">
                                    <thead className="bg-muted/50 text-left">
                                        <tr>
                                            <th className="px-3 py-2 font-medium">
                                                Kelas
                                            </th>
                                            <th className="px-3 py-2 text-center font-medium">
                                                Siswa
                                            </th>
                                            <th className="px-3 py-2 text-center font-medium">
                                                Hadir
                                            </th>
                                            <th className="px-3 py-2 text-center font-medium">
                                                Alpa
                                            </th>
                                            <th className="px-3 py-2 text-center font-medium">
                                                Pelanggaran
                                            </th>
                                            <th className="px-3 py-2 text-center font-medium">
                                                Prestasi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {classes.length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={6}
                                                    className="px-3 py-6 text-center text-muted-foreground"
                                                >
                                                    Belum ada kelas dengan siswa
                                                    aktif.
                                                </td>
                                            </tr>
                                        ) : (
                                            classes.map((row) => (
                                                <tr
                                                    key={row.id}
                                                    className="border-t"
                                                >
                                                    <td className="px-3 py-2 font-medium">
                                                        {row.name}
                                                    </td>
                                                    <td className="px-3 py-2 text-center">
                                                        {row.students}
                                                    </td>
                                                    <td className="px-3 py-2 text-center">
                                                        {row.attendance_rate ===
                                                        null
                                                            ? '—'
                                                            : `${row.attendance_rate}%`}
                                                    </td>
                                                    <td className="px-3 py-2 text-center">
                                                        {row.alpha}
                                                    </td>
                                                    <td className="px-3 py-2 text-center">
                                                        {row.discipline}
                                                    </td>
                                                    <td className="px-3 py-2 text-center">
                                                        {row.achievements}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}

StudentAffairsIndex.layout = {
    breadcrumbs: [{ title: 'Rekap Kesiswaan', href: '/kesiswaan' }],
};
