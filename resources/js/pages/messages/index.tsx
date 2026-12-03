import { FormEvent, useEffect, useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { Inbox, Reply, Search, Send, Trash2 } from 'lucide-react';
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
import { cn } from '@/lib/utils';
import type { Message, Paginated, SelectOption } from '@/types';

type Props = {
    messages: Paginated<Message>;
    box: 'inbox' | 'sent';
    filters: { search: string };
    unreadInbox: number;
    recipients: SelectOption[];
    can: { create: boolean; delete: boolean };
};

function formatDate(value: string): string {
    return new Date(value).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });
}

function ComposeDialog({
    open,
    onClose,
    recipients,
}: {
    open: boolean;
    onClose: () => void;
    recipients: SelectOption[];
}) {
    const form = useForm({
        recipient_id: '',
        subject: '',
        body: '',
    });

    useEffect(() => {
        if (open) {
            form.reset();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post('/messages', {
            preserveScroll: true,
            onSuccess: () => onClose(),
        });
    };

    return (
        <Dialog open={open} onOpenChange={(next) => (!next ? onClose() : null)}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Tulis Pesan</DialogTitle>
                    <DialogDescription>
                        Kirim pesan internal ke pengguna sekolah lain.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-2">
                        <Label htmlFor="recipient_id">Penerima</Label>
                        <select
                            id="recipient_id"
                            value={form.data.recipient_id}
                            onChange={(e) =>
                                form.setData('recipient_id', e.target.value)
                            }
                            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        >
                            <option value="">— Pilih penerima —</option>
                            {recipients.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        {form.errors.recipient_id && (
                            <p className="text-sm text-red-600">
                                {form.errors.recipient_id}
                            </p>
                        )}
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="subject">Subjek</Label>
                        <Input
                            id="subject"
                            value={form.data.subject}
                            onChange={(e) =>
                                form.setData('subject', e.target.value)
                            }
                            placeholder="Subjek pesan"
                        />
                        {form.errors.subject && (
                            <p className="text-sm text-red-600">
                                {form.errors.subject}
                            </p>
                        )}
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="body">Pesan</Label>
                        <textarea
                            id="body"
                            rows={5}
                            value={form.data.body}
                            onChange={(e) =>
                                form.setData('body', e.target.value)
                            }
                            placeholder="Tulis pesan…"
                            className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        />
                        {form.errors.body && (
                            <p className="text-sm text-red-600">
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
                            <Send className="size-4" />
                            {form.processing ? 'Mengirim…' : 'Kirim'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function MessagesPage({
    messages,
    box,
    filters,
    unreadInbox,
    recipients,
    can,
}: Props) {
    const [search, setSearch] = useState(filters.search);
    const [composing, setComposing] = useState(false);
    const [selected, setSelected] = useState<Message | null>(null);
    const [replying, setReplying] = useState(false);
    const replyForm = useForm({
        recipient_id: '',
        subject: '',
        body: '',
    });

    useEffect(() => {
        setSearch(filters.search);
    }, [filters.search]);

    useEffect(() => {
        const timeout = setTimeout(() => {
            if (search === filters.search) {
                return;
            }

            router.get(
                '/messages',
                { box, search: search || undefined },
                { preserveState: true, preserveScroll: true, replace: true },
            );
        }, 400);

        return () => clearTimeout(timeout);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    const switchBox = (next: 'inbox' | 'sent') => {
        router.get(
            '/messages',
            { box: next, search: filters.search || undefined },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const openMessage = (message: Message) => {
        setSelected(message);
        setReplying(false);

        if (box === 'inbox' && message.read_at === null) {
            router.post(
                `/messages/${message.id}/read`,
                {},
                { preserveState: true, preserveScroll: true },
            );
        }
    };

    const removeMessage = (message: Message) => {
        router.delete(`/messages/${message.id}`, {
            preserveScroll: true,
            onSuccess: () => setSelected(null),
        });
    };

    const startReply = () => {
        if (!selected) {
            return;
        }

        const other = box === 'inbox' ? selected.sender : selected.recipient;

        if (!other) {
            return;
        }

        replyForm.setData({
            recipient_id: String(other.id),
            subject: selected.subject.startsWith('Re:')
                ? selected.subject
                : `Re: ${selected.subject}`,
            body: '',
        });
        setReplying(true);
    };

    const sendReply = (event: FormEvent) => {
        event.preventDefault();

        replyForm.post('/messages', {
            preserveScroll: true,
            onSuccess: () => {
                setReplying(false);
                setSelected(null);
            },
        });
    };

    const counterpart = (message: Message) =>
        box === 'inbox' ? message.sender : message.recipient;

    return (
        <>
            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="flex flex-row items-start justify-between space-y-0">
                        <div>
                            <CardTitle>Pesan</CardTitle>
                            <CardDescription>
                                Pesan internal antar pengguna sekolah
                                {unreadInbox > 0 &&
                                    ` — ${unreadInbox} belum dibaca`}
                            </CardDescription>
                        </div>
                        {can.create && (
                            <Button
                                size="sm"
                                onClick={() => setComposing(true)}
                            >
                                <Send className="size-4" />
                                Tulis Pesan
                            </Button>
                        )}
                    </CardHeader>

                    <CardContent className="space-y-4">
                        <div className="flex flex-wrap items-center gap-3">
                            <div className="flex items-center gap-1 rounded-md border p-1">
                                <Button
                                    size="sm"
                                    variant={
                                        box === 'inbox' ? 'secondary' : 'ghost'
                                    }
                                    onClick={() => switchBox('inbox')}
                                >
                                    <Inbox className="size-4" />
                                    Masuk
                                    {unreadInbox > 0 && (
                                        <span className="ml-1 rounded-full bg-red-600 px-1.5 text-[10px] font-medium text-white">
                                            {unreadInbox}
                                        </span>
                                    )}
                                </Button>
                                <Button
                                    size="sm"
                                    variant={
                                        box === 'sent' ? 'secondary' : 'ghost'
                                    }
                                    onClick={() => switchBox('sent')}
                                >
                                    <Send className="size-4" />
                                    Terkirim
                                </Button>
                            </div>

                            <div className="relative max-w-sm flex-1">
                                <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari subjek atau isi pesan…"
                                    className="pl-8"
                                />
                            </div>
                        </div>

                        <div className="overflow-x-auto rounded-md border">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/50 text-left">
                                    <tr>
                                        <th className="px-3 py-2 font-medium">
                                            {box === 'inbox'
                                                ? 'Pengirim'
                                                : 'Penerima'}
                                        </th>
                                        <th className="px-3 py-2 font-medium">
                                            Subjek
                                        </th>
                                        <th className="px-3 py-2 font-medium whitespace-nowrap">
                                            Tanggal
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {messages.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={3}
                                                className="px-3 py-8 text-center text-muted-foreground"
                                            >
                                                Tidak ada pesan.
                                            </td>
                                        </tr>
                                    ) : (
                                        messages.data.map((message) => {
                                            const unread =
                                                box === 'inbox' &&
                                                message.read_at === null;

                                            return (
                                                <tr
                                                    key={message.id}
                                                    onClick={() =>
                                                        openMessage(message)
                                                    }
                                                    className={cn(
                                                        'cursor-pointer border-t hover:bg-muted/30',
                                                        unread &&
                                                            'bg-primary/5',
                                                    )}
                                                >
                                                    <td className="px-3 py-2">
                                                        <span
                                                            className={cn(
                                                                unread &&
                                                                    'font-semibold',
                                                            )}
                                                        >
                                                            {counterpart(
                                                                message,
                                                            )?.name ?? '—'}
                                                        </span>
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        <span
                                                            className={cn(
                                                                unread &&
                                                                    'font-semibold',
                                                            )}
                                                        >
                                                            {message.subject}
                                                        </span>
                                                        <span className="ml-2 text-xs text-muted-foreground">
                                                            {message.body
                                                                .length > 60
                                                                ? `${message.body.slice(0, 60)}…`
                                                                : message.body}
                                                        </span>
                                                    </td>
                                                    <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">
                                                        {formatDate(
                                                            message.created_at,
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {messages.last_page > 1 && (
                            <div className="flex items-center justify-between text-sm text-muted-foreground">
                                <span>
                                    Halaman {messages.current_page} /{' '}
                                    {messages.last_page}
                                </span>
                                <div className="flex items-center gap-1">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={messages.current_page <= 1}
                                        onClick={() =>
                                            router.get(
                                                '/messages',
                                                {
                                                    box,
                                                    page:
                                                        messages.current_page -
                                                        1,
                                                },
                                                {
                                                    preserveState: true,
                                                    preserveScroll: true,
                                                },
                                            )
                                        }
                                    >
                                        Sebelumnya
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={
                                            messages.current_page >=
                                            messages.last_page
                                        }
                                        onClick={() =>
                                            router.get(
                                                '/messages',
                                                {
                                                    box,
                                                    page:
                                                        messages.current_page +
                                                        1,
                                                },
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
                        )}
                    </CardContent>
                </Card>
            </div>

            {can.create && (
                <ComposeDialog
                    open={composing}
                    onClose={() => setComposing(false)}
                    recipients={recipients}
                />
            )}

            <Dialog
                open={selected !== null}
                onOpenChange={(next) => (!next ? setSelected(null) : null)}
            >
                <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
                    {selected && (
                        <>
                            <DialogHeader>
                                <DialogTitle>{selected.subject}</DialogTitle>
                                <DialogDescription>
                                    {box === 'inbox' ? 'Dari' : 'Ke'}{' '}
                                    {counterpart(selected)?.name} ·{' '}
                                    {formatDate(selected.created_at)}
                                </DialogDescription>
                            </DialogHeader>

                            <div className="rounded-md border bg-muted/30 p-3 text-sm whitespace-pre-wrap">
                                {selected.body}
                            </div>

                            {replying ? (
                                <form
                                    onSubmit={sendReply}
                                    className="space-y-3"
                                >
                                    <Label htmlFor="reply">Balasan</Label>
                                    <textarea
                                        id="reply"
                                        rows={4}
                                        value={replyForm.data.body}
                                        onChange={(e) =>
                                            replyForm.setData(
                                                'body',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Tulis balasan…"
                                        className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                    />
                                    <div className="flex justify-end gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setReplying(false)}
                                        >
                                            Batal
                                        </Button>
                                        <Button
                                            type="submit"
                                            size="sm"
                                            disabled={
                                                replyForm.data.body.trim() ===
                                                ''
                                            }
                                        >
                                            <Send className="size-4" />
                                            Kirim Balasan
                                        </Button>
                                    </div>
                                </form>
                            ) : (
                                <DialogFooter>
                                    {can.delete && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                removeMessage(selected)
                                            }
                                        >
                                            <Trash2 className="size-4" />
                                            Hapus
                                        </Button>
                                    )}
                                    <Button size="sm" onClick={startReply}>
                                        <Reply className="size-4" />
                                        Balas
                                    </Button>
                                </DialogFooter>
                            )}
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

MessagesPage.layout = {
    breadcrumbs: [{ title: 'Pesan', href: '/messages' }],
};
