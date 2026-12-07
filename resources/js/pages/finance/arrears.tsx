import { Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import {
    BellRing,
    Download,
    FileText,
    FileWarning,
    Receipt,
    Users,
    Wallet,
} from 'lucide-react';
import { formatDate, rupiah } from '@/components/finance/format';
import FilterSelect from '@/components/master/filter-select';
import MasterPage from '@/components/master/master-page';
import StatCard from '@/components/stat-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import type { Paginated, SelectOption } from '@/types';

type Row = {
    id: number;
    name: string;
    nis: string;
    class_name: string | null;
    outstanding: number;
    invoices: number;
    oldest_due: string;
    days_late: number;
    has_contacts: boolean;
    last_reminded_at: string | null;
    last_letter: { id: number; number: string; issued_on: string } | null;
};

type Filters = {
    search: string;
    kelas: string;
    jenis: string;
    cakupan: 'terlambat' | 'semua';
};

type Props = {
    rows: Paginated<Row>;
    filters: Filters;
    summary: {
        students: number;
        outstanding: number;
        invoices: number;
        letters_this_month: number;
    };
    classOptions: SelectOption[];
    feeTypes: SelectOption[];
    defaultPayBy: string;
};

const scopes: { value: Filters['cakupan']; label: string }[] = [
    { value: 'terlambat', label: 'Lewat jatuh tempo' },
    { value: 'semua', label: 'Semua belum lunas' },
];

const errorText = (message: string | undefined) =>
    message ? (
        <p className="text-sm text-red-600 dark:text-red-400">{message}</p>
    ) : null;

function RemindDialog({
    ids,
    onClose,
    onDone,
}: {
    ids: number[];
    onClose: () => void;
    onDone: () => void;
}) {
    const form = useForm({ student_ids: ids });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post('/keuangan/tunggakan/ingatkan', {
            preserveScroll: true,
            onSuccess: () => {
                onDone();
                onClose();
            },
        });
    };

    return (
        <Dialog open onOpenChange={(next) => (!next ? onClose() : null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Kirim pengingat tunggakan</DialogTitle>
                    <DialogDescription>
                        Pengingat untuk {ids.length} siswa dikirim ke akun siswa
                        dan orang tua/wali yang tertaut: lewat lonceng
                        notifikasi, email, dan WhatsApp bila aktif. Isinya hanya
                        jumlah tagihan dan total yang lewat jatuh tempo.
                    </DialogDescription>
                </DialogHeader>
                <p className="text-sm text-muted-foreground">
                    Siswa yang sudah diingatkan dalam 24 jam terakhir, tidak
                    punya akun siswa/orang tua, atau tidak lagi menunggak akan
                    dilewati.
                </p>
                {errorText(form.errors.student_ids)}
                <form onSubmit={submit}>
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
                            {form.processing ? 'Mengirim…' : 'Kirim pengingat'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function IssueDialog({
    ids,
    defaultPayBy,
    onClose,
}: {
    ids: number[];
    defaultPayBy: string;
    onClose: () => void;
}) {
    const form = useForm({
        student_ids: ids,
        pay_by: defaultPayBy,
        notify: true,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post('/keuangan/tunggakan/surat', { onSuccess: onClose });
    };

    return (
        <Dialog open onOpenChange={(next) => (!next ? onClose() : null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Terbitkan surat tunggakan</DialogTitle>
                    <DialogDescription>
                        Satu surat bernomor untuk setiap siswa dari {ids.length}{' '}
                        yang dipilih, berisi rincian tagihan yang sudah lewat
                        jatuh tempo. Isi surat dibekukan saat terbit; setelah
                        itu halaman cetak terbuka.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-2">
                        <Label htmlFor="pay_by">Batas pelunasan</Label>
                        <Input
                            id="pay_by"
                            type="date"
                            value={form.data.pay_by}
                            onChange={(event) =>
                                form.setData('pay_by', event.target.value)
                            }
                            required
                        />
                        {errorText(form.errors.pay_by)}
                    </div>
                    <label className="flex cursor-pointer items-start gap-2 text-sm">
                        <Checkbox
                            checked={form.data.notify}
                            onCheckedChange={(checked) =>
                                form.setData('notify', checked === true)
                            }
                            className="mt-0.5"
                        />
                        <span>
                            Kabari siswa dan orang tua bahwa surat telah terbit
                        </span>
                    </label>
                    {errorText(form.errors.student_ids)}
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
                            {form.processing
                                ? 'Menerbitkan…'
                                : 'Terbitkan & cetak'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function ArrearsPage({
    rows,
    filters,
    summary,
    classOptions,
    feeTypes,
    defaultPayBy,
}: Props) {
    const can = useCan();
    const canManage = can('arrears.manage');
    const [selected, setSelected] = useState<number[]>([]);
    const [dialog, setDialog] = useState<'remind' | 'issue' | null>(null);

    const pageIds = rows.data.map((row) => row.id);
    const allOnPage =
        pageIds.length > 0 && pageIds.every((id) => selected.includes(id));

    const apply = (key: keyof Filters, value: string) => {
        setSelected([]);
        router.get(
            '/keuangan/tunggakan',
            {
                search: filters.search || undefined,
                kelas: filters.kelas || undefined,
                jenis: filters.jenis || undefined,
                cakupan: filters.cakupan === 'semua' ? 'semua' : undefined,
                [key]: value || undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const toggle = (id: number, checked: boolean) =>
        setSelected((current) =>
            checked
                ? [...current, id]
                : current.filter((value) => value !== id),
        );

    const exportQuery = new URLSearchParams(
        Object.entries({
            search: filters.search,
            kelas: filters.kelas,
            jenis: filters.jenis,
            cakupan: filters.cakupan === 'semua' ? 'semua' : '',
        }).filter(([, value]) => value !== ''),
    ).toString();

    return (
        <>
            <div className="grid gap-4 px-4 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    icon={Users}
                    label="Siswa menunggak"
                    value={summary.students}
                    hint={
                        filters.cakupan === 'terlambat'
                            ? 'Lewat jatuh tempo'
                            : 'Termasuk yang belum jatuh tempo'
                    }
                />
                <StatCard
                    icon={Wallet}
                    label="Total tunggakan"
                    value={rupiah(summary.outstanding)}
                />
                <StatCard
                    icon={Receipt}
                    label="Tagihan belum lunas"
                    value={summary.invoices}
                />
                <StatCard
                    icon={FileText}
                    label="Surat terbit bulan ini"
                    value={summary.letters_this_month}
                />
            </div>

            <MasterPage<Row>
                title="Rekap Tunggakan"
                description="Sisa tagihan per siswa, diurutkan dari yang terbesar. Pengingat dan surat hanya memuat tagihan yang sudah lewat jatuh tempo."
                resource="/keuangan/tunggakan"
                rows={rows}
                searchValue={filters.search}
                searchPlaceholder="Cari nama atau NIS siswa…"
                emptyText="Tidak ada tunggakan untuk filter ini."
                can={{ create: false, update: false, delete: false }}
                headerExtra={
                    <div className="flex flex-wrap gap-2">
                        {canManage && (
                            <>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={selected.length === 0}
                                    onClick={() => setDialog('remind')}
                                >
                                    <BellRing className="size-4" />
                                    Kirim pengingat
                                    {selected.length > 0
                                        ? ` (${selected.length})`
                                        : ''}
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={selected.length === 0}
                                    onClick={() => setDialog('issue')}
                                >
                                    <FileWarning className="size-4" />
                                    Terbitkan surat
                                    {selected.length > 0
                                        ? ` (${selected.length})`
                                        : ''}
                                </Button>
                            </>
                        )}
                        <Button size="sm" asChild>
                            <a
                                href={`/keuangan/tunggakan/ekspor${exportQuery ? `?${exportQuery}` : ''}`}
                            >
                                <Download className="size-4" />
                                Ekspor CSV
                            </a>
                        </Button>
                    </div>
                }
                filterBar={
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="flex flex-wrap gap-1 rounded-md bg-muted p-1">
                            {scopes.map((scope) => (
                                <button
                                    key={scope.value}
                                    type="button"
                                    onClick={() =>
                                        apply('cakupan', scope.value)
                                    }
                                    className={cn(
                                        'rounded px-3 py-1 text-sm font-medium transition-colors',
                                        filters.cakupan === scope.value
                                            ? 'bg-background shadow-xs'
                                            : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    {scope.label}
                                </button>
                            ))}
                        </div>
                        <FilterSelect
                            value={filters.kelas}
                            onChange={(value) => apply('kelas', value)}
                            options={classOptions}
                            placeholder="Semua kelas"
                        />
                        <FilterSelect
                            value={filters.jenis}
                            onChange={(value) => apply('jenis', value)}
                            options={feeTypes}
                            placeholder="Semua jenis biaya"
                        />
                        {canManage && pageIds.length > 0 && (
                            <Button
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                    setSelected((current) =>
                                        allOnPage
                                            ? current.filter(
                                                  (id) => !pageIds.includes(id),
                                              )
                                            : [
                                                  ...new Set([
                                                      ...current,
                                                      ...pageIds,
                                                  ]),
                                              ],
                                    )
                                }
                            >
                                {allOnPage
                                    ? 'Batal pilih halaman ini'
                                    : 'Pilih semua di halaman ini'}
                            </Button>
                        )}
                    </div>
                }
                extraRowActions={(row) =>
                    can('payments.create') ? (
                        <Button size="sm" variant="outline" asChild>
                            <Link href={`/keuangan/kasir?siswa=${row.id}`}>
                                Bayar
                            </Link>
                        </Button>
                    ) : null
                }
                fields={[]}
                columns={[
                    ...(canManage
                        ? [
                              {
                                  header: '',
                                  cell: (row: Row) => (
                                      <Checkbox
                                          aria-label={`Pilih ${row.name}`}
                                          checked={selected.includes(row.id)}
                                          onCheckedChange={(checked) =>
                                              toggle(row.id, checked === true)
                                          }
                                      />
                                  ),
                                  className: 'w-10',
                              },
                          ]
                        : []),
                    {
                        header: 'Siswa',
                        cell: (row) => (
                            <div>
                                <div className="font-medium">{row.name}</div>
                                <div className="text-xs text-muted-foreground">
                                    {row.class_name ?? 'Tanpa kelas'} ·{' '}
                                    {row.nis}
                                </div>
                            </div>
                        ),
                    },
                    {
                        header: 'Tunggakan',
                        cell: (row) => (
                            <div className="tabular-nums">
                                <div className="font-medium">
                                    {rupiah(row.outstanding)}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    {row.invoices} tagihan
                                </div>
                            </div>
                        ),
                        className: 'w-36',
                    },
                    {
                        header: 'Jatuh tempo tertua',
                        cell: (row) => (
                            <div>
                                <div>{formatDate(row.oldest_due)}</div>
                                {row.days_late > 0 && (
                                    <div className="text-xs font-medium text-red-600 dark:text-red-400">
                                        Terlambat {row.days_late} hari
                                    </div>
                                )}
                            </div>
                        ),
                        className: 'w-40 whitespace-nowrap',
                    },
                    {
                        header: 'Tindak lanjut',
                        cell: (row) => (
                            <div className="flex flex-col items-start gap-1 text-xs">
                                {!row.has_contacts && (
                                    <Badge variant="outline">
                                        Tanpa akun siswa/ortu
                                    </Badge>
                                )}
                                <span className="text-muted-foreground">
                                    {row.last_reminded_at
                                        ? `Diingatkan ${formatDate(row.last_reminded_at.slice(0, 10))}`
                                        : 'Belum diingatkan manual'}
                                </span>
                                {row.last_letter && (
                                    <Link
                                        href={`/keuangan/tunggakan/surat?ids=${row.last_letter.id}`}
                                        className="font-medium text-primary hover:underline"
                                    >
                                        Surat {row.last_letter.number}
                                    </Link>
                                )}
                            </div>
                        ),
                        className: 'w-48',
                    },
                ]}
            />

            {dialog === 'remind' && (
                <RemindDialog
                    ids={selected}
                    onClose={() => setDialog(null)}
                    onDone={() => setSelected([])}
                />
            )}
            {dialog === 'issue' && (
                <IssueDialog
                    ids={selected}
                    defaultPayBy={defaultPayBy}
                    onClose={() => setDialog(null)}
                />
            )}
        </>
    );
}

ArrearsPage.layout = {
    breadcrumbs: [
        { title: 'Keuangan', href: '/keuangan/tagihan' },
        { title: 'Rekap Tunggakan', href: '/keuangan/tunggakan' },
    ],
};
