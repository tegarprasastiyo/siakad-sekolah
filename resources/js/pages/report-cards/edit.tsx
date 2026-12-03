import { Head, Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { ArrowLeft, LockOpen, Printer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';

type Item = {
    id: number;
    subject: string;
    score: number;
    kkm: number;
    predicate: 'A' | 'B' | 'C' | 'D';
    description: string;
};

type Props = {
    card: {
        id: number;
        status: 'draft' | 'final';
        student: {
            id: number;
            name: string;
            nis: string;
            nisn: string | null;
        } | null;
        class_id: number | null;
        class_name: string | null;
        year: string | null;
        homeroom_note: string | null;
        attendance: { sakit: number; izin: number; alpha: number };
        finalized_at: string | null;
        finalized_by: string | null;
        items: Item[];
    };
    canEdit: boolean;
    canUnlock: boolean;
};

const textareaClass =
    'flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-70';

export default function ReportCardEditPage({
    card,
    canEdit,
    canUnlock,
}: Props) {
    const form = useForm({
        homeroom_note: card.homeroom_note ?? '',
        items: card.items.map((item) => ({
            id: item.id,
            description: item.description,
        })),
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.put(`/rapor/${card.id}`, { preserveScroll: true });
    };

    const setDescription = (index: number, value: string) =>
        form.setData(
            'items',
            form.data.items.map((item, i) =>
                i === index ? { ...item, description: value } : item,
            ),
        );

    return (
        <>
            <Head title={`Rapor ${card.student?.name ?? ''}`} />

            <form onSubmit={submit} className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="flex flex-col gap-4 space-y-0 md:flex-row md:items-start md:justify-between">
                        <div>
                            <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                Rapor · {card.year}
                            </div>
                            <CardTitle className="mt-1 text-xl">
                                {card.student?.name}
                            </CardTitle>
                            <CardDescription>
                                {card.class_name ?? 'Tanpa kelas'} · NIS{' '}
                                {card.student?.nis}
                                {card.student?.nisn
                                    ? ` · NISN ${card.student.nisn}`
                                    : ''}
                            </CardDescription>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            {card.status === 'final' ? (
                                <Badge variant="secondary">
                                    Final
                                    {card.finalized_by
                                        ? ` · ${card.finalized_by}`
                                        : ''}
                                </Badge>
                            ) : (
                                <Badge variant="outline">Draf</Badge>
                            )}
                            <Button size="sm" variant="outline" asChild>
                                <Link
                                    href={`/rapor?kelas=${card.class_id ?? ''}`}
                                >
                                    <ArrowLeft className="size-4" />
                                    Daftar
                                </Link>
                            </Button>
                            <Button size="sm" variant="outline" asChild>
                                <a href={`/rapor/${card.id}/cetak`}>
                                    <Printer className="size-4" />
                                    Cetak
                                </a>
                            </Button>
                            {canUnlock && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                        router.post(
                                            `/rapor/${card.id}/buka-kunci`,
                                            {},
                                            { preserveScroll: true },
                                        )
                                    }
                                >
                                    <LockOpen className="size-4" />
                                    Buka kunci
                                </Button>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent className="grid gap-3 sm:grid-cols-3">
                        <div className="rounded-md border px-4 py-3">
                            <div className="text-xs text-muted-foreground">
                                Sakit
                            </div>
                            <div className="text-lg font-semibold">
                                {card.attendance.sakit} hari
                            </div>
                        </div>
                        <div className="rounded-md border px-4 py-3">
                            <div className="text-xs text-muted-foreground">
                                Izin
                            </div>
                            <div className="text-lg font-semibold">
                                {card.attendance.izin} hari
                            </div>
                        </div>
                        <div className="rounded-md border px-4 py-3">
                            <div className="text-xs text-muted-foreground">
                                Tanpa keterangan
                            </div>
                            <div className="text-lg font-semibold">
                                {card.attendance.alpha} hari
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Nilai & capaian kompetensi</CardTitle>
                        <CardDescription>
                            Nilai akhir dihitung sistem; deskripsi dapat
                            disesuaikan wali kelas sebelum finalisasi.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {card.items.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Belum ada nilai untuk semester ini.
                            </p>
                        ) : (
                            <div className="overflow-x-auto rounded-md border">
                                <table className="w-full text-sm">
                                    <thead className="bg-muted/50 text-left">
                                        <tr>
                                            <th className="px-3 py-2 font-medium">
                                                Mata pelajaran
                                            </th>
                                            <th className="px-3 py-2 text-center font-medium">
                                                Nilai
                                            </th>
                                            <th className="px-3 py-2 text-center font-medium">
                                                Predikat
                                            </th>
                                            <th className="px-3 py-2 font-medium">
                                                Deskripsi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {card.items.map((item, index) => (
                                            <tr
                                                key={item.id}
                                                className="border-t align-top"
                                            >
                                                <td className="px-3 py-2">
                                                    <div className="font-medium">
                                                        {item.subject}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        KKM {item.kkm}
                                                    </div>
                                                </td>
                                                <td className="px-3 py-2 text-center tabular-nums">
                                                    {Math.round(item.score)}
                                                </td>
                                                <td className="px-3 py-2 text-center">
                                                    <Badge
                                                        variant={
                                                            item.predicate ===
                                                            'D'
                                                                ? 'destructive'
                                                                : 'outline'
                                                        }
                                                    >
                                                        {item.predicate}
                                                    </Badge>
                                                </td>
                                                <td className="min-w-72 px-3 py-2">
                                                    <textarea
                                                        rows={2}
                                                        value={
                                                            form.data.items[
                                                                index
                                                            ]?.description ?? ''
                                                        }
                                                        onChange={(e) =>
                                                            setDescription(
                                                                index,
                                                                e.target.value,
                                                            )
                                                        }
                                                        disabled={!canEdit}
                                                        aria-label={`Deskripsi ${item.subject}`}
                                                        className={
                                                            textareaClass
                                                        }
                                                    />
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Catatan wali kelas</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-2">
                            <Label htmlFor="homeroom_note" className="sr-only">
                                Catatan wali kelas
                            </Label>
                            <textarea
                                id="homeroom_note"
                                rows={4}
                                value={form.data.homeroom_note}
                                onChange={(e) =>
                                    form.setData(
                                        'homeroom_note',
                                        e.target.value,
                                    )
                                }
                                disabled={!canEdit}
                                className={textareaClass}
                            />
                            {form.errors.homeroom_note && (
                                <p className="text-sm text-red-600 dark:text-red-400">
                                    {form.errors.homeroom_note}
                                </p>
                            )}
                        </div>
                        {canEdit && (
                            <div className="flex justify-end">
                                <Button
                                    type="submit"
                                    disabled={form.processing}
                                >
                                    {form.processing ? 'Menyimpan…' : 'Simpan'}
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </form>
        </>
    );
}

ReportCardEditPage.layout = {
    breadcrumbs: [{ title: 'Rapor', href: '/rapor' }],
};
