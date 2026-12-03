import { router } from '@inertiajs/react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import FilterSelect from '@/components/master/filter-select';
import { cn } from '@/lib/utils';
import type {
    AttendanceRecord,
    AttendanceStatus,
    AttendanceStudentRow,
    ClassOption,
} from '@/types';

type Props = {
    mode: 'entry' | 'mine' | 'children';
    classes?: ClassOption[];
    classId?: number;
    date?: string;
    students?: AttendanceStudentRow[];
    summary?: Record<'hadir' | 'izin' | 'sakit' | 'alpha' | 'belum', number>;
    can?: { create: boolean; delete: boolean };
    myAttendance?: AttendanceRecord[];
    children?: {
        id: number;
        name: string;
        nis: string;
        counts: Record<'hadir' | 'izin' | 'sakit' | 'alpha', number>;
        total: number;
    }[];
    month?: string;
};

const statusOptions: { value: AttendanceStatus; label: string }[] = [
    { value: 'hadir', label: 'Hadir' },
    { value: 'izin', label: 'Izin' },
    { value: 'sakit', label: 'Sakit' },
    { value: 'alpha', label: 'Alpha' },
];

const statusVariant: Record<
    string,
    'default' | 'secondary' | 'destructive' | 'outline'
> = {
    hadir: 'default',
    izin: 'secondary',
    sakit: 'outline',
    alpha: 'destructive',
};

export default function AttendancesPage({ mode, ...props }: Props) {
    if (mode === 'mine') {
        return <MineView records={props.myAttendance ?? []} />;
    }

    if (mode === 'children') {
        return (
            <ChildrenView
                children={props.children ?? []}
                month={props.month ?? ''}
            />
        );
    }

    return (
        <EntryView
            classes={props.classes ?? []}
            classId={props.classId ?? 0}
            date={props.date ?? ''}
            students={props.students ?? []}
            summary={props.summary}
            can={props.can ?? { create: false, delete: false }}
        />
    );
}

