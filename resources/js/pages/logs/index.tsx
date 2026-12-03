import { Head, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { nextPageUrl, previousPageUrl } from '@/lib/pagination';
import type { ActivityLog, Paginated } from '@/types';

type Props = {
    logs: Paginated<ActivityLog>;
    filters: { search: string; module: string };
    modules: string[];
};

const actionVariant: Record<
    string,
    'default' | 'secondary' | 'destructive' | 'outline'
> = {
    create: 'default',
    update: 'secondary',
    delete: 'destructive',
};

export default function LogsPage({ logs, filters, modules }: Props) {
    const [search, setSearch] = useState(filters.search);

    useEffect(() => {
        const timeout = setTimeout(() => {
            if (search !== filters.search) {
                router.get(
                    '/logs',
                    {
                        search: search || undefined,
                        module: filters.module || undefined,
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

    const setModule = (value: string) => {
        router.get(
            '/logs',
            { search: filters.search || undefined, module: value || undefined },
            { preserveState: true, preserveScroll: true },
        );
    };

    const prevUrl = previousPageUrl(logs.links);
    const nextUrl = nextPageUrl(logs.links);

    return (
        <>
            <Head title="Audit Log" />

            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Audit Log</CardTitle>
                        <CardDescription>
                            Riwayat aktivitas penting pengguna dan perubahan
                            data.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex flex-wrap items-center gap-2">
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari deskripsi atau pengguna…"
                                className="max-w-sm"
                            />
                            <Select
                                value={filters.module || 'all'}
                                onValueChange={(value) =>
                                    setModule(value === 'all' ? '' : value)
                                }
                            >
                                <SelectTrigger className="w-48">
                                    <SelectValue placeholder="Semua modul" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        Semua modul
                                    </SelectItem>
                                    {modules.map((module) => (
                                        <SelectItem key={module} value={module}>
                                            {module}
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
                                            Waktu
                                        </th>
                                        <th className="px-3 py-2 font-medium">
                                            Pengguna
                                        </th>
                                        <th className="px-3 py-2 font-medium">
                                            Aksi
                                        </th>
                                        <th className="px-3 py-2 font-medium">
                                            Deskripsi
                                        </th>
                                        <th className="px-3 py-2 font-medium">
                                            IP
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {logs.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="px-3 py-8 text-center text-muted-foreground"
                                            >
                                                Belum ada aktivitas.
                                            </td>
                                        </tr>
                                    ) : (
                                        logs.data.map((log) => (
                                            <tr
                                                key={log.id}
                                                className="border-t hover:bg-muted/30"
                                            >
                                                <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">
                                                    {new Date(
                                                        log.created_at,
                                                    ).toLocaleString('id-ID', {
                                                        dateStyle: 'medium',
                                                        timeStyle: 'short',
                                                    })}
                                                </td>
                                                <td className="px-3 py-2 whitespace-nowrap">
                                                    {log.user?.name ?? 'Sistem'}
                                                </td>
                                                <td className="px-3 py-2">
                                                    <Badge
                                                        variant={
                                                            actionVariant[
                                                                log.action
                                                            ] ?? 'outline'
                                                        }
                                                    >
                                                        {log.action}
                                                    </Badge>
                                                    {log.module && (
                                                        <span className="ml-1 text-xs text-muted-foreground">
                                                            {log.module}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-3 py-2">
                                                    {log.description}
                                                </td>
                                                <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">
                                                    {log.ip_address ?? '—'}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            <span>
                                {logs.total > 0
                                    ? `Menampilkan ${logs.from}–${logs.to} dari ${logs.total} data`
                                    : '0 data'}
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
                                    Halaman {logs.current_page} /{' '}
                                    {logs.last_page}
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
        </>
    );
}

LogsPage.layout = {
    breadcrumbs: [{ title: 'Audit Log', href: '/logs' }],
};
