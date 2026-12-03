import { useEffect, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Search, UserCheck } from 'lucide-react';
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
import { useCan } from '@/hooks/use-can';
import { nextPageUrl, previousPageUrl } from '@/lib/pagination';
import type { Paginated } from '@/types';

type GtkRow = {
    type: 'guru' | 'tendik';
    type_label: string;
    id: number;
    name: string;
    nip: string | null;
    position: string | null;
    employment_status: 'pns' | 'pppk' | 'honorer';
};

type Props = {
    rows: Paginated<GtkRow>;
    filters: { search: string };
};

const RESOURCE = '/gtk/non-aktif';
const ACTIVATE_URL = '/gtk/non-aktif/activate';

export default function GtkNonAktifPage({ rows, filters }: Props) {
    const can = useCan();
    const [search, setSearch] = useState(filters.search);
    const [activating, setActivating] = useState<GtkRow | null>(null);
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        setSearch(filters.search);
    }, [filters.search]);

    useEffect(() => {
        if (search === filters.search) {
            return;
        }

        const timeout = setTimeout(() => {
            router.get(
                RESOURCE,
                { search: search || undefined },
                { preserveState: true, preserveScroll: true, replace: true },
            );
        }, 400);

        return () => clearTimeout(timeout);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    const canActivate = (row: GtkRow) =>
        can(row.type === 'guru' ? 'teachers.update' : 'staff.update');

    const confirmActivate = () => {
        if (!activating) {
            return;
        }

        setProcessing(true);
        router.post(
            ACTIVATE_URL,
            { type: activating.type, id: activating.id },
            {
                preserveScroll: true,
                onFinish: () => {
                    setProcessing(false);
                    setActivating(null);
                },
            },
        );
    };

    return (
        <>
            <Head title="GTK Non-Aktif" />

            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader>
                        <CardTitle>GTK Non-Aktif</CardTitle>
                        <CardDescription>
                            Daftar guru dan tenaga kependidikan berstatus
                            nonaktif. Aktifkan kembali untuk memulihkan status.
                        </CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-4">
                        <div className="relative max-w-sm">
                            <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama, NIP, atau jabatan…"
                                className="pl-8"
                            />
                        </div>

                        <div className="overflow-x-auto rounded-md border">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/50 text-left">
                                    <tr>
                                        <th className="px-3 py-2 font-medium whitespace-nowrap">
                                            Tipe
                                        </th>
                                        <th className="w-44 px-3 py-2 font-medium whitespace-nowrap">
                                            NIP/NUPTK
                                        </th>
                                        <th className="px-3 py-2 font-medium whitespace-nowrap">
                                            Nama
                                        </th>
                                        <th className="px-3 py-2 font-medium whitespace-nowrap">
                                            Jabatan
                                        </th>
                                        <th className="px-3 py-2 font-medium whitespace-nowrap">
                                            Kepegawaian
                                        </th>
                                        <th className="px-3 py-2 text-right font-medium whitespace-nowrap">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={6}
                                                className="px-3 py-8 text-center text-muted-foreground"
                                            >
                                                Tidak ada GTK non-aktif.
                                            </td>
                                        </tr>
                                    ) : (
                                        rows.data.map((row) => (
                                            <tr
                                                key={`${row.type}-${row.id}`}
                                                className="border-t hover:bg-muted/30"
                                            >
                                                <td className="px-3 py-2 align-middle">
                                                    <Badge
                                                        variant={
                                                            row.type === 'guru'
                                                                ? 'default'
                                                                : 'secondary'
                                                        }
                                                    >
                                                        {row.type_label}
                                                    </Badge>
                                                </td>
                                                <td className="w-44 px-3 py-2 align-middle">
                                                    {row.nip ?? '—'}
                                                </td>
                                                <td className="px-3 py-2 align-middle font-medium">
                                                    {row.name}
                                                </td>
                                                <td className="px-3 py-2 align-middle">
                                                    {row.position ?? '—'}
                                                </td>
                                                <td className="px-3 py-2 align-middle">
                                                    <Badge variant="secondary">
                                                        {row.employment_status.toUpperCase()}
                                                    </Badge>
                                                </td>
                                                <td className="px-3 py-2 text-right align-middle whitespace-nowrap">
                                                    {canActivate(row) ? (
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() =>
                                                                setActivating(
                                                                    row,
                                                                )
                                                            }
                                                        >
                                                            <UserCheck className="size-4" />
                                                            Aktifkan
                                                        </Button>
                                                    ) : (
                                                        <span className="text-xs text-muted-foreground">
                                                            —
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                            <span>
                                {rows.total > 0
                                    ? `Menampilkan ${rows.from}–${rows.to} dari ${rows.total} data`
                                    : '0 data'}
                            </span>
                            <div className="flex items-center gap-1">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={rows.current_page <= 1}
                                    onClick={() => {
                                        const url = previousPageUrl(rows.links);
                                        if (url) {
                                            router.get(
                                                url,
                                                {},
                                                {
                                                    preserveState: true,
                                                    preserveScroll: true,
                                                },
                                            );
                                        }
                                    }}
                                >
                                    Sebelumnya
                                </Button>
                                <span className="px-2">
                                    Halaman {rows.current_page} /{' '}
                                    {rows.last_page}
                                </span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={
                                        rows.current_page >= rows.last_page
                                    }
                                    onClick={() => {
                                        const url = nextPageUrl(rows.links);
                                        if (url) {
                                            router.get(
                                                url,
                                                {},
                                                {
                                                    preserveState: true,
                                                    preserveScroll: true,
                                                },
                                            );
                                        }
                                    }}
                                >
                                    Berikutnya
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Dialog
                open={activating !== null}
                onOpenChange={(next) => (!next ? setActivating(null) : null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Aktifkan kembali GTK?</DialogTitle>
                        <DialogDescription>
                            {activating
                                ? `${activating.type_label} ${activating.name} akan diubah statusnya menjadi aktif.`
                                : ''}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setActivating(null)}
                            disabled={processing}
                        >
                            Batal
                        </Button>
                        <Button onClick={confirmActivate} disabled={processing}>
                            {processing ? 'Mengaktifkan…' : 'Aktifkan'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

GtkNonAktifPage.layout = {
    breadcrumbs: [
        { title: 'GTK', href: '/teachers' },
        { title: 'GTK Non-Aktif', href: '/gtk/non-aktif' },
    ],
};