function EntryView({
    classes,
    classId,
    date,
    students,
    summary,
    can,
}: {
    classes: ClassOption[];
    classId: number;
    date: string;
    students: AttendanceStudentRow[];
    summary?: Props['summary'];
    can: { create: boolean; delete: boolean };
}) {
    const [records, setRecords] = useState<
        Record<number, { status: AttendanceStatus; note: string }>
    >(() =>
        Object.fromEntries(
            students.map((student) => [
                student.id,
                { status: student.status, note: student.note },
            ]),
        ),
    );
    const [saving, setSaving] = useState(false);
    const [localDate, setLocalDate] = useState(date);
    const [localClass, setLocalClass] = useState(String(classId));

    const applyFilters = (nextClass: string, nextDate: string) => {
        router.get(
            '/attendances',
            { class_id: nextClass || undefined, date: nextDate || undefined },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const setStatus = (studentId: number, status: AttendanceStatus) => {
        setRecords((prev) => ({
            ...prev,
            [studentId]: { ...prev[studentId], status },
        }));
    };

    const setNote = (studentId: number, note: string) => {
        setRecords((prev) => ({
            ...prev,
            [studentId]: { ...prev[studentId], note },
        }));
    };

    const markAll = (status: AttendanceStatus) => {
        setRecords((prev) =>
            Object.fromEntries(
                Object.keys(prev).map((key) => [
                    key,
                    { ...prev[Number(key)], status },
                ]),
            ),
        );
    };

    const save = () => {
        setSaving(true);
        router.post(
            '/attendances',
            {
                class_id: classId,
                date,
                records: students.map((student) => ({
                    student_id: student.id,
                    status: records[student.id]?.status || 'alpha',
                    note: records[student.id]?.note || null,
                })),
            },
            { preserveScroll: true, onFinish: () => setSaving(false) },
        );
    };

    return (
        <div className="flex flex-col gap-4 p-4">
            <Card>
                <CardHeader>
                    <CardTitle>Presensi Harian</CardTitle>
                    <CardDescription>
                        Pilih kelas dan tanggal, lalu isi status kehadiran
                        siswa.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex flex-wrap items-end gap-3">
                        <div className="space-y-1.5">
                            <Label>Kelas</Label>
                            <FilterSelect
                                value={localClass}
                                onChange={(value) => {
                                    setLocalClass(value);
                                    applyFilters(value, localDate);
                                }}
                                options={classes.map((item) => ({
                                    value: item.id,
                                    label: item.label,
                                }))}
                                placeholder="Pilih kelas"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Tanggal</Label>
                            <Input
                                type="date"
                                value={localDate}
                                onChange={(event) => {
                                    setLocalDate(event.target.value);
                                    applyFilters(
                                        localClass,
                                        event.target.value,
                                    );
                                }}
                                className="w-auto"
                            />
                        </div>
                    </div>

                    {summary && (
                        <div className="flex flex-wrap gap-2 text-sm">
                            <Badge>Hadir {summary.hadir}</Badge>
                            <Badge variant="secondary">
                                Izin {summary.izin}
                            </Badge>
                            <Badge variant="outline">
                                Sakit {summary.sakit}
                            </Badge>
                            <Badge variant="destructive">
                                Alpha {summary.alpha}
                            </Badge>
                            <Badge variant="secondary">
                                Belum diisi {summary.belum}
                            </Badge>
                        </div>
                    )}

                    <div className="overflow-x-auto rounded-md border">
                        <table className="w-full min-w-[620px] text-sm">
                            <thead className="bg-muted/50 text-left">
                                <tr>
                                    <th className="px-3 py-2 font-medium">
                                        NIS
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Nama
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Status
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Keterangan
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {students.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={4}
                                            className="px-3 py-8 text-center text-muted-foreground"
                                        >
                                            Tidak ada siswa pada kelas ini.
                                        </td>
                                    </tr>
                                ) : (
                                    students.map((student) => (
                                        <tr
                                            key={student.id}
                                            className="border-t"
                                        >
                                            <td className="px-3 py-2 whitespace-nowrap">
                                                {student.nis}
                                            </td>
                                            <td className="px-3 py-2 font-medium">
                                                {student.name}
                                            </td>
                                            <td className="px-3 py-2">
                                                <select
                                                    value={
                                                        records[student.id]
                                                            ?.status ?? ''
                                                    }
                                                    onChange={(event) =>
                                                        setStatus(
                                                            student.id,
                                                            event.target
                                                                .value as AttendanceStatus,
                                                        )
                                                    }
                                                    disabled={!can.create}
                                                    className="h-8 rounded-md border border-input bg-transparent px-2 text-sm"
                                                >
                                                    <option value="">
                                                        — belum diisi —
                                                    </option>
                                                    {statusOptions.map(
                                                        (option) => (
                                                            <option
                                                                key={
                                                                    option.value
                                                                }
                                                                value={
                                                                    option.value
                                                                }
                                                            >
                                                                {option.label}
                                                            </option>
                                                        ),
                                                    )}
                                                </select>
                                            </td>
                                            <td className="px-3 py-2">
                                                <Input
                                                    value={
                                                        records[student.id]
                                                            ?.note ?? ''
                                                    }
                                                    onChange={(event) =>
                                                        setNote(
                                                            student.id,
                                                            event.target.value,
                                                        )
                                                    }
                                                    disabled={!can.create}
                                                    placeholder="Opsional"
                                                    className="h-8"
                                                />
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {can.create && students.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => markAll('hadir')}
                            >
                                Tandai semua hadir
                            </Button>
                            <Button size="sm" onClick={save} disabled={saving}>
                                {saving ? 'Menyimpan…' : 'Simpan Presensi'}
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

function MineView({ records }: { records: AttendanceRecord[] }) {
    return (
        <div className="flex flex-col gap-4 p-4">
            <Card>
                <CardHeader>
                    <CardTitle>Presensi Saya</CardTitle>
                    <CardDescription>
                        Riwayat kehadiran terakhir Anda.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto rounded-md border">
                        <table className="w-full min-w-[560px] text-sm">
                            <thead className="bg-muted/50 text-left">
                                <tr>
                                    <th className="px-3 py-2 font-medium">
                                        Tanggal
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Kelas
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Status
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Keterangan
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {records.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={4}
                                            className="px-3 py-8 text-center text-muted-foreground"
                                        >
                                            Belum ada data presensi.
                                        </td>
                                    </tr>
                                ) : (
                                    records.map((record) => (
                                        <tr
                                            key={record.id}
                                            className="border-t"
                                        >
                                            <td className="px-3 py-2 whitespace-nowrap">
                                                {record.date}
                                            </td>
                                            <td className="px-3 py-2">
                                                {record.class_name ?? '—'}
                                            </td>
                                            <td className="px-3 py-2">
                                                <Badge
                                                    variant={
                                                        statusVariant[
                                                            record.status
                                                        ]
                                                    }
                                                >
                                                    {record.status}
                                                </Badge>
                                            </td>
                                            <td className="px-3 py-2 text-muted-foreground">
                                                {record.note ?? '—'}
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
    );
}

function ChildrenView({
    children,
    month,
}: {
    children: NonNullable<Props['children']>;
    month: string;
}) {
    return (
        <div className="flex flex-col gap-4 p-4">
            <Card>
                <CardHeader>
                    <CardTitle>Presensi Anak</CardTitle>
                    <CardDescription>
                        Rekap kehadiran bulan {month}.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto rounded-md border">
                        <table className="w-full min-w-[560px] text-sm">
                            <thead className="bg-muted/50 text-left">
                                <tr>
                                    <th className="px-3 py-2 font-medium">
                                        NIS
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Nama
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Hadir
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Izin
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Sakit
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Alpha
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Total
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {children.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-3 py-8 text-center text-muted-foreground"
                                        >
                                            Tidak ada data anak terhubung.
                                        </td>
                                    </tr>
                                ) : (
                                    children.map((child) => (
                                        <tr key={child.id} className="border-t">
                                            <td className="px-3 py-2">
                                                {child.nis}
                                            </td>
                                            <td className="px-3 py-2 font-medium">
                                                {child.name}
                                            </td>
                                            <td className={cn('px-3 py-2')}>
                                                {child.counts.hadir}
                                            </td>
                                            <td className="px-3 py-2">
                                                {child.counts.izin}
                                            </td>
                                            <td className="px-3 py-2">
                                                {child.counts.sakit}
                                            </td>
                                            <td className="px-3 py-2">
                                                {child.counts.alpha}
                                            </td>
                                            <td className="px-3 py-2">
                                                {child.total}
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
    );
}

AttendancesPage.layout = {
    breadcrumbs: [{ title: 'Presensi', href: '/attendances' }],
};
