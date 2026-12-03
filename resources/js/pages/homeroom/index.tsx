import { Head, Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import {
    AlertTriangle,
    CalendarCheck,
    ClipboardX,
    Mail,
    NotebookTabs,
    Users,
} from 'lucide-react';
import FilterSelect from '@/components/master/filter-select';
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
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCan } from '@/hooks/use-can';
import type { SelectOption } from '@/types';

type StudentRow = {
    id: number;
    name: string;
    nis: string;
    attendance: { hadir: number; izin: number; sakit: number; alpha: number };
    attendance_rate: number | null;
    average: number | null;
    below_kkm: { subject: string; score: number }[];
    overdue_assignments: number;
    discipline_points: number;
    in_counseling: boolean;
    risk_reasons: string[];
};

type SubjectRow = {
    subject_id: number;
    subject: string;
    average: number | null;
    kkm: number;
    below: number;
};

type Props = {
    classes: SelectOption[];
    currentClass: {
        id: number;
        name: string;
        major: string | null;
        homeroom: string | null;
    } | null;
    period: { from: string; to: string };
    activeYear: string | null;
    recap: {
        students: StudentRow[];
        subjects: SubjectRow[];
        summary: {
            students: number;
            attendance_rate: number | null;
            at_risk: number;
            overdue: number;
        };
    } | null;
    canMessage: boolean;
};

const inputClass =
    'h-9 rounded-md border border-input bg-transparent px-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

