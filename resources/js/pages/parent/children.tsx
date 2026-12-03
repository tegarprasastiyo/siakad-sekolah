import { Head, Link, router, useForm } from '@inertiajs/react';
import type { FormEvent, ReactNode } from 'react';
import { useState } from 'react';
import {
    CalendarCheck,
    ChevronLeft,
    ChevronRight,
    ClipboardList,
    Megaphone,
    MessageSquare,
    Percent,
    UserRound,
} from 'lucide-react';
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
import { cn } from '@/lib/utils';

type Child = {
    id: number;
    name: string;
    nis: string;
    nisn: string | null;
    gender: 'L' | 'P';
    status: string;
    class_name: string | null;
    major_name: string | null;
    homeroom: { name: string; user_id: number | null } | null;
};

type AttendanceStatus = 'hadir' | 'izin' | 'sakit' | 'alpha';

type Props = {
    children: Child[];
    child: Child | null;
    month: { value: string; label: string; prev: string; next: string };
    attendance: {
        days: { date: string; status: AttendanceStatus; note: string | null }[];
        counts: Record<AttendanceStatus, number>;
    } | null;
    grades: {
        subject: string;
        average: number;
        count: number;
        items: { type: string; label: string; score: number }[];
    }[];
    assignments: {
        id: number;
        title: string;
        subject: string | null;
        due_date: string | null;
        max_score: number;
        submitted_at: string | null;
        score: number | null;
    }[];
    announcements: {
        id: number;
        title: string;
        excerpt: string;
        published_at: string | null;
    }[];
    extra: {
        discipline?: {
            points: number;
            records: {
                id: number;
                date: string;
                violation: string;
                points: number;
                action_taken: string | null;
            }[];
        };
        report_cards?: { id: number; label: string; url: string }[];
        invoices?: {
            outstanding: number;
            items: {
                id: number;
                title: string;
                due_date: string | null;
                total: number;
                paid: number;
                status: string;
            }[];
            url: string;
        };
    };
    canMessage: boolean;
};

const STATUS_LABEL: Record<AttendanceStatus, string> = {
    hadir: 'Hadir',
    izin: 'Izin',
    sakit: 'Sakit',
    alpha: 'Alpa',
};

const STATUS_CLASS: Record<AttendanceStatus, string> = {
    hadir: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
    izin: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200',
    sakit: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
    alpha: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
};

function formatDate(value: string | null): string {
    if (!value) {
        return '—';
    }

    return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString(
        'id-ID',
        { day: 'numeric', month: 'short', year: 'numeric' },
    );
}

function rupiah(value: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value);
}

function visit(childId: number, month?: string) {
    router.get(
        '/anak-saya',
        { anak: childId, bulan: month },
        { preserveScroll: true, preserveState: true },
    );
}

function Section({
    title,
    description,
    icon: Icon,
    children,
}: {
    title: string;
    description?: string;
    icon: React.ComponentType<{ className?: string }>;
    children: ReactNode;
}) {
    return (
        <Card>
            <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                    <Icon className="size-4 text-primary" />
                    {title}
                </CardTitle>
                {description && (
                    <CardDescription>{description}</CardDescription>
                )}
            </CardHeader>
            <CardContent className="px-0 pb-2">{children}</CardContent>
        </Card>
    );
}

function Empty({ text }: { text: string }) {
    return <p className="px-6 pb-4 text-sm text-muted-foreground">{text}</p>;
}

