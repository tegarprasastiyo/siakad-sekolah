import { Head, router } from '@inertiajs/react';
import { Download, FileBarChart2, GraduationCap, Users } from 'lucide-react';
import { useState } from 'react';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type ClassAttendance = {
    class: string;
    total: number;
    hadir: number;
    izin: number;
    sakit: number;
    alpha: number;
    attendanceRate: number;
};

type Props = {
    filters: { from: string; to: string };
    summary: {
        activeStudents: number;
        attendanceRate: number;
        gradeAverage: number;
        pmbApplications: number;
    };
    attendance: {
        counts: { hadir: number; izin: number; sakit: number; alpha: number };
        classes: ClassAttendance[];
    };
    grades: { class: string; average: number; total: number }[];
    majors: { major: string; total: number }[];
    pmb: { pending: number; accepted: number; rejected: number };
};

const number = (value: number) => new Intl.NumberFormat('id-ID').format(value);

function Metric({
    label,
    value,
    note,
    icon: Icon,
}: {
    label: string;
    value: string;
    note: string;
    icon: typeof Users;
}) {
    return (
        <Card className="min-w-0">
            <CardContent className="flex items-start justify-between gap-4 p-5 sm:p-6">
                <div className="min-w-0">
                    <p className="text-sm text-muted-foreground">{label}</p>
                    <p className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                        {value}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{note}</p>
                </div>
                <span className="rounded-lg bg-primary/10 p-2.5 text-primary">
                    <Icon className="size-5" />
                </span>
            </CardContent>
        </Card>
    );
}

