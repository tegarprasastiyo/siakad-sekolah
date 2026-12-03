import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { FileCheck2, Lock, Printer, RefreshCw } from 'lucide-react';
import FilterSelect from '@/components/master/filter-select';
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
import type { SelectOption } from '@/types';

type Row = {
    student_id: number;
    name: string;
    nis: string;
    card_id: number | null;
    status: 'draft' | 'final' | null;
    subjects: number;
    average: number | null;
    alpha: number | null;
};

type Props = {
    classes: SelectOption[];
    currentClass: { id: number; name: string } | null;
    activeYear: { name: string; semester: string } | null;
    rows: Row[];
    canCompose: boolean;
    canUnlock: boolean;
};

export default function ReportCardsPage({
    classes,
    currentClass,
    activeYear,
    rows,
    canCompose,
}: Props) {
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);

    const drafts = rows.filter((row) => row.status === 'draft').length;
    const finals = rows.filter((row) => row.status === 'final').length;

    const post = (url: string, after?: () => void) => {
        setBusy(true);
        router.post(
            url,
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    setBusy(false);
                    after?.();
                },
            },
        );
    };

    return (
        <>
            <Head title="Rapor" />

            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="flex flex-col gap-4 space-y-0 md:flex-row md:items-start md:justify-between">
                        <div>
                            <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                Rapor
                                {activeYear
                                    ? ` · ${activeYear.name} · ${activeYear.semester}`
                                    : ''}
                            </div>
                            <CardTitle className="mt-1 text-xl">
                                {currentClass
                                    ? `Rapor ${currentClass.name}`
                                    : 'Rapor'}
                            </CardTitle>
                            <CardDescription>
                                Draf disusun dari nilai berbobot; setelah
                                finalisasi rapor terkunci dan hanya Waka
                                Kurikulum yang dapat membukanya.
                            </CardDescription>
                        </div>
                        {currentClass && (
                            <div className="flex flex-wrap items-center gap-2">
                                {classes.length > 1 && (
                                    <FilterSelect
                                        value={String(currentClass.id)}
                                        onChange={(value) =>
                                            value &&
                                            router.get(
                                                '/rapor',
                                                { kelas: value },
                                                { replace: true },
                                            )
                                        }
                                        options={classes}
                                        placeholder="Pilih kelas"
                                    />
                                )}
                                {rows.some((row) => row.card_id) && (
                                    <Button size="sm" variant="outline" asChild>
                                        <a
                                            href={`/rapor/kelas/${currentClass.id}/cetak`}
                                        >
                                            <Printer className="size-4" />
                                            Cetak kelas
                                        </a>
                                    </Button>
                                )}
                                {canCompose && (
                                    <>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            disabled={busy || !activeYear}
                                            onClick={() =>
                                                post(
                                                    `/rapor/kelas/${currentClass.id}/susun`,
                                                )
                                            }
                                        >
                                            <RefreshCw className="size-4" />
                                            Susun / perbarui draf
                                        </Button>
                                        <Button
                                            size="sm"
                                            disabled={busy || drafts === 0}
                                            onClick={() => setConfirming(true)}
                                        >
                                            <Lock className="size-4" />
                                            Finalisasi
                                        </Button>
                                    </>
                                )}
                            </div>
                        )}
                    </CardHeader>
                    <CardContent>
                        {!currentClass ? (
                            <p className="text-sm text-muted-foreground">
                                Belum ada kelas yang dapat Anda kelola.
                            </p>
                        ) : (
                            <>
                                <p className="mb-3 text-sm text-muted-foreground">
                                    {rows.length} siswa · {drafts} draf ·{' '}
                                    {finals} final
                                </p>
                                <div className="overflow-x-auto rounded-md border">
                                    <table className="w-full text-sm">
                                        <thead className="bg-muted/50 text-left">
                                            <tr>
                                                <th className="px-3 py-2 font-medium">
                                                    Siswa
                                                </th>
                                                <th className="px-3 py-2 text-center font-medium">
                                                    Mapel
                                                </th>
                                                <th className="px-3 py-2 text-right font-medium">
                                                    Rata-rata
                                                </th>
                                                <th className="px-3 py-2 text-center font-medium">
                                                    Alpa
                                                </th>
                                                <th className="px-3 py-2 font-medium">
                                                    Status
                                                </th>
                                                <th className="px-3 py-2" />
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {rows.length === 0 && (
                                                <tr className="border-t">
                                                    <td
                                                        colSpan={6}
                                                        className="px-3 py-6 text-center text-muted-foreground"
                                                    >
                                                        Belum ada siswa aktif.
                                                    </td>
                                                </tr>
                                            )}
                                            {rows.map((row) => (
                                                <tr
                                                    key={row.student_id}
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
                                                        {row.subjects}
                                                    </td>
                                                    <td className="px-3 py-2 text-right tabular-nums">
                                                        {row.average ?? '—'}
                                                    </td>
                                                    <td className="px-3 py-2 text-center tabular-nums">
                                                        {row.alpha ?? '—'}
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        {row.status ===
                                                        'final' ? (
                                                            <Badge variant="secondary">
                                                                <FileCheck2 className="size-3" />
                                                                Final
                                                            </Badge>
                                                        ) : row.status ===
                                                          'draft' ? (
                                                            <Badge variant="outline">
                                                                Draf
                                                            </Badge>
                                                        ) : (
                                                            <span className="text-xs text-muted-foreground">
                                                                Belum disusun
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-2 text-right">
                                                        {row.card_id && (
                                                            <Button
                                                                size="sm"
                                                                variant="ghost"
                                                                asChild
                                                            >
                                                                <Link
                                                                    href={`/rapor/${row.card_id}`}
                                                                >
                                                                    Buka
                                                                </Link>
                                                            </Button>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>

            {currentClass && (
                <Dialog
                    open={confirming}
                    onOpenChange={(next) =>
                        !next ? setConfirming(false) : null
                    }
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Finalisasi rapor</DialogTitle>
                            <DialogDescription>
                                {drafts} draf rapor kelas {currentClass.name}{' '}
                                akan dikunci. Setelah itu nilai dan deskripsi
                                tidak dapat diubah kecuali dibuka oleh Waka
                                Kurikulum.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <Button
                                variant="outline"
                                onClick={() => setConfirming(false)}
                                disabled={busy}
                            >
                                Batal
                            </Button>
                            <Button
                                disabled={busy}
                                onClick={() =>
                                    post(
                                        `/rapor/kelas/${currentClass.id}/finalisasi`,
                                        () => setConfirming(false),
                                    )
                                }
                            >
                                {busy ? 'Memproses…' : 'Finalisasi'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </>
    );
}

ReportCardsPage.layout = {
    breadcrumbs: [{ title: 'Rapor', href: '/rapor' }],
};
