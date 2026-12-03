import { Head, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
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
import { cn } from '@/lib/utils';
import type { SelectOption } from '@/types';

type Category = 'libur' | 'ujian' | 'rapat' | 'kegiatan' | 'lainnya';

type CalendarEvent = {
    id: number;
    title: string;
    description: string | null;
    category: Category;
    start_date: string;
    end_date: string;
    audience_type: 'all' | 'role' | 'class';
    role_id: number | null;
    class_id: number | null;
    audience: string;
};

type Deadline = {
    id: string;
    title: string;
    date: string;
    subject: string | null;
    class_name: string | null;
};

type Props = {
    month: {
        value: string;
        label: string;
        prev: string;
        next: string;
        first: string;
        days: number;
    };
    events: CalendarEvent[];
    deadlines: Deadline[];
    roleOptions: SelectOption[];
    classOptions: SelectOption[];
};

const categoryLabel: Record<Category, string> = {
    libur: 'Libur',
    ujian: 'Ujian',
    rapat: 'Rapat',
    kegiatan: 'Kegiatan',
    lainnya: 'Lainnya',
};

const categoryDot: Record<Category, string> = {
    libur: 'bg-red-500',
    ujian: 'bg-amber-500',
    rapat: 'bg-sky-500',
    kegiatan: 'bg-emerald-500',
    lainnya: 'bg-slate-400',
};

const weekdays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const selectClass =
    'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

const formatRange = (start: string, end: string) => {
    const options = { day: 'numeric', month: 'short' } as const;
    const from = new Date(start).toLocaleDateString('id-ID', options);

    return start === end
        ? from
        : `${from} – ${new Date(end).toLocaleDateString('id-ID', options)}`;
};

function EventDialog({
    event,
    defaultDate,
    roleOptions,
    classOptions,
    onClose,
}: {
    event: CalendarEvent | null;
    defaultDate: string;
    roleOptions: SelectOption[];
    classOptions: SelectOption[];
    onClose: () => void;
}) {
    const form = useForm({
        title: event?.title ?? '',
        description: event?.description ?? '',
        category: event?.category ?? 'kegiatan',
        start_date: event?.start_date ?? defaultDate,
        end_date: event?.end_date ?? defaultDate,
        audience_type: event?.audience_type ?? 'all',
        role_id: event?.role_id ? String(event.role_id) : '',
        class_id: event?.class_id ? String(event.class_id) : '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const options = { preserveScroll: true, onSuccess: onClose };

        if (event) {
            form.put(`/kalender/${event.id}`, options);
        } else {
            form.post('/kalender', options);
        }
    };

    const error = (key: keyof typeof form.data) =>
        form.errors[key] ? (
            <p className="text-sm text-red-600 dark:text-red-400">
                {form.errors[key]}
            </p>
        ) : null;

    return (
        <Dialog open onOpenChange={(next) => (!next ? onClose() : null)}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>
                        {event ? 'Ubah agenda' : 'Tambah agenda'}
                    </DialogTitle>
                    <DialogDescription>
                        Agenda bertanda Libur menutup input presensi pada
                        tanggal tersebut.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-2">
                        <Label htmlFor="title">Judul</Label>
                        <Input
                            id="title"
                            value={form.data.title}
                            onChange={(e) =>
                                form.setData('title', e.target.value)
                            }
                            required
                        />
                        {error('title')}
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                        <div className="grid gap-2">
                            <Label htmlFor="category">Kategori</Label>
                            <select
                                id="category"
                                value={form.data.category}
                                onChange={(e) =>
                                    form.setData(
                                        'category',
                                        e.target.value as Category,
                                    )
                                }
                                className={selectClass}
                            >
                                {Object.entries(categoryLabel).map(
                                    ([value, label]) => (
                                        <option key={value} value={value}>
                                            {label}
                                        </option>
                                    ),
                                )}
                            </select>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="start_date">Mulai</Label>
                            <Input
                                id="start_date"
                                type="date"
                                value={form.data.start_date}
                                onChange={(e) =>
                                    form.setData('start_date', e.target.value)
                                }
                                required
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="end_date">Selesai</Label>
                            <Input
                                id="end_date"
                                type="date"
                                value={form.data.end_date}
                                onChange={(e) =>
                                    form.setData('end_date', e.target.value)
                                }
                                required
                            />
                        </div>
                    </div>
                    {error('end_date')}
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="audience_type">Audiens</Label>
                            <select
                                id="audience_type"
                                value={form.data.audience_type}
                                onChange={(e) =>
                                    form.setData(
                                        'audience_type',
                                        e.target.value as
                                            | 'all'
                                            | 'role'
                                            | 'class',
                                    )
                                }
                                className={selectClass}
                            >
                                <option value="all">Semua warga sekolah</option>
                                <option value="role">Peran tertentu</option>
                                <option value="class">Kelas tertentu</option>
                            </select>
                        </div>
                        {form.data.audience_type === 'role' && (
                            <div className="grid gap-2">
                                <Label htmlFor="role_id">Peran</Label>
                                <select
                                    id="role_id"
                                    value={form.data.role_id}
                                    onChange={(e) =>
                                        form.setData('role_id', e.target.value)
                                    }
                                    className={selectClass}
                                    required
                                >
                                    <option value="">— Pilih —</option>
                                    {roleOptions.map((option) => (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                                {error('role_id')}
                            </div>
                        )}
                        {form.data.audience_type === 'class' && (
                            <div className="grid gap-2">
                                <Label htmlFor="class_id">Kelas</Label>
                                <select
                                    id="class_id"
                                    value={form.data.class_id}
                                    onChange={(e) =>
                                        form.setData('class_id', e.target.value)
                                    }
                                    className={selectClass}
                                    required
                                >
                                    <option value="">— Pilih —</option>
                                    {classOptions.map((option) => (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                                {error('class_id')}
                            </div>
                        )}
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="description">Keterangan</Label>
                        <textarea
                            id="description"
                            rows={3}
                            value={form.data.description}
                            onChange={(e) =>
                                form.setData('description', e.target.value)
                            }
                            className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        />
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

export default function CalendarPage({
    month,
    events,
    deadlines,
    roleOptions,
    classOptions,
}: Props) {
    const can = useCan();
    const [editing, setEditing] = useState<CalendarEvent | 'new' | null>(null);
    const [deleting, setDeleting] = useState<CalendarEvent | null>(null);

    const days = useMemo(() => {
        const first = new Date(`${month.first}T00:00:00`);
        const offset = (first.getDay() + 6) % 7;
        const cells: (string | null)[] = Array.from(
            { length: offset },
            () => null,
        );

        for (let day = 1; day <= month.days; day++) {
            cells.push(`${month.value}-${String(day).padStart(2, '0')}`);
        }

        while (cells.length % 7 !== 0) {
            cells.push(null);
        }

        return cells;
    }, [month]);

    const today = new Date().toISOString().slice(0, 10);
    const eventsOn = (date: string) =>
        events.filter(
            (event) => event.start_date <= date && event.end_date >= date,
        );
    const deadlinesOn = (date: string) =>
        deadlines.filter((deadline) => deadline.date === date);

    const go = (value: string) =>
        router.get('/kalender', { bulan: value }, { preserveScroll: true });

    return (
        <>
            <Head title="Kalender Akademik" />

            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="flex flex-col gap-4 space-y-0 md:flex-row md:items-start md:justify-between">
                        <div>
                            <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                Kalender Akademik
                            </div>
                            <CardTitle className="mt-1 text-xl capitalize">
                                {month.label}
                            </CardTitle>
                            <CardDescription>
                                Agenda sekolah serta tenggat tugas dan tagihan
                                yang relevan untuk Anda.
                            </CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button
                                size="icon"
                                variant="outline"
                                onClick={() => go(month.prev)}
                                aria-label="Bulan sebelumnya"
                            >
                                <ChevronLeft className="size-4" />
                            </Button>
                            <Button
                                size="icon"
                                variant="outline"
                                onClick={() => go(month.next)}
                                aria-label="Bulan berikutnya"
                            >
                                <ChevronRight className="size-4" />
                            </Button>
                            {can('calendar.create') && (
                                <Button
                                    size="sm"
                                    onClick={() => setEditing('new')}
                                >
                                    <Plus className="size-4" />
                                    Tambah Agenda
                                </Button>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-7 overflow-hidden rounded-md border text-xs">
                            {weekdays.map((day) => (
                                <div
                                    key={day}
                                    className="bg-muted/50 px-2 py-1.5 text-center font-medium"
                                >
                                    {day}
                                </div>
                            ))}
                            {days.map((date, index) => {
                                const dayEvents = date ? eventsOn(date) : [];
                                const dayDeadlines = date
                                    ? deadlinesOn(date)
                                    : [];
                                const holiday = dayEvents.some(
                                    (event) => event.category === 'libur',
                                );

                                return (
                                    <div
                                        key={date ?? `empty-${index}`}
                                        className={cn(
                                            'min-h-20 border-t p-1.5 sm:min-h-24',
                                            index % 7 !== 0 && 'border-l',
                                            !date && 'bg-muted/20',
                                            holiday &&
                                                'bg-red-50 dark:bg-red-950/30',
                                        )}
                                    >
                                        {date && (
                                            <>
                                                <div
                                                    className={cn(
                                                        'mb-1 text-right tabular-nums',
                                                        date === today &&
                                                            'font-bold text-primary',
                                                        (index % 7 === 6 ||
                                                            holiday) &&
                                                            'text-red-600 dark:text-red-400',
                                                    )}
                                                >
                                                    {Number(date.slice(8))}
                                                </div>
                                                <div className="space-y-0.5">
                                                    {dayEvents
                                                        .slice(0, 3)
                                                        .map((event) => (
                                                            <div
                                                                key={event.id}
                                                                className="flex items-center gap-1 truncate"
                                                                title={
                                                                    event.title
                                                                }
                                                            >
                                                                <span
                                                                    className={cn(
                                                                        'size-1.5 shrink-0 rounded-full',
                                                                        categoryDot[
                                                                            event
                                                                                .category
                                                                        ],
                                                                    )}
                                                                />
                                                                <span className="truncate">
                                                                    {
                                                                        event.title
                                                                    }
                                                                </span>
                                                            </div>
                                                        ))}
                                                    {dayDeadlines.length >
                                                        0 && (
                                                        <div className="truncate text-muted-foreground">
                                                            {
                                                                dayDeadlines.length
                                                            }{' '}
                                                            tenggat
                                                        </div>
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                        <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
                            {Object.entries(categoryLabel).map(
                                ([value, label]) => (
                                    <span
                                        key={value}
                                        className="flex items-center gap-1"
                                    >
                                        <span
                                            className={cn(
                                                'size-2 rounded-full',
                                                categoryDot[value as Category],
                                            )}
                                        />
                                        {label}
                                    </span>
                                ),
                            )}
                        </div>
                    </CardContent>
                </Card>

                <div className="grid gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Agenda bulan ini</CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            {events.length === 0 ? (
                                <p className="px-6 pb-6 text-sm text-muted-foreground">
                                    Tidak ada agenda.
                                </p>
                            ) : (
                                <ul className="divide-y">
                                    {events.map((event) => (
                                        <li
                                            key={event.id}
                                            className="flex items-start justify-between gap-3 px-6 py-3 text-sm"
                                        >
                                            <div className="min-w-0">
                                                <div className="font-medium">
                                                    {event.title}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {formatRange(
                                                        event.start_date,
                                                        event.end_date,
                                                    )}{' '}
                                                    · {event.audience}
                                                </div>
                                                {event.description && (
                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                        {event.description}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex shrink-0 items-center gap-1">
                                                <Badge variant="outline">
                                                    {
                                                        categoryLabel[
                                                            event.category
                                                        ]
                                                    }
                                                </Badge>
                                                {can('calendar.update') && (
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        onClick={() =>
                                                            setEditing(event)
                                                        }
                                                        aria-label={`Ubah ${event.title}`}
                                                    >
                                                        <Pencil className="size-4" />
                                                    </Button>
                                                )}
                                                {can('calendar.delete') && (
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        onClick={() =>
                                                            setDeleting(event)
                                                        }
                                                        aria-label={`Hapus ${event.title}`}
                                                    >
                                                        <Trash2 className="size-4" />
                                                    </Button>
                                                )}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Tenggat</CardTitle>
                            <CardDescription>
                                Tugas dari kelas yang Anda ikuti, ajar, atau
                                pantau, serta jatuh tempo tagihan anak.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                            {deadlines.length === 0 ? (
                                <p className="px-6 pb-6 text-sm text-muted-foreground">
                                    Tidak ada tenggat bulan ini.
                                </p>
                            ) : (
                                <ul className="divide-y">
                                    {deadlines.map((deadline) => (
                                        <li
                                            key={deadline.id}
                                            className="flex items-center justify-between gap-3 px-6 py-2 text-sm"
                                        >
                                            <div className="min-w-0">
                                                <div className="truncate font-medium">
                                                    {deadline.title}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {deadline.subject ?? '—'} ·{' '}
                                                    {deadline.class_name ?? '—'}
                                                </div>
                                            </div>
                                            <span className="shrink-0 text-xs text-muted-foreground">
                                                {formatRange(
                                                    deadline.date,
                                                    deadline.date,
                                                )}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>

            {editing && (
                <EventDialog
                    event={editing === 'new' ? null : editing}
                    defaultDate={
                        today.startsWith(month.value) ? today : month.first
                    }
                    roleOptions={roleOptions}
                    classOptions={classOptions}
                    onClose={() => setEditing(null)}
                />
            )}

            <Dialog
                open={deleting !== null}
                onOpenChange={(next) => (!next ? setDeleting(null) : null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Hapus agenda</DialogTitle>
                        <DialogDescription>
                            Agenda “{deleting?.title}” akan dihapus dari
                            kalender.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setDeleting(null)}
                        >
                            Batal
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() =>
                                deleting &&
                                router.delete(`/kalender/${deleting.id}`, {
                                    preserveScroll: true,
                                    onSuccess: () => setDeleting(null),
                                })
                            }
                        >
                            Hapus
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

CalendarPage.layout = {
    breadcrumbs: [{ title: 'Kalender Akademik', href: '/kalender' }],
};
