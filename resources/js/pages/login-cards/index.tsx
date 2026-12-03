import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { IdCard, KeyRound, Printer, Search } from 'lucide-react';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { useCan } from '@/hooks/use-can';
import { nextPageUrl, previousPageUrl } from '@/lib/pagination';
import type { LoginCard, Paginated } from '@/types';

type Props = {
    cards: Paginated<LoginCard>;
    filters: { search: string; role: string };
    roles: { name: string; label: string }[];
};

const groupVariant: Record<string, 'default' | 'secondary' | 'outline'> = {
    Guru: 'default',
    Tendik: 'secondary',
    Murid: 'outline',
};

function queryString(filters: { search: string; role: string }): string {
    const params = new URLSearchParams();

    if (filters.search) {
        params.set('search', filters.search);
    }

    if (filters.role) {
        params.set('role', filters.role);
    }

    const value = params.toString();

    return value ? `?${value}` : '';
}

export default function LoginCardsPage({
    cards,
    filters,
    roles,
}: Props) {
    const can = useCan();
    const canReset = can('users.update');
    const [search, setSearch] = useState(filters.search);
    const [resetting, setResetting] = useState<LoginCard | null>(null);
    const [processing, setProcessing] = useState(false);

    const confirmReset = () => {
        if (!resetting) {
            return;
        }

        setProcessing(true);
        router.post(
            `/kartu-login/${resetting.id}/reset`,
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    setProcessing(false);
                    setResetting(null);
                },
            },
        );
    };

    useEffect(() => {
        const timeout = setTimeout(() => {
            if (search !== filters.search) {
                router.get(
                    '/kartu-login',
                    {
                        search: search || undefined,
                        role: filters.role || undefined,
                    },
                    {
                        preserveState: true,
                        preserveScroll: true,
                        replace: true,
                    },
                );
            }
        }, 400);

        return () => clearTimeout(timeout);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    const setRole = (value: string) => {
        router.get(
            '/kartu-login',
            {
                search: filters.search || undefined,
                role: value === 'all' ? undefined : value,
            },
            { preserveState: true, preserveScroll: true },
        );
    };

    const prevUrl = previousPageUrl(cards.links);
    const nextUrl = nextPageUrl(cards.links);

    const printUrl = `/kartu-login/cetak${queryString(filters)}`;
    const csvUrl = `/kartu-login/csv${queryString(filters)}`;

    return (
        <>
            <Head title="Kartu Login" />

            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="flex flex-row items-start justify-between space-y-0">
                        <div>
                            <CardTitle>Kartu Login</CardTitle>
                            <CardDescription>
                                Akun login seluruh guru, tendik, dan murid.
                                Setiap akun punya sandi awal sendiri dan wajib
                                menggantinya saat login pertama.
                            </CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button variant="outline" size="sm" asChild>
                                <a href={csvUrl}>
                                    <IdCard className="size-4" />
                                    Unduh CSV
                                </a>
                            </Button>
                            <Button size="sm" asChild>
                                <Link href={printUrl} target="_blank">
                                    <Printer className="size-4" />
                                    Cetak Kartu
                                </Link>
                            </Button>
                        </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative max-w-sm flex-1">
                                <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari nama atau email…"
                                    className="pl-8"
                                />
                            </div>
                            <Select
                                value={filters.role || 'all'}
                                onValueChange={setRole}
                            >
                                <SelectTrigger className="w-44">
                                    <SelectValue placeholder="Semua peran" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        Semua peran
                                    </SelectItem>
                                    {roles.map((role) => (
                                        <SelectItem
                                            key={role.name}
                                            value={role.name}
                                        >
                                            {role.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="overflow-x-auto rounded-md border">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/50 text-left">
                                    <tr>
                                        <th className="px-3 py-2 font-medium">
                                            Nama
                                        </th>
                                        <th className="px-3 py-2 font-medium">
                                            Identitas
                                        </th>
                                        <th className="px-3 py-2 font-medium">
                                            Kelas
                                        </th>
                                        <th className="px-3 py-2 font-medium">
                                            Email
                                        </th>
                                        <th className="px-3 py-2 font-medium">
                                            Sandi
                                        </th>
                                        <th className="px-3 py-2 font-medium">
                                            Peran
                                        </th>
                                        {canReset && (
                                            <th className="px-3 py-2 text-right font-medium whitespace-nowrap">
                                                Aksi
                                            </th>
                                        )}
                                    </tr>
                                </thead>
                                <tbody>
                                    {cards.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={canReset ? 7 : 6}
                                                className="px-3 py-8 text-center text-muted-foreground"
                                            >
                                                Belum ada akun.
                                            </td>
                                        </tr>
                                    ) : (
                                        cards.data.map((card) => (
                                            <tr
                                                key={card.id}
                                                className="border-t hover:bg-muted/30"
                                            >
                                                <td className="px-3 py-2 font-medium">
                                                    {card.name}
                                                </td>
                                                <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">
                                                    {card.identifier || '—'}
                                                </td>
                                                <td className="px-3 py-2 whitespace-nowrap">
                                                    {card.class_name || '—'}
                                                </td>
                                                <td className="px-3 py-2 whitespace-nowrap">
                                                    {card.email}
                                                </td>
                                                <td className="px-3 py-2 font-mono">
                                                    {card.password ?? (
                                                        <span className="font-sans text-xs text-muted-foreground">
                                                            Sudah diganti
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-3 py-2">
                                                    <Badge
                                                        variant={
                                                            groupVariant[
                                                                card.group
                                                            ] ?? 'outline'
                                                        }
                                                    >
                                                        {card.group}
                                                    </Badge>
                                                </td>
                                                {canReset && (
                                                    <td className="px-3 py-2 text-right whitespace-nowrap">
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="size-8"
                                                            onClick={() =>
                                                                setResetting(
                                                                    card,
                                                                )
                                                            }
                                                            title="Reset sandi"
                                                        >
                                                            <KeyRound className="size-4" />
                                                        </Button>
                                                    </td>
                                                )}
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>
                                {cards.total > 0
                                    ? `Menampilkan ${cards.from}–${cards.to} dari ${cards.total} akun`
                                    : '0 akun'}
                            </span>
                            <div className="flex items-center gap-1">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={!prevUrl}
                                    onClick={() =>
                                        prevUrl &&
                                        router.get(
                                            prevUrl,
                                            {},
                                            {
                                                preserveState: true,
                                                preserveScroll: true,
                                            },
                                        )
                                    }
                                >
                                    Sebelumnya
                                </Button>
                                <span className="px-2">
                                    Halaman {cards.current_page} /{' '}
                                    {cards.last_page}
                                </span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={!nextUrl}
                                    onClick={() =>
                                        nextUrl &&
                                        router.get(
                                            nextUrl,
                                            {},
                                            {
                                                preserveState: true,
                                                preserveScroll: true,
                                            },
                                        )
                                    }
                                >
                                    Berikutnya
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Dialog
                open={resetting !== null}
                onOpenChange={(next) => (!next ? setResetting(null) : null)}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Reset sandi?</DialogTitle>
                        <DialogDescription>
                            Sandi {resetting?.name} diganti dengan sandi awal
                            acak yang baru. Pemilik akun wajib menggantinya saat
                            login berikutnya.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setResetting(null)}
                            disabled={processing}
                        >
                            Batal
                        </Button>
                        <Button onClick={confirmReset} disabled={processing}>
                            {processing ? 'Memproses…' : 'Reset sandi'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

LoginCardsPage.layout = {
    breadcrumbs: [{ title: 'Kartu Login', href: '/kartu-login' }],
};