function BulkMessageDialog({
    open,
    onClose,
    classId,
    className,
}: {
    open: boolean;
    onClose: () => void;
    classId: number;
    className: string;
}) {
    const form = useForm({
        subject: `Informasi kelas ${className}`,
        body: '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(`/wali-kelas/${classId}/pesan-orang-tua`, {
            preserveScroll: true,
            onSuccess: () => {
                form.reset('body');
                onClose();
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={(next) => (!next ? onClose() : null)}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Pesan ke orang tua</DialogTitle>
                    <DialogDescription>
                        Dikirim ke semua akun orang tua/wali yang tertaut ke
                        siswa aktif kelas {className}.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-2">
                        <Label htmlFor="subject">Perihal</Label>
                        <Input
                            id="subject"
                            value={form.data.subject}
                            onChange={(e) =>
                                form.setData('subject', e.target.value)
                            }
                            required
                        />
                        {form.errors.subject && (
                            <p className="text-sm text-red-600 dark:text-red-400">
                                {form.errors.subject}
                            </p>
                        )}
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="body">Pesan</Label>
                        <textarea
                            id="body"
                            rows={6}
                            value={form.data.body}
                            onChange={(e) =>
                                form.setData('body', e.target.value)
                            }
                            required
                            className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        />
                        {form.errors.body && (
                            <p className="text-sm text-red-600 dark:text-red-400">
                                {form.errors.body}
                            </p>
                        )}
                    </div>
                    <DialogFooter className="pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={form.processing}
                        >
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'Mengirim…' : 'Kirim'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function HomeroomPage({
    classes,
    currentClass,
    period,
    activeYear,
    recap,
    canMessage,
}: Props) {
    const can = useCan();
    const [messaging, setMessaging] = useState(false);

    const reload = (params: {
        kelas?: number;
        dari?: string;
        sampai?: string;
    }) =>
        router.get(
            '/wali-kelas',
            {
                kelas: params.kelas ?? currentClass?.id,
                dari: params.dari ?? period.from,
                sampai: params.sampai ?? period.to,
            },
            { preserveScroll: true, replace: true },
        );

    if (!currentClass || !recap) {
        return (
            <>
                <Head title="Rekap Kelas" />
                <div className="flex flex-col gap-4 p-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Rekap Kelas</CardTitle>
                            <CardDescription>
                                Anda belum tercatat sebagai wali kelas mana pun.
                                Hubungi operator untuk mengatur wali kelas di
                                menu Kelas.
                            </CardDescription>
                        </CardHeader>
                    </Card>
                </div>
            </>
        );
    }

    const atRisk = recap.students.filter((row) => row.risk_reasons.length > 0);

    return (
        <>
            <Head title={`Rekap Kelas ${currentClass.name}`} />

            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="flex flex-col gap-4 space-y-0 md:flex-row md:items-start md:justify-between">
                        <div>
                            <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                Wali Kelas
                                {activeYear ? ` · ${activeYear}` : ''}
                            </div>
                            <CardTitle className="mt-1 text-xl">
                                {currentClass.name}
                            </CardTitle>
                            <CardDescription>
                                {currentClass.major ?? 'Tanpa jurusan'} · Wali
                                kelas: {currentClass.homeroom ?? '—'}
                            </CardDescription>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            {can('student_notes.view') && (
                                <Button size="sm" variant="outline" asChild>
                                    <Link href="/catatan-siswa">
                                        <NotebookTabs className="size-4" />
                                        Catatan siswa
                                    </Link>
                                </Button>
                            )}
                            {canMessage && (
                                <Button
                                    size="sm"
                                    onClick={() => setMessaging(true)}
                                >
                                    <Mail className="size-4" />
                                    Pesan ke orang tua
                                </Button>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-end gap-3">
                        {classes.length > 1 && (
                            <div className="grid gap-1">
                                <Label className="text-xs">Kelas</Label>
                                <FilterSelect
                                    value={String(currentClass.id)}
                                    onChange={(value) =>
                                        value &&
                                        reload({ kelas: Number(value) })
                                    }
                                    options={classes}
                                    placeholder="Pilih kelas"
                                />
                            </div>
                        )}
                        <div className="grid gap-1">
                            <Label htmlFor="dari" className="text-xs">
                                Presensi dari
                            </Label>
                            <input
                                id="dari"
                                type="date"
                                value={period.from}
                                onChange={(e) =>
                                    e.target.value &&
                                    reload({ dari: e.target.value })
                                }
                                className={inputClass}
                            />
                        </div>
                        <div className="grid gap-1">
                            <Label htmlFor="sampai" className="text-xs">
                                sampai
                            </Label>
                            <input
                                id="sampai"
                                type="date"
                                value={period.to}
                                onChange={(e) =>
                                    e.target.value &&
                                    reload({ sampai: e.target.value })
                                }
                                className={inputClass}
                            />
                        </div>
                    </CardContent>
                </Card>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        icon={Users}
                        label="Siswa aktif"
                        value={recap.summary.students}
                    />
                    <StatCard
                        icon={CalendarCheck}
                        label="Rata-rata kehadiran"
                        value={
                            recap.summary.attendance_rate === null
                                ? '—'
                                : `${recap.summary.attendance_rate}%`
                        }
                        hint="Dari presensi yang tercatat pada periode"
                    />
                    <StatCard
                        icon={AlertTriangle}
                        label="Siswa berisiko"
                        value={recap.summary.at_risk}
                        hint="Alpa ≥ 3 hari/30 hari atau ≥ 3 mapel < KKM"
                    />
                    <StatCard
                        icon={ClipboardX}
                        label="Tugas tertunggak"
                        value={recap.summary.overdue}
                    />
                </div>

                {atRisk.length > 0 && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Siswa berisiko</CardTitle>
                            <CardDescription>
                                Perlu perhatian segera: hubungi orang tua atau
                                koordinasikan dengan BK.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                            <ul className="divide-y">
                                {atRisk.map((row) => (
                                    <li
                                        key={row.id}
                                        className="flex flex-col gap-1 px-6 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                                    >
                                        <div className="font-medium">
                                            {row.name}
                                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                                                {row.nis}
                                            </span>
                                        </div>
                                        <div className="flex flex-wrap gap-1">
                                            {row.risk_reasons.map((reason) => (
                                                <Badge
                                                    key={reason}
                                                    variant="destructive"
                                                >
                                                    {reason}
                                                </Badge>
                                            ))}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </CardContent>
                    </Card>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle>Rekap per siswa</CardTitle>
                        <CardDescription>
                            Presensi pada periode terpilih; nilai akhir memakai
                            bobot & KKM tiap mapel tahun ajaran aktif.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto rounded-md border">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/50 text-left">
                                    <tr>
                                        <th className="px-3 py-2 font-medium">
                                            Siswa
                                        </th>
                                        <th className="px-3 py-2 text-center font-medium">
                                            H
                                        </th>
                                        <th className="px-3 py-2 text-center font-medium">
                                            I
                                        </th>
                                        <th className="px-3 py-2 text-center font-medium">
                                            S
                                        </th>
                                        <th className="px-3 py-2 text-center font-medium">
                                            A
                                        </th>
                                        <th className="px-3 py-2 text-right font-medium">
                                            Rata-rata
                                        </th>
                                        <th className="px-3 py-2 text-center font-medium">
                                            &lt; KKM
                                        </th>
                                        <th className="px-3 py-2 text-center font-medium">
                                            Tugas
                                        </th>
                                        <th className="px-3 py-2 text-center font-medium">
                                            Poin
                                        </th>
                                        <th className="px-3 py-2 font-medium">
                                            Status
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recap.students.length === 0 && (
                                        <tr className="border-t">
                                            <td
                                                colSpan={10}
                                                className="px-3 py-6 text-center text-muted-foreground"
                                            >
                                                Belum ada siswa aktif di kelas
                                                ini.
                                            </td>
                                        </tr>
                                    )}
                                    {recap.students.map((row) => (
                                        <tr
                                            key={row.id}
                                            className="border-t hover:bg-muted/30"
                                        >
                                            <td className="px-3 py-2">
                                                <div className="font-medium">
                                                    {row.name}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {row.nis}
                                                </div>
                                            </td>
                                            <td className="px-3 py-2 text-center tabular-nums">
                                                {row.attendance.hadir}
                                            </td>
                                            <td className="px-3 py-2 text-center tabular-nums">
                                                {row.attendance.izin}
                                            </td>
                                            <td className="px-3 py-2 text-center tabular-nums">
                                                {row.attendance.sakit}
                                            </td>
                                            <td className="px-3 py-2 text-center tabular-nums">
                                                {row.attendance.alpha}
                                            </td>
                                            <td className="px-3 py-2 text-right tabular-nums">
                                                {row.average ?? '—'}
                                            </td>
                                            <td
                                                className="px-3 py-2 text-center tabular-nums"
                                                title={row.below_kkm
                                                    .map(
                                                        (item) =>
                                                            `${item.subject}: ${item.score}`,
                                                    )
                                                    .join('\n')}
                                            >
                                                {row.below_kkm.length}
                                            </td>
                                            <td className="px-3 py-2 text-center tabular-nums">
                                                {row.overdue_assignments}
                                            </td>
                                            <td className="px-3 py-2 text-center tabular-nums">
                                                {row.discipline_points}
                                            </td>
                                            <td className="px-3 py-2">
                                                <div className="flex flex-wrap gap-1">
                                                    {row.risk_reasons.length >
                                                        0 && (
                                                        <Badge variant="destructive">
                                                            Berisiko
                                                        </Badge>
                                                    )}
                                                    {row.in_counseling && (
                                                        <Badge variant="secondary">
                                                            Pendampingan BK
                                                        </Badge>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Rata-rata per mapel</CardTitle>
                        <CardDescription>
                            Nilai akhir rata-rata kelas dibanding KKM.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                        {recap.subjects.length > 0 ? (
                            <ul className="divide-y">
                                {recap.subjects.map((row) => (
                                    <li
                                        key={row.subject_id}
                                        className="flex items-center justify-between gap-3 px-6 py-2 text-sm"
                                    >
                                        <div className="min-w-0">
                                            <div className="truncate font-medium">
                                                {row.subject}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                KKM {row.kkm}
                                                {row.below > 0
                                                    ? ` · ${row.below} siswa di bawah KKM`
                                                    : ''}
                                            </div>
                                        </div>
                                        <Badge
                                            variant={
                                                row.average !== null &&
                                                row.average < row.kkm
                                                    ? 'destructive'
                                                    : 'outline'
                                            }
                                        >
                                            {row.average ?? '—'}
                                        </Badge>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="px-6 pb-6 text-sm text-muted-foreground">
                                Belum ada nilai pada tahun ajaran aktif.
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>

            {canMessage && (
                <BulkMessageDialog
                    open={messaging}
                    onClose={() => setMessaging(false)}
                    classId={currentClass.id}
                    className={currentClass.name}
                />
            )}
        </>
    );
}

HomeroomPage.layout = {
    breadcrumbs: [{ title: 'Rekap Kelas', href: '/wali-kelas' }],
};