function MessageDialog({
    open,
    onClose,
    child,
}: {
    open: boolean;
    onClose: () => void;
    child: Child;
}) {
    const form = useForm({
        recipient_id: String(child.homeroom?.user_id ?? ''),
        subject: `Tentang ${child.name}`,
        body: '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post('/messages', {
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
                    <DialogTitle>Pesan ke wali kelas</DialogTitle>
                    <DialogDescription>
                        Kepada {child.homeroom?.name} — wali kelas{' '}
                        {child.class_name}.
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
                            rows={5}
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

export default function ParentChildrenPage(props: Props) {
    const { children, child, month, attendance, canMessage, extra } = props;
    const [messaging, setMessaging] = useState(false);

    if (!child) {
        return (
            <>
                <Head title="Anak Saya" />
                <div className="flex flex-col gap-4 p-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Anak Saya</CardTitle>
                            <CardDescription>
                                Belum ada data siswa yang tertaut ke akun Anda.
                                Hubungi operator sekolah untuk menautkan akun
                                wali dengan data anak.
                            </CardDescription>
                        </CardHeader>
                    </Card>
                </div>
            </>
        );
    }

    const counts = attendance?.counts ?? {
        hadir: 0,
        izin: 0,
        sakit: 0,
        alpha: 0,
    };
    const pending = props.assignments.filter((a) => !a.submitted_at).length;
    const overall =
        props.grades.length > 0
            ? (
                  props.grades.reduce((sum, g) => sum + g.average, 0) /
                  props.grades.length
              ).toFixed(1)
            : '—';

    return (
        <>
            <Head title={`Anak Saya — ${child.name}`} />
            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <span className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                    Portal Orang Tua
                                </span>
                                <CardTitle className="mt-1 text-xl">
                                    {child.name}
                                </CardTitle>
                                <CardDescription className="mt-1">
                                    NIS {child.nis}
                                    {child.class_name
                                        ? ` · Kelas ${child.class_name}`
                                        : ''}
                                    {child.major_name
                                        ? ` · ${child.major_name}`
                                        : ''}
                                    {child.homeroom
                                        ? ` · Wali kelas ${child.homeroom.name}`
                                        : ''}
                                </CardDescription>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                {children.length > 1 && (
                                    <select
                                        aria-label="Pilih anak"
                                        value={child.id}
                                        onChange={(e) =>
                                            visit(Number(e.target.value))
                                        }
                                        className="flex h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                    >
                                        {children.map((item) => (
                                            <option
                                                key={item.id}
                                                value={item.id}
                                            >
                                                {item.name}
                                            </option>
                                        ))}
                                    </select>
                                )}
                                {canMessage && child.homeroom?.user_id && (
                                    <Button
                                        size="sm"
                                        onClick={() => setMessaging(true)}
                                    >
                                        <MessageSquare className="size-4" />
                                        Pesan wali kelas
                                    </Button>
                                )}
                            </div>
                        </div>
                    </CardHeader>
                </Card>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        icon={CalendarCheck}
                        label={`Hadir — ${month.label}`}
                        value={counts.hadir}
                        hint={`Izin ${counts.izin} · Sakit ${counts.sakit} · Alpa ${counts.alpha}`}
                    />
                    <StatCard
                        icon={Percent}
                        label="Rata-rata nilai"
                        value={overall}
                        hint={`${props.grades.length} mata pelajaran`}
                    />
                    <StatCard
                        icon={ClipboardList}
                        label="Tugas belum dikumpulkan"
                        value={pending}
                    />
                    {extra.discipline ? (
                        <StatCard
                            icon={UserRound}
                            label="Poin kedisiplinan"
                            value={extra.discipline.points}
                        />
                    ) : (
                        <StatCard
                            icon={Megaphone}
                            label="Pengumuman terbaru"
                            value={props.announcements.length}
                        />
                    )}
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                    <Section
                        title="Presensi"
                        description="Catatan kehadiran per hari sekolah."
                        icon={CalendarCheck}
                    >
                        <div className="flex items-center justify-between px-6 pb-3">
                            <Button
                                variant="outline"
                                size="icon"
                                className="size-8"
                                onClick={() => visit(child.id, month.prev)}
                                title="Bulan sebelumnya"
                            >
                                <ChevronLeft className="size-4" />
                            </Button>
                            <span className="text-sm font-medium">
                                {month.label}
                            </span>
                            <Button
                                variant="outline"
                                size="icon"
                                className="size-8"
                                onClick={() => visit(child.id, month.next)}
                                title="Bulan berikutnya"
                            >
                                <ChevronRight className="size-4" />
                            </Button>
                        </div>
                        {attendance && attendance.days.length > 0 ? (
                            <ul className="divide-y">
                                {attendance.days.map((day) => (
                                    <li
                                        key={day.date}
                                        className="flex items-center justify-between gap-3 px-6 py-2 text-sm"
                                    >
                                        <span>{formatDate(day.date)}</span>
                                        <span className="flex items-center gap-2">
                                            {day.note && (
                                                <span className="text-xs text-muted-foreground">
                                                    {day.note}
                                                </span>
                                            )}
                                            <span
                                                className={cn(
                                                    'rounded-md px-2 py-0.5 text-xs font-medium',
                                                    STATUS_CLASS[day.status],
                                                )}
                                            >
                                                {STATUS_LABEL[day.status]}
                                            </span>
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <Empty text="Belum ada catatan presensi bulan ini." />
                        )}
                    </Section>

                    <Section
                        title="Nilai"
                        description="Rata-rata per mata pelajaran tahun ajaran aktif."
                        icon={Percent}
                    >
                        {props.grades.length > 0 ? (
                            <ul className="divide-y">
                                {props.grades.map((grade) => (
                                    <li
                                        key={grade.subject}
                                        className="flex items-center justify-between gap-3 px-6 py-2 text-sm"
                                    >
                                        <div className="min-w-0">
                                            <div className="truncate font-medium">
                                                {grade.subject}
                                            </div>
                                            <div className="truncate text-xs text-muted-foreground">
                                                {grade.items
                                                    .map(
                                                        (item) =>
                                                            `${item.label || item.type} ${item.score}`,
                                                    )
                                                    .join(' · ')}
                                            </div>
                                        </div>
                                        <Badge variant="secondary">
                                            {grade.average}
                                        </Badge>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <Empty text="Belum ada nilai." />
                        )}
                    </Section>

                    <Section
                        title="Tugas"
                        description="Tugas kelas beserta status pengumpulan."
                        icon={ClipboardList}
                    >
                        {props.assignments.length > 0 ? (
                            <ul className="divide-y">
                                {props.assignments.map((assignment) => (
                                    <li
                                        key={assignment.id}
                                        className="flex items-center justify-between gap-3 px-6 py-2 text-sm"
                                    >
                                        <div className="min-w-0">
                                            <div className="truncate font-medium">
                                                {assignment.title}
                                            </div>
                                            <div className="truncate text-xs text-muted-foreground">
                                                {assignment.subject ?? '—'} ·
                                                Tenggat{' '}
                                                {formatDate(
                                                    assignment.due_date,
                                                )}
                                            </div>
                                        </div>
                                        {assignment.score !== null ? (
                                            <Badge>
                                                Dinilai {assignment.score}
                                            </Badge>
                                        ) : assignment.submitted_at ? (
                                            <Badge variant="secondary">
                                                Terkumpul
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline">
                                                Belum dikumpulkan
                                            </Badge>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <Empty text="Belum ada tugas." />
                        )}
                    </Section>

                    <Section
                        title="Pengumuman"
                        description="Untuk seluruh sekolah, orang tua, atau kelas anak."
                        icon={Megaphone}
                    >
                        {props.announcements.length > 0 ? (
                            <ul className="divide-y">
                                {props.announcements.map((item) => (
                                    <li
                                        key={item.id}
                                        className="px-6 py-2 text-sm"
                                    >
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="font-medium">
                                                {item.title}
                                            </span>
                                            <span className="shrink-0 text-xs text-muted-foreground">
                                                {formatDate(item.published_at)}
                                            </span>
                                        </div>
                                        <p className="line-clamp-2 text-xs text-muted-foreground">
                                            {item.excerpt}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <Empty text="Belum ada pengumuman." />
                        )}
                    </Section>

                    {extra.discipline && (
                        <Section
                            title="Kedisiplinan"
                            description="Catatan pelanggaran dan poin dari BK."
                            icon={UserRound}
                        >
                            {extra.discipline.records.length > 0 ? (
                                <ul className="divide-y">
                                    {extra.discipline.records.map((record) => (
                                        <li
                                            key={record.id}
                                            className="flex items-center justify-between gap-3 px-6 py-2 text-sm"
                                        >
                                            <div className="min-w-0">
                                                <div className="truncate font-medium">
                                                    {record.violation}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {formatDate(record.date)}
                                                    {record.action_taken
                                                        ? ` · Tindak lanjut: ${record.action_taken}`
                                                        : ''}
                                                </div>
                                            </div>
                                            <Badge variant="outline">
                                                {record.points} poin
                                            </Badge>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <Empty text="Tidak ada catatan pelanggaran." />
                            )}
                        </Section>
                    )}

                    {extra.invoices && (
                        <Section
                            title="Tagihan"
                            description={`Sisa tagihan ${rupiah(extra.invoices.outstanding)}.`}
                            icon={Percent}
                        >
                            {extra.invoices.items.length > 0 ? (
                                <ul className="divide-y">
                                    {extra.invoices.items.map((invoice) => (
                                        <li
                                            key={invoice.id}
                                            className="flex items-center justify-between gap-3 px-6 py-2 text-sm"
                                        >
                                            <div className="min-w-0">
                                                <div className="truncate font-medium">
                                                    {invoice.title}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    Jatuh tempo{' '}
                                                    {formatDate(
                                                        invoice.due_date,
                                                    )}
                                                </div>
                                            </div>
                                            <span className="text-right text-xs">
                                                <span className="block font-medium">
                                                    {rupiah(
                                                        invoice.total -
                                                            invoice.paid,
                                                    )}
                                                </span>
                                                <span className="text-muted-foreground">
                                                    {invoice.status}
                                                </span>
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <Empty text="Tidak ada tagihan." />
                            )}
                            <div className="px-6 pt-2 pb-2">
                                <Button variant="outline" size="sm" asChild>
                                    <Link href={extra.invoices.url}>
                                        Lihat & bayar tagihan
                                    </Link>
                                </Button>
                            </div>
                        </Section>
                    )}

                    {extra.report_cards && extra.report_cards.length > 0 && (
                        <Section
                            title="Rapor"
                            description="Rapor yang sudah difinalisasi wali kelas."
                            icon={ClipboardList}
                        >
                            <ul className="divide-y">
                                {extra.report_cards.map((card) => (
                                    <li
                                        key={card.id}
                                        className="flex items-center justify-between gap-3 px-6 py-2 text-sm"
                                    >
                                        <span>{card.label}</span>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                        >
                                            <a href={card.url}>Lihat rapor</a>
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        </Section>
                    )}
                </div>
            </div>

            {canMessage && child.homeroom?.user_id && (
                <MessageDialog
                    key={child.id}
                    open={messaging}
                    onClose={() => setMessaging(false)}
                    child={child}
                />
            )}
        </>
    );
}

ParentChildrenPage.layout = {
    breadcrumbs: [{ title: 'Anak Saya', href: '/anak-saya' }],
};
