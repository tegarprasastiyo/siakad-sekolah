import { FormEvent, useEffect, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowDownToLine,
    ArrowLeft,
    ArrowRight,
    Download,
    Hash,
    Stamp,
    FilePlus2,
    Inbox,
    Mail,
    Pencil,
    Plus,
    Search,
    Trash2,
} from 'lucide-react';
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
import { Badge } from '@/components/ui/badge';
import { nextPageUrl, previousPageUrl } from '@/lib/pagination';
import type { Paginated, SelectOption } from '@/types';

type Letter = {
    id: number;
    type: 'masuk' | 'keluar';
    template_key: string | null;
    agenda_number: string | null;
    letter_number: string | null;
    letter_date: string;
    received_sent_date: string | null;
    counterparty: string;
    subject: string;
    status: string;
    notes: string | null;
    attachment_name: string | null;
    attachment_url: string | null;
    creator: { id: number; name: string } | null;
};
type Props = {
    letters: Paginated<Letter>;
    filters: { search: string; type: string; status: string };
    summary: { masuk: number; keluar: number; perlu_tindak_lanjut: number };
    can: { create: boolean; update: boolean; delete: boolean; manage: boolean };
    codes: SelectOption[];
    unit_code: string;
    next_numbers: {
        masuk: Record<string, number>;
        keluar: Record<string, number>;
    };
};
type FormData = {
    type: string;
    agenda_number: string;
    letter_number: string;
    letter_date: string;
    received_sent_date: string;
    counterparty: string;
    subject: string;
    status: string;
    notes: string;
    attachment: File | null;
    remove_attachment: boolean;
    auto_number: boolean;
    classification_code: string;
    unit_code: string;
};
const ROMAN = [
    '',
    'I',
    'II',
    'III',
    'IV',
    'V',
    'VI',
    'VII',
    'VIII',
    'IX',
    'X',
    'XI',
    'XII',
];

const initial: FormData = {
    type: 'masuk',
    agenda_number: '',
    letter_number: '',
    letter_date: new Date(Date.now() - new Date().getTimezoneOffset() * 60_000)
        .toISOString()
        .slice(0, 10),
    received_sent_date: '',
    counterparty: '',
    subject: '',
    status: 'baru',
    notes: '',
    attachment: null,
    remove_attachment: false,
    auto_number: true,
    classification_code: '',
    unit_code: '',
};

function formatDate(value: string | null): string {
    if (!value) return '—';
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(new Date(`${value.slice(0, 10)}T00:00:00`));
}

function statusLabel(status: string): string {
    return (
        (
            {
                baru: 'Baru',
                diproses: 'Diproses',
                selesai: 'Selesai',
                draft: 'Draft',
                terkirim: 'Terkirim',
            } as Record<string, string>
        )[status] ?? status
    );
}