export default function ManagementReports({
    filters,
    summary,
    attendance,
    grades,
    majors,
    pmb,
}: Props) {
    const [from, setFrom] = useState(filters.from);
    const [to, setTo] = useState(filters.to);
    const totalAttendance = Object.values(attendance.counts).reduce(
        (sum, count) => sum + count,
        0,
    );

    const applyFilters = (event: React.FormEvent) => {
        event.preventDefault();
        router.get(
            '/reports/management',
            { from, to },
            { preserveScroll: true, preserveState: true, replace: true },
        );
    };

    return (
        <>
            <Head title="Laporan Manajemen" />
            <div className="space-y-6 p-4 sm:p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <Heading
                        variant="small"
                        title="Laporan Manajemen"
                        description="Pantau presensi, capaian belajar, persebaran siswa, dan penerimaan murid baru."
                    />
                    <a
                        href={`/reports/management/export?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`}
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:brightness-110"
                    >
                        <Download className="size-4" />
                        Unduh CSV
                    </a>
                </div>

                <form
                    onSubmit={applyFilters}
                    className="flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-end"
                >
                    <div className="grid flex-1 gap-1.5">
                        <Label htmlFor="from">Mulai tanggal</Label>
                        <Input
                            id="from"
                            type="date"
                            value={from}
                            onChange={(event) => setFrom(event.target.value)}
                        />
                    </div>
                    <div className="grid flex-1 gap-1.5">
                        <Label htmlFor="to">Sampai tanggal</Label>
                        <Input
                            id="to"
                            type="date"
                            value={to}
                            onChange={(event) => setTo(event.target.value)}
                        />
                    </div>
                    <Button className="w-full sm:w-auto">Terapkan</Button>
                </form>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Metric
                        label="Siswa aktif"
                        value={number(summary.activeStudents)}
                        note="Seluruh tingkat dan jurusan"
                        icon={Users}
                    />
                    <Metric
                        label="Kehadiran"
                        value={`${summary.attendanceRate}%`}
                        note={`${number(totalAttendance)} catatan pada periode ini`}
                        icon={FileBarChart2}
                    />
                    <Metric
                        label="Rata-rata nilai"
                        value={summary.gradeAverage.toLocaleString('id-ID', {
                            maximumFractionDigits: 2,
                        })}
                        note="Tahun ajaran aktif"
                        icon={GraduationCap}
                    />
                    <Metric
                        label="Pendaftar PMB"
                        value={number(summary.pmbApplications)}
                        note="Berdasarkan tanggal pengajuan"
                        icon={FileBarChart2}
                    />
                </div>

                <div className="grid gap-4 xl:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Presensi pada periode ini</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {Object.entries(attendance.counts).map(
                                ([status, count]) => {
                                    const share = totalAttendance
                                        ? (count / totalAttendance) * 100
                                        : 0;
                                    return (
                                        <div key={status}>
                                            <div className="mb-1.5 flex justify-between gap-3 text-sm">
                                                <span className="capitalize">
                                                    {status}
                                                </span>
                                                <span className="font-medium">
                                                    {number(count)}{' '}
                                                    <span className="text-muted-foreground">
                                                        ({share.toFixed(1)}%)
                                                    </span>
                                                </span>
                                            </div>
                                            <div className="h-2 overflow-hidden rounded-full bg-muted">
                                                <div
                                                    className="h-full rounded-full bg-primary transition-[width]"
                                                    style={{
                                                        width: `${share}%`,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    );
                                },
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Status pendaftaran PMB</CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            {[
                                ['Menunggu', pmb.pending],
                                ['Diterima', pmb.accepted],
                                ['Ditolak', pmb.rejected],
                            ].map(([label, count]) => (
                                <div
                                    key={label}
                                    className="rounded-lg border p-4"
                                >
                                    <p className="text-sm text-muted-foreground">
                                        {label}
                                    </p>
                                    <p className="mt-2 text-2xl font-semibold">
                                        {number(Number(count))}
                                    </p>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-4 xl:grid-cols-2">
                    <Card className="min-w-0">
                        <CardHeader>
                            <CardTitle>Presensi per kelas</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[520px] text-left text-sm">
                                    <thead className="border-b text-muted-foreground">
                                        <tr>
                                            <th className="px-2 py-2 font-medium">
                                                Kelas
                                            </th>
                                            <th className="px-2 py-2 font-medium">
                                                Hadir
                                            </th>
                                            <th className="px-2 py-2 font-medium">
                                                Izin
                                            </th>
                                            <th className="px-2 py-2 font-medium">
                                                Sakit
                                            </th>
                                            <th className="px-2 py-2 font-medium">
                                                Alpha
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {attendance.classes.map((row) => (
                                            <tr
                                                key={row.class}
                                                className="border-b last:border-0"
                                            >
                                                <td className="px-2 py-3 font-medium">
                                                    {row.class}
                                                </td>
                                                <td className="px-2 py-3">
                                                    {number(row.hadir)}
                                                </td>
                                                <td className="px-2 py-3">
                                                    {number(row.izin)}
                                                </td>
                                                <td className="px-2 py-3">
                                                    {number(row.sakit)}
                                                </td>
                                                <td className="px-2 py-3">
                                                    {number(row.alpha)}
                                                </td>
                                            </tr>
                                        ))}
                                        {attendance.classes.length === 0 && (
                                            <tr>
                                                <td
                                                    className="px-2 py-6 text-center text-muted-foreground"
                                                    colSpan={5}
                                                >
                                                    Belum ada catatan presensi
                                                    pada periode ini.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="min-w-0">
                        <CardHeader>
                            <CardTitle>Nilai rata-rata per kelas</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[360px] text-left text-sm">
                                    <thead className="border-b text-muted-foreground">
                                        <tr>
                                            <th className="px-2 py-2 font-medium">
                                                Kelas
                                            </th>
                                            <th className="px-2 py-2 font-medium">
                                                Rata-rata
                                            </th>
                                            <th className="px-2 py-2 font-medium">
                                                Nilai masuk
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {grades.map((row) => (
                                            <tr
                                                key={row.class}
                                                className="border-b last:border-0"
                                            >
                                                <td className="px-2 py-3 font-medium">
                                                    {row.class}
                                                </td>
                                                <td className="px-2 py-3">
                                                    {row.average.toLocaleString(
                                                        'id-ID',
                                                        {
                                                            maximumFractionDigits: 2,
                                                        },
                                                    )}
                                                </td>
                                                <td className="px-2 py-3">
                                                    {number(row.total)}
                                                </td>
                                            </tr>
                                        ))}
                                        {grades.length === 0 && (
                                            <tr>
                                                <td
                                                    className="px-2 py-6 text-center text-muted-foreground"
                                                    colSpan={3}
                                                >
                                                    Belum ada data nilai untuk
                                                    tahun ajaran aktif.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Siswa aktif per jurusan</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {majors.map((item) => (
                            <div
                                key={item.major}
                                className="flex items-center justify-between gap-3 rounded-lg border p-4"
                            >
                                <span className="truncate text-sm">
                                    {item.major}
                                </span>
                                <span className="shrink-0 font-semibold">
                                    {number(item.total)}
                                </span>
                            </div>
                        ))}
                        {majors.length === 0 && (
                            <p className="text-sm text-muted-foreground">
                                Belum ada data siswa aktif.
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

ManagementReports.layout = {
    breadcrumbs: [{ title: 'Laporan Manajemen', href: '/reports/management' }],
};
