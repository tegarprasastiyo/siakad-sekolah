import { Head, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Plus } from 'lucide-react';
import { statusLabel } from '@/components/staff-attendance/status';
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

type Row = {
    id: number;
    name: string;
    roles: string;
    hadir: number;
    late: number;
    izin: number;
    sakit: number;
    dinas: number;
    alpha: number;
    missing: number;
};

type Props = {
    month: { value: string; label: string; prev: string; next: string };
    workingDays: number;
    rows: Row[];
    people: SelectOption[];
    lateAfter: string;
};

const selectClass =
    'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

function RecordDialog({
    people,
    onClose,
}: {
    people: SelectOption[];
    onClose: () => void;
}) {
    const form = useForm({
        user_id: people[0] ? String(people[0].value) : '',
        date: new Date().toISOString().slice(0, 10),
        status: 'izin',
        note: '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post('/presensi-gtk/catat', {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    return (
        <Dialog open onOpenChange={(next) => (!next ? onClose() : null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Catat presensi GTK</DialogTitle>
                    <DialogDescription>
                        Untuk izin, sakit, dinas luar, alpa, atau koreksi.
                        Catatan petugas menggantikan catatan hari itu.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-2">
                        <Label htmlFor="user_id">Nama</Label>
                        <select
                            id="user_id"
                            value={form.data.user_id}
                            onChange={(event) =>
                                form.setData('user_id', event.target.value)
                            }
                            className={selectClass}
                        >
                            {people.map((person) => (
                                <option key={person.value} value={person.value}>
                                    {person.label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="date">Tanggal</Label>
                            <Input
                                id="date"
                                type="date"
                                value={form.data.date}
                                onChange={(event) =>
                                    form.setData('date', event.target.value)
                                }
                                required
                            />
                            {form.errors.date && (
                                <p className="text-sm text-red-600 dark:text-red-400">
                                    {form.errors.date}
                                </p>
                            )}
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="status">Status</Label>
                            <select
                                id="status"
                                value={form.data.status}
                                onChange={(event) =>
                                    form.setData('status', event.target.value)
                                }
                                className={selectClass}
                            >
                                {Object.entries(statusLabel).map(
                                    ([value, label]) => (
                                        <option key={value} value={value}>
                                            {label}
                                        </option>
                                    ),
                                )}
                            </select>
                        </div>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="note">Keterangan</Label>
                        <Input
                            id="note"
                            value={form.data.note}
                            onChange={(event) =>
                                form.setData('note', event.target.value)
                            }
                            placeholder="Wajib selain status hadir"
                        />
                        {form.errors.note && (
                            <p className="text-sm text-red-600 dark:text-red-400">
                                {form.errors.note}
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
                            {form.processing ? 'Menyimpan…' : 'Simpan'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

const th = 'px-3 py-2 text-right font-medium';
const td = 'px-3 py-2 text-right tabular-nums';

export default function StaffAttendanceRecap({
    month,
    workingDays,
    rows,
    people,
    lateAfter,
}: Props) {
    const can = useCan();
    const [recording, setRecording] = useState(false);

    return (
        <>
            <Head title="Rekap Presensi GTK" />

            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="flex flex-col gap-4 space-y-0 md:flex-row md:items-start md:justify-between">
                        <div>
                            <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                Rekap Presensi GTK
                            </div>
                            <CardTitle className="mt-1 text-xl capitalize">
                                {month.label}
                            </CardTitle>
                            <CardDescription>
                                {workingDays} hari kerja (Senin–Jumat, di luar
                                libur kalender). Terlambat bila masuk setelah{' '}
                                {lateAfter}.
                            </CardDescription>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button
                                size="icon"
                                variant="outline"
                                aria-label="Bulan sebelumnya"
                                onClick={() =>
                                    router.get('/presensi-gtk/rekap', {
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
                                    router.get('/presensi-gtk/rekap', {
                                        bulan: month.next,
                                    })
                                }
                            >
                                <ChevronRight className="size-4" />
                            </Button>
                            <Button size="sm" variant="outline" asChild>
                                <a
                                    href={`/presensi-gtk/rekap/ekspor?bulan=${month.value}`}
                                >
                                    <Download className="size-4" />
                                    Ekspor CSV
                                </a>
                            </Button>
                            {can('staff_attendance.manage') && (
                                <Button
                                    size="sm"
                                    onClick={() => setRecording(true)}
                                >
                                    <Plus className="size-4" />
                                    Catat Izin/Sakit
                                </Button>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="border-y bg-muted/40">
                                    <tr>
                                        <th className="px-3 py-2 text-left font-medium">
                                            Nama
                                        </th>
                                        <th className={th}>Hadir</th>
                                        <th className={th}>Terlambat</th>
                                        <th className={th}>Izin</th>
                                        <th className={th}>Sakit</th>
                                        <th className={th}>Dinas</th>
                                        <th className={th}>Alpa</th>
                                        <th className={th}>Tanpa ket.</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {rows.map((row) => (
                                        <tr key={row.id}>
                                            <td className="px-3 py-2">
                                                <div className="font-medium">
                                                    {row.name}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {row.roles}
                                                </div>
                                            </td>
                                            <td className={td}>{row.hadir}</td>
                                            <td className={td}>{row.late}</td>
                                            <td className={td}>{row.izin}</td>
                                            <td className={td}>{row.sakit}</td>
                                            <td className={td}>{row.dinas}</td>
                                            <td className={td}>{row.alpha}</td>
                                            <td
                                                className={`${td} ${row.missing > 0 ? 'font-medium text-red-600 dark:text-red-400' : ''}`}
                                            >
                                                {row.missing}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {rows.length === 0 && (
                            <p className="px-6 py-6 text-sm text-muted-foreground">
                                Belum ada akun guru/tendik.
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>

            {recording && (
                <RecordDialog
                    people={people}
                    onClose={() => setRecording(false)}
                />
            )}
        </>
    );
}

StaffAttendanceRecap.layout = {
    breadcrumbs: [{ title: 'Rekap Presensi GTK', href: '/presensi-gtk/rekap' }],
};
