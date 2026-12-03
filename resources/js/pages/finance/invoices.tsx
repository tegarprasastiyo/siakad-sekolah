import { Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import {
    AlarmClock,
    BadgeCheck,
    FilePlus2,
    Receipt,
    Wallet,
} from 'lucide-react';
import {
    formatDate,
    invoiceStatusVariant,
    rupiah,
    today,
} from '@/components/finance/format';
import type { InvoiceStatus } from '@/components/finance/format';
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
import type { Paginated, SelectOption } from '@/types';

type InvoiceRow = {
    id: number;
    number: string;
    title: string;
    student: { id: number; name: string; nis: string } | null;
    class_name: string | null;
    amount: number;
    discount: number;
    paid: number;
    remaining: number;
    due_date: string;
    status: InvoiceStatus;
    status_label: string;
    overdue: boolean;
    pending_count: number;
};

type FeeOption = SelectOption & {
    cycle: 'bulanan' | 'semester' | 'tahunan' | 'sekali';
    amount: number;
    active: boolean;
};

type Filters = { search: string; kelas: string; status: string; jenis: string };

type Props = {
    invoices: Paginated<InvoiceRow>;
    filters: Filters;
    summary: {
        billed: number;
        received: number;
        overdue: number;
        pending: number;
    };
    classOptions: SelectOption[];
    feeTypes: FeeOption[];
};

const statusOptions: SelectOption[] = [
    { value: 'belum', label: 'Belum dibayar' },
    { value: 'sebagian', label: 'Dibayar sebagian' },
    { value: 'terlambat', label: 'Lewat jatuh tempo' },
    { value: 'lunas', label: 'Lunas' },
    { value: 'batal', label: 'Dibatalkan' },
];

const selectClass =
    'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

function GenerateDialog({
    feeTypes,
    classOptions,
    onClose,
}: {
    feeTypes: FeeOption[];
    classOptions: SelectOption[];
    onClose: () => void;
}) {
    const active = feeTypes.filter((fee) => fee.active);
    const form = useForm<{
        fee_type_id: string;
        class_ids: string[];
        period: string;
        due_date: string;
        amount: string;
    }>({
        fee_type_id: active[0] ? String(active[0].value) : '',
        class_ids: [],
        period: today().slice(0, 7),
        due_date: today().slice(0, 8) + '10',
        amount: active[0] ? String(active[0].amount) : '',
    });
    const fee = active.find(
        (option) => String(option.value) === form.data.fee_type_id,
    );
    const allSelected =
        classOptions.length > 0 &&
        form.data.class_ids.length === classOptions.length;

    const toggleClass = (id: string, checked: boolean) =>
        form.setData(
            'class_ids',
            checked
                ? [...form.data.class_ids, id]
                : form.data.class_ids.filter((value) => value !== id),
        );

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post('/keuangan/tagihan/buat-massal', {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    const error = (key: string) => {
        const message = (form.errors as Record<string, string | undefined>)[
            key
        ];

        return message ? (
            <p className="text-sm text-red-600 dark:text-red-400">{message}</p>
        ) : null;
    };

    return (
        <Dialog open onOpenChange={(next) => (!next ? onClose() : null)}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Buat tagihan massal</DialogTitle>
                    <DialogDescription>
                        Satu tagihan untuk setiap siswa aktif di kelas yang
                        dipilih. Siswa yang sudah punya tagihan jenis dan
                        periode yang sama dilewati.
                    </DialogDescription>
                </DialogHeader>
                {active.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        Belum ada jenis biaya aktif. Tambahkan dulu di menu
                        Jenis Biaya.
                    </p>
                ) : (
                    <form onSubmit={submit} className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="fee_type_id">Jenis biaya</Label>
                                <select
                                    id="fee_type_id"
                                    value={form.data.fee_type_id}
                                    onChange={(event) => {
                                        const next = active.find(
                                            (option) =>
                                                String(option.value) ===
                                                event.target.value,
                                        );
                                        form.setData((data) => ({
                                            ...data,
                                            fee_type_id: event.target.value,
                                            amount: next
                                                ? String(next.amount)
                                                : data.amount,
                                            period:
                                                next?.cycle === 'bulanan'
                                                    ? today().slice(0, 7)
                                                    : next?.cycle === 'sekali'
                                                      ? ''
                                                      : data.period,
                                        }));
                                    }}
                                    className={selectClass}
                                >
                                    {active.map((option) => (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                                {error('fee_type_id')}
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="period">Periode</Label>
                                <Input
                                    id="period"
                                    type={
                                        fee?.cycle === 'bulanan'
                                            ? 'month'
                                            : 'text'
                                    }
                                    value={form.data.period}
                                    onChange={(event) =>
                                        form.setData(
                                            'period',
                                            event.target.value,
                                        )
                                    }
                                    placeholder={
                                        fee?.cycle === 'sekali'
                                            ? 'Boleh kosong'
                                            : 'Contoh: 2026/2027'
                                    }
                                />
                                {error('period')}
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="amount">Nominal (Rp)</Label>
                                <Input
                                    id="amount"
                                    type="number"
                                    min={1}
                                    value={form.data.amount}
                                    onChange={(event) =>
                                        form.setData(
                                            'amount',
                                            event.target.value,
                                        )
                                    }
                                    required
                                />
                                {error('amount')}
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="due_date">Jatuh tempo</Label>
                                <Input
                                    id="due_date"
                                    type="date"
                                    value={form.data.due_date}
                                    onChange={(event) =>
                                        form.setData(
                                            'due_date',
                                            event.target.value,
                                        )
                                    }
                                    required
                                />
                                {error('due_date')}
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <div className="flex items-center justify-between">
                                <Label>Kelas</Label>
                                <button
                                    type="button"
                                    className="text-xs font-medium text-primary hover:underline"
                                    onClick={() =>
                                        form.setData(
                                            'class_ids',
                                            allSelected
                                                ? []
                                                : classOptions.map((option) =>
                                                      String(option.value),
                                                  ),
                                        )
                                    }
                                >
                                    {allSelected
                                        ? 'Kosongkan'
                                        : 'Pilih semua kelas'}
                                </button>
                            </div>
                            <div className="grid max-h-48 gap-2 overflow-y-auto rounded-md border p-3 sm:grid-cols-2">
                                {classOptions.map((option) => {
                                    const id = String(option.value);

                                    return (
                                        <label
                                            key={id}
                                            className="flex cursor-pointer items-center gap-2 text-sm"
                                        >
                                            <Checkbox
                                                checked={form.data.class_ids.includes(
                                                    id,
                                                )}
                                                onCheckedChange={(checked) =>
                                                    toggleClass(
                                                        id,
                                                        checked === true,
                                                    )
                                                }
                                            />
                                            {option.label}
                                        </label>
                                    );
                                })}
                            </div>
                            {error('class_ids')}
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
                            <Button
                                type="submit"
                                disabled={
                                    form.processing ||
                                    form.data.class_ids.length === 0
                                }
                            >
                                {form.processing
                                    ? 'Menyimpan…'
                                    : 'Buat tagihan'}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}

export default function InvoicesPage({
    invoices,
    filters,
    summary,
    classOptions,
    feeTypes,
}: Props) {
    const can = useCan();
    const [generating, setGenerating] = useState(false);

    const apply = (key: keyof Filters, value: string) =>
        router.get(
            '/keuangan/tagihan',
            {
                search: filters.search || undefined,
                kelas: filters.kelas || undefined,
                status: filters.status || undefined,
                jenis: filters.jenis || undefined,
                [key]: value || undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );

    return (
        <>
            <div className="grid gap-4 px-4 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    icon={Receipt}
                    label="Total tagihan"
                    value={rupiah(summary.billed)}
                    hint="Setelah potongan, tanpa yang dibatalkan"
                />
                <StatCard
                    icon={Wallet}
                    label="Sudah diterima"
                    value={rupiah(summary.received)}
                />
                <StatCard
                    icon={AlarmClock}
                    label="Lewat jatuh tempo"
                    value={summary.overdue}
                    hint="Tagihan belum lunas"
                />
                <StatCard
                    icon={BadgeCheck}
                    label="Menunggu verifikasi"
                    value={summary.pending}
                    hint="Bukti transfer dari orang tua"
                />
            </div>

            <MasterPage<InvoiceRow>
                title="Tagihan Siswa"
                description="Tagihan per siswa. Pembayaran dicatat atau diverifikasi dari halaman detail tagihan."
                resource="/keuangan/tagihan"
                rows={invoices}
                searchValue={filters.search}
                searchPlaceholder="Cari nama atau NIS siswa…"
                emptyText="Belum ada tagihan."
                can={{ create: false, update: false, delete: false }}
                headerExtra={
                    can('invoices.create') ? (
                        <Button size="sm" onClick={() => setGenerating(true)}>
                            <FilePlus2 className="size-4" />
                            Buat Tagihan Massal
                        </Button>
                    ) : undefined
                }
                filterBar={
                    <div className="flex flex-wrap gap-2">
                        <FilterSelect
                            value={filters.kelas}
                            onChange={(value) => apply('kelas', value)}
                            options={classOptions}
                            placeholder="Semua kelas"
                        />
                        <FilterSelect
                            value={filters.status}
                            onChange={(value) => apply('status', value)}
                            options={statusOptions}
                            placeholder="Semua status"
                        />
                        <FilterSelect
                            value={filters.jenis}
                            onChange={(value) => apply('jenis', value)}
                            options={feeTypes}
                            placeholder="Semua jenis biaya"
                        />
                    </div>
                }
                extraRowActions={(row) => (
                    <Button size="sm" variant="outline" asChild>
                        <Link href={`/keuangan/tagihan/${row.id}`}>Detail</Link>
                    </Button>
                )}
                fields={[]}
                columns={[
                    {
                        header: 'Siswa',
                        cell: (row) => (
                            <div>
                                <div className="font-medium">
                                    {row.student?.name ?? '—'}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    {row.class_name ?? 'Tanpa kelas'} ·{' '}
                                    {row.student?.nis}
                                </div>
                            </div>
                        ),
                    },
                    {
                        header: 'Tagihan',
                        cell: (row) => (
                            <div>
                                <div>{row.title}</div>
                                <div className="text-xs text-muted-foreground">
                                    {row.number}
                                </div>
                            </div>
                        ),
                    },
                    {
                        header: 'Jatuh tempo',
                        cell: (row) => (
                            <span
                                className={
                                    row.overdue
                                        ? 'font-medium text-red-600 dark:text-red-400'
                                        : undefined
                                }
                            >
                                {formatDate(row.due_date)}
                            </span>
                        ),
                        className: 'w-28 whitespace-nowrap',
                    },
                    {
                        header: 'Sisa',
                        cell: (row) => (
                            <div className="tabular-nums">
                                <div className="font-medium">
                                    {rupiah(row.remaining)}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    dari {rupiah(row.amount - row.discount)}
                                </div>
                            </div>
                        ),
                        className: 'w-36',
                    },
                    {
                        header: 'Status',
                        cell: (row) => (
                            <div className="flex flex-wrap gap-1">
                                <Badge
                                    variant={invoiceStatusVariant[row.status]}
                                >
                                    {row.status_label}
                                </Badge>
                                {row.pending_count > 0 && (
                                    <Badge variant="secondary">
                                        {row.pending_count} bukti baru
                                    </Badge>
                                )}
                            </div>
                        ),
                        className: 'w-40',
                    },
                ]}
            />

            {generating && (
                <GenerateDialog
                    feeTypes={feeTypes}
                    classOptions={classOptions}
                    onClose={() => setGenerating(false)}
                />
            )}
        </>
    );
}

InvoicesPage.layout = {
    breadcrumbs: [
        { title: 'Keuangan', href: '/keuangan/tagihan' },
        { title: 'Tagihan Siswa', href: '/keuangan/tagihan' },
    ],
};
