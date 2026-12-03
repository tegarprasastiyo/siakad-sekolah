import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import {
    CalendarCheck,
    ChevronLeft,
    ChevronRight,
    Clock,
    LogIn,
    LogOut,
    Plane,
} from 'lucide-react';
import { statusLabel } from '@/components/staff-attendance/status';
import type { StaffAttendanceStatus } from '@/components/staff-attendance/status';
import StatCard from '@/components/stat-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

type Status = StaffAttendanceStatus;

type AttendanceRecord = {
    id: number;
    date: string;
    check_in_at: string | null;
    check_out_at: string | null;
    status: Status;
    late: boolean;
    note: string | null;
    source: 'mandiri' | 'petugas';
};

type Props = {
    today: {
        date: string;
        label: string;
        holiday: boolean;
        record: AttendanceRecord | null;
    };
    month: { value: string; label: string; prev: string; next: string };
    records: AttendanceRecord[];
    summary: {
        hadir: number;
        late: number;
        izin: number;
        sakit: number;
        dinas: number;
        alpha: number;
    };
    lateAfter: string;
};

const formatDay = (value: string) =>
    new Date(value).toLocaleDateString('id-ID', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
    });

export default function StaffAttendancePage({
    today,
    month,
    records,
    summary,
    lateAfter,
}: Props) {
    const [processing, setProcessing] = useState(false);
    const record = today.record;

    const submit = (url: string) =>
        router.post(
            url,
            {},
            {
                preserveScroll: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
            },
        );

    return (
        <>
            <Head title="Presensi Saya" />

            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="flex flex-col gap-4 space-y-0 md:flex-row md:items-center md:justify-between">
                        <div>
                            <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                Presensi GTK
                            </div>
                            <CardTitle className="mt-1 text-xl">
                                {today.label}
                            </CardTitle>
                            <CardDescription>
                                {today.holiday
                                    ? 'Hari ini libur atau bukan hari kerja.'
                                    : record === null
                                      ? `Belum absen. Masuk setelah ${lateAfter} dihitung terlambat.`
                                      : record.status !== 'hadir'
                                        ? `Tercatat ${statusLabel[record.status].toLowerCase()} oleh kepegawaian${record.note ? `: ${record.note}` : '.'}`
                                        : `Masuk ${record.check_in_at}${record.late ? ' (terlambat)' : ''}${record.check_out_at ? ` · Pulang ${record.check_out_at}` : ''}`}
                            </CardDescription>
                        </div>
                        {!today.holiday && (
                            <div className="flex gap-2">
                                <Button
                                    onClick={() =>
                                        submit('/presensi-gtk/masuk')
                                    }
                                    disabled={processing || record !== null}
                                >
                                    <LogIn className="size-4" />
                                    Absen Masuk
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() =>
                                        submit('/presensi-gtk/pulang')
                                    }
                                    disabled={
                                        processing ||
                                        record === null ||
                                        record.status !== 'hadir' ||
                                        record.check_out_at !== null
                                    }
                                >
                                    <LogOut className="size-4" />
                                    Absen Pulang
                                </Button>
                            </div>
                        )}
                    </CardHeader>
                </Card>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        icon={CalendarCheck}
                        label="Hadir"
                        value={summary.hadir}
                        hint={month.label}
                    />
                    <StatCard
                        icon={Clock}
                        label="Terlambat"
                        value={summary.late}
                    />
                    <StatCard
                        icon={Plane}
                        label="Izin / sakit / dinas"
                        value={summary.izin + summary.sakit + summary.dinas}
                    />
                    <StatCard
                        icon={CalendarCheck}
                        label="Alpa"
                        value={summary.alpha}
                    />
                </div>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0">
                        <CardTitle className="capitalize">
                            Riwayat {month.label}
                        </CardTitle>
                        <div className="flex gap-2">
                            <Button
                                size="icon"
                                variant="outline"
                                aria-label="Bulan sebelumnya"
                                onClick={() =>
                                    router.get('/presensi-gtk', {
                                        bulan: month.prev,
                                    })
                                }
                            >
                                <ChevronLeft className="size-4" />
                            </Button>
                            <Button
                                size="icon"
                                variant="outline"
                                aria-label="Bulan berikutnya"
                                onClick={() =>
                                    router.get('/presensi-gtk', {
                                        bulan: month.next,
                                    })
                                }
                            >
                                <ChevronRight className="size-4" />
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        {records.length === 0 ? (
                            <p className="px-6 pb-6 text-sm text-muted-foreground">
                                Belum ada catatan bulan ini.
                            </p>
                        ) : (
                            <ul className="divide-y">
                                {records.map((item) => (
                                    <li
                                        key={item.id}
                                        className="flex flex-wrap items-center justify-between gap-2 px-6 py-2 text-sm"
                                    >
                                        <span className="w-32 font-medium">
                                            {formatDay(item.date)}
                                        </span>
                                        <span className="text-muted-foreground tabular-nums">
                                            {item.status === 'hadir'
                                                ? `${item.check_in_at ?? '—'} – ${item.check_out_at ?? '—'}`
                                                : (item.note ?? '')}
                                        </span>
                                        <span className="flex gap-1">
                                            <Badge
                                                variant={
                                                    item.status === 'alpha'
                                                        ? 'destructive'
                                                        : item.status ===
                                                            'hadir'
                                                          ? 'secondary'
                                                          : 'outline'
                                                }
                                            >
                                                {statusLabel[item.status]}
                                            </Badge>
                                            {item.late && (
                                                <Badge variant="outline">
                                                    Terlambat
                                                </Badge>
                                            )}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

StaffAttendancePage.layout = {
    breadcrumbs: [{ title: 'Presensi Saya', href: '/presensi-gtk' }],
};