export default function LettersPage({
    letters,
    filters,
    summary,
    can,
    codes,
    unit_code,
    next_numbers,
}: Props) {
    const freshForm = (): FormData => ({
        ...initial,
        classification_code: String(codes[0]?.value ?? ''),
        unit_code,
    });
    const [exportYear, setExportYear] = useState(
        String(new Date().getFullYear()),
    );
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<Letter | null>(null);
    const [searchText, setSearchText] = useState(filters.search);
    const form = useForm<FormData>(initial);

    useEffect(() => setSearchText(filters.search), [filters.search]);

    useEffect(() => {
        const timeout = window.setTimeout(() => {
            if (searchText !== filters.search)
                changeFilter('search', searchText);
        }, 300);
        return () => window.clearTimeout(timeout);
        // Keep search requests debounced while the server filter value stays in sync.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchText]);

    useEffect(() => {
        if (!dialogOpen) return;
        form.setData(
            editing
                ? {
                      type: editing.type,
                      agenda_number: editing.agenda_number ?? '',
                      letter_number: editing.letter_number ?? '',
                      letter_date: editing.letter_date.slice(0, 10),
                      received_sent_date:
                          editing.received_sent_date?.slice(0, 10) ?? '',
                      counterparty: editing.counterparty,
                      subject: editing.subject,
                      status: editing.status,
                      notes: editing.notes ?? '',
                      attachment: null,
                      remove_attachment: false,
                      auto_number: false,
                      classification_code: '',
                      unit_code: '',
                  }
                : freshForm(),
        );
        form.clearErrors();
        // Initialize once when a record is selected or dialog opens.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dialogOpen, editing]);

    const openCreate = () => {
        setEditing(null);
        setDialogOpen(true);
    };
    const openEdit = (row: Letter) => {
        setEditing(row);
        setDialogOpen(true);
    };
    const closeDialog = () => {
        setDialogOpen(false);
        setEditing(null);
        form.reset();
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const options = {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                form.transform((data) => data);
                closeDialog();
            },
        };
        if (editing) {
            form.transform((data) => ({ ...data, _method: 'put' }));
            form.post(`/letters/${editing.id}`, options);
        } else {
            form.post('/letters', options);
        }
    };

    const changeFilter = (key: 'search' | 'type' | 'status', value: string) => {
        const next = { ...filters, [key]: value };
        router.get('/letters', next, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const remove = (row: Letter) => {
        if (
            window.confirm(`Hapus surat “${row.subject}” beserta lampirannya?`)
        ) {
            router.delete(`/letters/${row.id}`, { preserveScroll: true });
        }
    };

    const [previewYear = '', previewMonth = '1'] =
        form.data.letter_date.split('-');
    const previewSequence = String(
        (next_numbers[form.data.type === 'masuk' ? 'masuk' : 'keluar'][
            previewYear
        ] ?? 0) + 1,
    ).padStart(3, '0');
    const keluarAuto =
        !editing && form.data.type === 'keluar' && form.data.auto_number;
    const statuses =
        form.data.type === 'masuk'
            ? [
                  { value: 'baru', label: 'Baru' },
                  { value: 'diproses', label: 'Diproses' },
                  { value: 'selesai', label: 'Selesai' },
              ]
            : [
                  { value: 'draft', label: 'Draft' },
                  { value: 'terkirim', label: 'Terkirim' },
              ];

    return (
        <>
            <Head title="Surat Masuk & Keluar" />
            <div className="space-y-6 p-4 md:p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
                            <Inbox className="size-4" /> Tata Usaha
                        </div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Surat Masuk & Keluar
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Agenda surat, tindak lanjut, dan arsip lampiran
                            dalam satu tempat.
                        </p>
                    </div>
                    {can.create && (
                        <div className="flex flex-wrap gap-2">
                            <div className="flex items-center gap-1">
                                <Input
                                    type="number"
                                    aria-label="Tahun buku agenda"
                                    className="w-24"
                                    min={2000}
                                    max={2100}
                                    value={exportYear}
                                    onChange={(e) =>
                                        setExportYear(e.target.value)
                                    }
                                />
                                <Button asChild variant="outline">
                                    <a
                                        href={`/letters/ekspor?${new URLSearchParams({ tahun: exportYear, ...(filters.type ? { type: filters.type } : {}) }).toString()}`}
                                    >
                                        <Download className="mr-2 size-4" />
                                        Buku Agenda
                                    </a>
                                </Button>
                            </div>
                            {can.manage && (
                                <>
                                    <Button asChild variant="outline">
                                        <Link href="/letters/kode">
                                            <Hash className="mr-2 size-4" />
                                            Kode Surat
                                        </Link>
                                    </Button>
                                    <Button asChild variant="outline">
                                        <Link href="/letters/pengaturan">
                                            <Stamp className="mr-2 size-4" />
                                            TTD & Stempel
                                        </Link>
                                    </Button>
                                </>
                            )}
                            <Button asChild>
                                <Link href="/letters/buat">
                                    <FilePlus2 className="mr-2 size-4" />
                                    Buat Surat Digital
                                </Link>
                            </Button>
                            <Button variant="outline" onClick={openCreate}>
                                <Plus className="mr-2 size-4" />
                                Catat Surat
                            </Button>
                        </div>
                    )}
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                    <Card>
                        <CardContent className="flex items-center gap-4 pt-6">
                            <div className="rounded-xl bg-blue-500/10 p-3 text-blue-600">
                                <Inbox className="size-5" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">
                                    Surat Masuk
                                </p>
                                <p className="text-2xl font-semibold">
                                    {summary.masuk}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="flex items-center gap-4 pt-6">
                            <div className="rounded-xl bg-violet-500/10 p-3 text-violet-600">
                                <Mail className="size-5" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">
                                    Surat Keluar
                                </p>
                                <p className="text-2xl font-semibold">
                                    {summary.keluar}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="flex items-center gap-4 pt-6">
                            <div className="rounded-xl bg-amber-500/10 p-3 text-amber-600">
                                <FilePlus2 className="size-5" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">
                                    Perlu Tindak Lanjut
                                </p>
                                <p className="text-2xl font-semibold">
                                    {summary.perlu_tindak_lanjut}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Agenda Surat</CardTitle>
                        <CardDescription>
                            Cari berdasarkan nomor agenda, nomor surat,
                            pengirim/penerima, atau perihal.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-3 md:grid-cols-[1fr_190px_190px]">
                            <div className="relative">
                                <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
                                <Input
                                    className="pl-9"
                                    placeholder="Cari surat…"
                                    value={searchText}
                                    onChange={(event) =>
                                        setSearchText(event.target.value)
                                    }
                                />
                            </div>
                            <select
                                aria-label="Jenis surat"
                                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                                value={filters.type}
                                onChange={(event) =>
                                    changeFilter('type', event.target.value)
                                }
                            >
                                <option value="">Semua jenis</option>
                                <option value="masuk">Surat masuk</option>
                                <option value="keluar">Surat keluar</option>
                            </select>
                            <select
                                aria-label="Status surat"
                                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                                value={filters.status}
                                onChange={(event) =>
                                    changeFilter('status', event.target.value)
                                }
                            >
                                <option value="">Semua status</option>
                                <option value="baru">Baru</option>
                                <option value="diproses">Diproses</option>
                                <option value="selesai">Selesai</option>
                                <option value="draft">Draft</option>
                                <option value="terkirim">Terkirim</option>
                            </select>
                        </div>
                        <div className="overflow-x-auto rounded-lg border">
                            <table className="w-full min-w-[900px] text-left text-sm">
                                <thead className="bg-muted/50 text-xs text-muted-foreground">
                                    <tr>
                                        <th className="px-4 py-3">
                                            Jenis / Nomor Agenda
                                        </th>
                                        <th className="px-4 py-3">Tanggal</th>
                                        <th className="px-4 py-3">
                                            Pengirim / Penerima
                                        </th>
                                        <th className="px-4 py-3">Perihal</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3">Arsip</th>
                                        {(can.update ||
                                            can.delete ||
                                            letters.data.some(
                                                (row) =>
                                                    row.template_key !== null,
                                            )) && (
                                            <th className="px-4 py-3 text-right">
                                                Aksi
                                            </th>
                                        )}
                                    </tr>
                                </thead>
                                <tbody>
                                    {letters.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="px-4 py-12 text-center text-muted-foreground"
                                            >
                                                <Inbox className="mx-auto mb-3 size-8 opacity-40" />
                                                Belum ada surat yang cocok
                                                dengan filter.
                                            </td>
                                        </tr>
                                    ) : (
                                        letters.data.map((row) => (
                                            <tr
                                                key={row.id}
                                                className="border-t align-top hover:bg-muted/20"
                                            >
                                                <td className="px-4 py-3">
                                                    <Badge
                                                        variant={
                                                            row.type === 'masuk'
                                                                ? 'secondary'
                                                                : 'outline'
                                                        }
                                                    >
                                                        {row.type === 'masuk'
                                                            ? 'Masuk'
                                                            : 'Keluar'}
                                                    </Badge>
                                                    <div className="mt-2 font-medium">
                                                        {row.agenda_number ||
                                                            '—'}
                                                    </div>
                                                    <div className="max-w-48 truncate text-xs text-muted-foreground">
                                                        {row.letter_number ||
                                                            'Nomor surat belum diisi'}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 whitespace-nowrap">
                                                    {formatDate(
                                                        row.letter_date,
                                                    )}
                                                    <div className="text-xs text-muted-foreground">
                                                        {row.type === 'masuk'
                                                            ? 'Diterima'
                                                            : 'Dikirim'}{' '}
                                                        {formatDate(
                                                            row.received_sent_date,
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    {row.counterparty}
                                                </td>
                                                <td className="max-w-xs px-4 py-3">
                                                    <div className="font-medium">
                                                        {row.subject}
                                                    </div>
                                                    {row.notes && (
                                                        <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                                                            {row.notes}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <Badge
                                                        variant={
                                                            row.status ===
                                                                'selesai' ||
                                                            row.status ===
                                                                'terkirim'
                                                                ? 'default'
                                                                : 'outline'
                                                        }
                                                    >
                                                        {statusLabel(
                                                            row.status,
                                                        )}
                                                    </Badge>
                                                </td>
                                                <td className="px-4 py-3">
                                                    {row.attachment_url ? (
                                                        <a
                                                            className="inline-flex max-w-44 items-center gap-1.5 text-primary hover:underline"
                                                            href={
                                                                row.attachment_url
                                                            }
                                                        >
                                                            <ArrowDownToLine className="size-4 shrink-0" />
                                                            <span className="truncate">
                                                                {
                                                                    row.attachment_name
                                                                }
                                                            </span>
                                                        </a>
                                                    ) : (
                                                        <span className="text-muted-foreground">
                                                            —
                                                        </span>
                                                    )}
                                                </td>
                                                {(can.update ||
                                                    can.delete ||
                                                    row.template_key !==
                                                        null) && (
                                                    <td className="px-4 py-3 text-right whitespace-nowrap">
                                                        {row.template_key && (
                                                            <Button
                                                                asChild
                                                                variant="ghost"
                                                                size="sm"
                                                            >
                                                                <Link
                                                                    href={`/letters/${row.id}/cetak`}
                                                                >
                                                                    Lihat /
                                                                    Cetak
                                                                </Link>
                                                            </Button>
                                                        )}
                                                        {can.update &&
                                                            !row.template_key && (
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    title="Ubah surat"
                                                                    onClick={() =>
                                                                        openEdit(
                                                                            row,
                                                                        )
                                                                    }
                                                                >
                                                                    <Pencil className="size-4" />
                                                                </Button>
                                                            )}
                                                        {can.delete && (
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                title="Hapus surat"
                                                                className="text-destructive"
                                                                onClick={() =>
                                                                    remove(row)
                                                                }
                                                            >
                                                                <Trash2 className="size-4" />
                                                            </Button>
                                                        )}
                                                    </td>
                                                )}
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
                            <span>
                                {letters.total
                                    ? `Menampilkan ${letters.from}–${letters.to} dari ${letters.total} surat`
                                    : '0 surat'}
                            </span>
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={letters.current_page <= 1}
                                    onClick={() => {
                                        const url = previousPageUrl(
                                            letters.links,
                                        );
                                        if (url)
                                            router.get(
                                                url,
                                                {},
                                                {
                                                    preserveState: true,
                                                    preserveScroll: true,
                                                },
                                            );
                                    }}
                                >
                                    <ArrowLeft className="mr-1 size-4" />
                                    Sebelumnya
                                </Button>
                                <span>
                                    {letters.current_page}/{letters.last_page}
                                </span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={
                                        letters.current_page >=
                                        letters.last_page
                                    }
                                    onClick={() => {
                                        const url = nextPageUrl(letters.links);
                                        if (url)
                                            router.get(
                                                url,
                                                {},
                                                {
                                                    preserveState: true,
                                                    preserveScroll: true,
                                                },
                                            );
                                    }}
                                >
                                    Berikutnya
                                    <ArrowRight className="ml-1 size-4" />
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Dialog
                open={dialogOpen}
                onOpenChange={(open) => {
                    if (!open) closeDialog();
                }}
            >
                <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>
                            {editing ? 'Ubah Data Surat' : 'Catat Surat Baru'}
                        </DialogTitle>
                        <DialogDescription>
                            Isi data agenda surat. Lampiran bersifat privat dan
                            hanya bisa diakses pengguna berwenang.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submit} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="letter-type">
                                    Jenis surat *
                                </Label>
                                <select
                                    id="letter-type"
                                    className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                                    value={form.data.type}
                                    onChange={(e) => {
                                        const type = e.target.value;
                                        form.setData((current) => ({
                                            ...current,
                                            type,
                                            status:
                                                type === 'masuk'
                                                    ? 'baru'
                                                    : 'draft',
                                        }));
                                    }}
                                >
                                    {[
                                        ['masuk', 'Surat Masuk'],
                                        ['keluar', 'Surat Keluar'],
                                    ].map(([value, label]) => (
                                        <option key={value} value={value}>
                                            {label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="letter-status">Status *</Label>
                                <select
                                    id="letter-status"
                                    className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                                    value={
                                        statuses.some(
                                            (item) =>
                                                item.value === form.data.status,
                                        )
                                            ? form.data.status
                                            : statuses[0].value
                                    }
                                    onChange={(e) =>
                                        form.setData('status', e.target.value)
                                    }
                                >
                                    {statuses.map((item) => (
                                        <option
                                            key={item.value}
                                            value={item.value}
                                        >
                                            {item.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="agenda-number">
                                    Nomor agenda
                                </Label>
                                <Input
                                    id="agenda-number"
                                    value={form.data.agenda_number}
                                    onChange={(e) =>
                                        form.setData(
                                            'agenda_number',
                                            e.target.value,
                                        )
                                    }
                                    placeholder={
                                        !editing && form.data.type === 'masuk'
                                            ? `Kosongkan: otomatis ${previewSequence} / SM / ${previewYear}`
                                            : 'Contoh: 012/SMK/X/2026'
                                    }
                                />
                                {form.errors.agenda_number && (
                                    <p className="text-xs text-destructive">
                                        {form.errors.agenda_number}
                                    </p>
                                )}
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="letter-number">
                                    Nomor surat
                                </Label>
                                {!editing && form.data.type === 'keluar' && (
                                    <label className="flex items-center gap-2 text-xs">
                                        <input
                                            type="checkbox"
                                            className="accent-primary"
                                            checked={form.data.auto_number}
                                            onChange={(e) =>
                                                form.setData(
                                                    'auto_number',
                                                    e.target.checked,
                                                )
                                            }
                                        />
                                        Beri nomor otomatis
                                    </label>
                                )}
                                {keluarAuto ? (
                                    <p className="rounded-md bg-muted/50 px-3 py-2 font-mono text-xs break-words">
                                        {previewSequence} /{' '}
                                        {form.data.classification_code || '…'} /{' '}
                                        {form.data.unit_code || '…'} /{' '}
                                        {ROMAN[Number(previewMonth)] ?? 'I'} /{' '}
                                        {previewYear}
                                    </p>
                                ) : (
                                    <Input
                                        id="letter-number"
                                        value={form.data.letter_number}
                                        onChange={(e) =>
                                            form.setData(
                                                'letter_number',
                                                e.target.value,
                                            )
                                        }
                                    />
                                )}
                                {form.errors.letter_number && (
                                    <p className="text-xs text-destructive">
                                        {form.errors.letter_number}
                                    </p>
                                )}
                            </div>
                            {keluarAuto && (
                                <>
                                    <div className="grid gap-2">
                                        <Label htmlFor="register-code">
                                            Kode surat *
                                        </Label>
                                        <select
                                            id="register-code"
                                            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                                            value={
                                                form.data.classification_code
                                            }
                                            onChange={(e) =>
                                                form.setData(
                                                    'classification_code',
                                                    e.target.value,
                                                )
                                            }
                                        >
                                            {codes.map((code) => (
                                                <option
                                                    key={code.value}
                                                    value={code.value}
                                                >
                                                    {code.label}
                                                </option>
                                            ))}
                                        </select>
                                        {form.errors.classification_code && (
                                            <p className="text-xs text-destructive">
                                                {
                                                    form.errors
                                                        .classification_code
                                                }
                                            </p>
                                        )}
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="register-unit">
                                            Identitas sekolah *
                                        </Label>
                                        <Input
                                            id="register-unit"
                                            value={form.data.unit_code}
                                            onChange={(e) =>
                                                form.setData(
                                                    'unit_code',
                                                    e.target.value,
                                                )
                                            }
                                            maxLength={80}
                                        />
                                        {form.errors.unit_code && (
                                            <p className="text-xs text-destructive">
                                                {form.errors.unit_code}
                                            </p>
                                        )}
                                    </div>
                                </>
                            )}
                            <div className="grid gap-2">
                                <Label htmlFor="letter-date">
                                    Tanggal surat *
                                </Label>
                                <Input
                                    id="letter-date"
                                    type="date"
                                    value={form.data.letter_date}
                                    onChange={(e) =>
                                        form.setData(
                                            'letter_date',
                                            e.target.value,
                                        )
                                    }
                                />
                                {form.errors.letter_date && (
                                    <p className="text-xs text-destructive">
                                        {form.errors.letter_date}
                                    </p>
                                )}
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="received-date">
                                    Tanggal{' '}
                                    {form.data.type === 'masuk'
                                        ? 'diterima'
                                        : 'dikirim'}
                                </Label>
                                <Input
                                    id="received-date"
                                    type="date"
                                    value={form.data.received_sent_date}
                                    onChange={(e) =>
                                        form.setData(
                                            'received_sent_date',
                                            e.target.value,
                                        )
                                    }
                                />
                                {form.errors.received_sent_date && (
                                    <p className="text-xs text-destructive">
                                        {form.errors.received_sent_date}
                                    </p>
                                )}
                            </div>
                            <div className="grid gap-2 sm:col-span-2">
                                <Label htmlFor="counterparty">
                                    {form.data.type === 'masuk'
                                        ? 'Asal / pengirim'
                                        : 'Tujuan / penerima'}{' '}
                                    *
                                </Label>
                                <Input
                                    id="counterparty"
                                    value={form.data.counterparty}
                                    onChange={(e) =>
                                        form.setData(
                                            'counterparty',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Nama instansi atau pihak terkait"
                                />
                                {form.errors.counterparty && (
                                    <p className="text-xs text-destructive">
                                        {form.errors.counterparty}
                                    </p>
                                )}
                            </div>
                            <div className="grid gap-2 sm:col-span-2">
                                <Label htmlFor="subject">Perihal *</Label>
                                <Input
                                    id="subject"
                                    value={form.data.subject}
                                    onChange={(e) =>
                                        form.setData('subject', e.target.value)
                                    }
                                />
                                {form.errors.subject && (
                                    <p className="text-xs text-destructive">
                                        {form.errors.subject}
                                    </p>
                                )}
                            </div>
                            <div className="grid gap-2 sm:col-span-2">
                                <Label htmlFor="notes">
                                    Catatan / tindak lanjut
                                </Label>
                                <textarea
                                    id="notes"
                                    rows={3}
                                    value={form.data.notes}
                                    onChange={(e) =>
                                        form.setData('notes', e.target.value)
                                    }
                                    className="rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                                    placeholder="Disposisi atau informasi tambahan"
                                />
                                {form.errors.notes && (
                                    <p className="text-xs text-destructive">
                                        {form.errors.notes}
                                    </p>
                                )}
                            </div>
                            <div className="grid gap-2 sm:col-span-2">
                                <Label htmlFor="attachment">
                                    Lampiran (PDF/JPG/PNG, maks. 10 MB)
                                </Label>
                                <Input
                                    id="attachment"
                                    type="file"
                                    accept=".pdf,.jpg,.jpeg,.png"
                                    onChange={(e) =>
                                        form.setData(
                                            'attachment',
                                            e.target.files?.[0] ?? null,
                                        )
                                    }
                                />
                                {editing?.attachment_name && (
                                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                                        Arsip saat ini:{' '}
                                        {editing.attachment_name}
                                        <label className="flex items-center gap-2 text-foreground">
                                            <input
                                                type="checkbox"
                                                checked={
                                                    form.data.remove_attachment
                                                }
                                                onChange={(e) =>
                                                    form.setData(
                                                        'remove_attachment',
                                                        e.target.checked,
                                                    )
                                                }
                                            />
                                            Hapus lampiran
                                        </label>
                                    </div>
                                )}
                                {form.errors.attachment && (
                                    <p className="text-xs text-destructive">
                                        {form.errors.attachment}
                                    </p>
                                )}
                            </div>
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={closeDialog}
                            >
                                Batal
                            </Button>
                            <Button type="submit" disabled={form.processing}>
                                {form.processing
                                    ? 'Menyimpan…'
                                    : 'Simpan Surat'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

LettersPage.layout = {
    breadcrumbs: [
        { title: 'Tata Usaha', href: '/letters' },
        { title: 'Surat Masuk & Keluar', href: '/letters' },
    ],
};
