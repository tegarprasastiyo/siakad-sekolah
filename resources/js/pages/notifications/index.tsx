import { Head, router } from '@inertiajs/react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { NotificationItem, Paginated } from '@/types';

type Props = {
    notifications: Paginated<NotificationItem>;
    unreadCount: number;
};

const categoryLabels: Record<string, string> = {
    pengumuman: 'Pengumuman',
    akademik: 'Akademik',
    keuangan: 'Keuangan',
    kedisiplinan: 'Kedisiplinan',
    sistem: 'Sistem',
    umum: 'Umum',
};

function formatDate(value: string): string {
    return new Date(value).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });
}

export default function NotificationsPage({
    notifications,
    unreadCount,
}: Props) {
    const goto = (page: number) => {
        router.get(
            '/notifications',
            { page },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    return (
        <>
            <Head title="Notifikasi" />

            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="flex flex-row items-start justify-between space-y-0">
                        <div>
                            <CardTitle>Notifikasi</CardTitle>
                            <CardDescription>
                                {unreadCount > 0
                                    ? `${unreadCount} notifikasi belum dibaca`
                                    : 'Semua notifikasi sudah dibaca'}
                            </CardDescription>
                        </div>
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={unreadCount === 0}
                            onClick={() =>
                                router.post(
                                    '/notifications/read-all',
                                    {},
                                    {
                                        preserveScroll: true,
                                    },
                                )
                            }
                        >
                            <CheckCheck className="size-4" />
                            Tandai semua dibaca
                        </Button>
                    </CardHeader>

                    <CardContent className="space-y-3">
                        {notifications.data.length === 0 ? (
                            <div className="flex flex-col items-center gap-2 py-10 text-muted-foreground">
                                <Bell className="size-8" />
                                <p className="text-sm">Belum ada notifikasi.</p>
                            </div>
                        ) : (
                            notifications.data.map((item) => {
                                const unread = item.read_at === null;

                                return (
                                    <div
                                        key={item.id}
                                        className={cn(
                                            'flex items-start gap-3 rounded-md border p-3',
                                            unread &&
                                                'border-primary/40 bg-primary/5',
                                        )}
                                    >
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span
                                                    className={cn(
                                                        'rounded-full px-2 py-0.5 text-xs font-medium',
                                                        unread
                                                            ? 'bg-primary text-primary-foreground'
                                                            : 'bg-muted text-muted-foreground',
                                                    )}
                                                >
                                                    {categoryLabels[
                                                        item.data.category ?? ''
                                                    ] ?? 'Umum'}
                                                </span>
                                                <button
                                                    type="button"
                                                    className="truncate text-left text-sm font-medium hover:underline"
                                                    onClick={() =>
                                                        router.get(
                                                            `/notifications/${item.id}/open`,
                                                        )
                                                    }
                                                >
                                                    {item.data.title ??
                                                        'Notifikasi'}
                                                </button>
                                            </div>
                                            {item.data.body && (
                                                <p className="mt-1 text-sm text-muted-foreground">
                                                    {item.data.body}
                                                </p>
                                            )}
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                {formatDate(item.created_at)}
                                            </p>
                                        </div>

                                        {unread && (
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                className="shrink-0"
                                                onClick={() =>
                                                    router.post(
                                                        `/notifications/${item.id}/read`,
                                                        {},
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                            >
                                                <Check className="size-4" />
                                                Tandai dibaca
                                            </Button>
                                        )}
                                    </div>
                                );
                            })
                        )}

                        {notifications.last_page > 1 && (
                            <div className="flex items-center justify-between pt-2 text-sm text-muted-foreground">
                                <span>
                                    Halaman {notifications.current_page} /{' '}
                                    {notifications.last_page}
                                </span>
                                <div className="flex items-center gap-1">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={
                                            notifications.current_page <= 1
                                        }
                                        onClick={() =>
                                            goto(notifications.current_page - 1)
                                        }
                                    >
                                        Sebelumnya
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={
                                            notifications.current_page >=
                                            notifications.last_page
                                        }
                                        onClick={() =>
                                            goto(notifications.current_page + 1)
                                        }
                                    >
                                        Berikutnya
                                    </Button>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

NotificationsPage.layout = {
    breadcrumbs: [{ title: 'Notifikasi', href: '/notifications' }],
};
