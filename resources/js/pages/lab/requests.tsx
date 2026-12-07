import { Link, router, useForm } from '@inertiajs/react';
import { Check, Download, PackageCheck, Send, X } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { rupiah } from '@/components/finance/format';
import FilterSelect from '@/components/master/filter-select';
import MasterPage from '@/components/master/master-page';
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
import { Textarea } from '@/components/ui/textarea';
import { useCan } from '@/hooks/use-can';
import type { Paginated, SelectOption } from '@/types';

type Status = 'diajukan' | 'disetujui' | 'ditolak' | 'terpenuhi';

type RequestRow = {
    id: number;
    room_id: number;
    lab_item_id: number | null;
    item_name: string;
    specification: string | null;
    quantity: number;
    unit: string;
    estimated_price: number | null;
    total_price: number | null;
    reason: string;
    status: Status;
    decision_note: string | null;
    lab: string | null;
    requester: string | null;
    created_at: string;
};

type Shortage = {
    id: number;
    room_id: number;
    name: string;
    specification: string | null;
    unit: string;
    lab: string | null;
    good_count: number;
    required_quantity: number;
    shortage: number;
};

type Props = {
    requests: Paginated<RequestRow>;
    filters: { status: string; lab: string };
    counts: Record<Status, number>;
    open_budget: number;
    shortages: Shortage[];
    labs: SelectOption[];
    statuses: SelectOption[];
};

const STATUS_VARIANT: Record<
    Status,
    'default' | 'secondary' | 'outline' | 'destructive'
> = {
    diajukan: 'outline',
    disetujui: 'default',
    ditolak: 'destructive',
    terpenuhi: 'secondary',
};

const STATUS_LABEL: Record<Status, string> = {
    diajukan: 'Diajukan',
    disetujui: 'Disetujui',
    ditolak: 'Ditolak',
    terpenuhi: 'Terpenuhi',
};

export default function LabRequestsPage({
    requests,
    filters,
    counts,
    open_budget,
    shortages,
    labs,
    statuses,
}: Props) {
    const can = useCan();
    const manage = can('lab_inventory.manage') && labs.length > 0;
    const decide = can('lab_requests.decide');
    const [quick, setQuick] = useState<Shortage | null>(null);
    const [rejecting, setRejecting] = useState<RequestRow | null>(null);

    const query = (next: Partial<Props['filters']> = {}) => {
        const merged = { ...filters, ...next };

        return Object.fromEntries(
            Object.entries(merged).filter(([, value]) => value !== ''),
        );
    };

    const applyFilter = (next: Partial<Props['filters']>) =>
        router.get('/lab/pengajuan', query(next), {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });

    const setStatus = (row: RequestRow, status: Status, note?: string) =>
        router.post(
            `/lab/pengajuan/${row.id}/status`,
            { status, decision_note: note ?? '' },
            { preserveScroll: true },
        );

    return (
        <>
            <MasterPage<RequestRow>
                title="Pengajuan Kebutuhan Lab"
                description={`${counts.diajukan} menunggu keputusan · ${counts.disetujui} disetujui belum datang · perkiraan anggaran terbuka ${rupiah(open_budget)}.`}
                resource="/lab/pengajuan"
                rows={requests}
                hideSearch
                createLabel="Ajukan Barang"
                deleteLabel={(row) => `pengajuan ${row.item_name}`}
                emptyText="Belum ada pengajuan."
                can={{ create: manage, update: false, delete: manage }}
                headerExtra={
                    <Button asChild size="sm" variant="outline">
                        <a
                            href={`/lab/pengajuan/ekspor?${new URLSearchParams(query()).toString()}`}
                        >
                            <Download className="size-4" />
                            Unduh CSV
                        </a>
                    </Button>
                }
                filterBar={
                    <>
                        <FilterSelect
                            value={filters.status}
                            onChange={(value) => applyFilter({ status: value })}
                            options={statuses}
                            placeholder="Semua status"
                        />
                        {labs.length > 1 && (
                            <FilterSelect
                                value={filters.lab}
                                onChange={(value) =>
                                    applyFilter({ lab: value })
                                }
                                options={labs}
                                placeholder="Semua lab"
                            />
                        )}
                    </>
                }
                extraRowActions={(row) => (
                    <>
                        {decide && row.status === 'diajukan' && (
                            <>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setStatus(row, 'disetujui')}
                                >
                                    <Check className="size-4" />
                                    Setujui
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setRejecting(row)}
                                >
                                    <X className="size-4" />
                                    Tolak
                                </Button>
                            </>
                        )}
                        {(decide || manage) && row.status === 'disetujui' && (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                    if (
                                        window.confirm(
                                            `Tandai ${row.item_name} sudah diterima lab? Jangan lupa catat unitnya di Inventaris Alat Lab agar label bisa dicetak.`,
                                        )
                                    ) {
                                        setStatus(row, 'terpenuhi');
                                    }
                                }}
                            >
                                <PackageCheck className="size-4" />
                                Terpenuhi
                            </Button>
                        )}
                    </>
                )}
                columns={[
                    {
                        header: 'Barang',
                        cell: (row) => (
                            <div>
                                <div className="font-medium">
                                    {row.item_name}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    {[row.specification, row.lab]
                                        .filter(Boolean)
                                        .join(' · ')}
                                </div>
                                <div className="mt-1 text-xs text-muted-foreground">
                                    {row.reason}
                                </div>
                            </div>
                        ),
                    },
                    {
                        header: 'Jumlah',
                        cell: (row) => (
                            <span className="tabular-nums">
                                {row.quantity} {row.unit}
                            </span>
                        ),
                        className: 'w-24',
                    },
                    {
                        header: 'Perkiraan',
                        cell: (row) =>
                            row.total_price === null ? (
                                <span className="text-muted-foreground">—</span>
                            ) : (
                                <span className="tabular-nums">
                                    {rupiah(row.total_price)}
                                </span>
                            ),
                        className: 'w-36',
                    },
                    {
                        header: 'Status',
                        cell: (row) => (
                            <div>
                                <Badge variant={STATUS_VARIANT[row.status]}>
                                    {STATUS_LABEL[row.status]}
                                </Badge>
                                {row.decision_note && (
                                    <div className="mt-1 text-xs text-muted-foreground">
                                        {row.decision_note}
                                    </div>
                                )}
                                <div className="mt-1 text-xs text-muted-foreground">
                                    {row.created_at}
                                    {row.requester ? ` · ${row.requester}` : ''}
                                </div>
                            </div>
                        ),
                        className: 'w-48',
                    },
                ]}
                fields={[
                    {
                        name: 'room_id',
                        label: 'Lab',
                        type: 'select',
                        required: true,
                        options: labs,
                        defaultValue:
                            labs.length === 1 ? labs[0].value : undefined,
                    },
                    {
                        name: 'item_name',
                        label: 'Nama Barang',
                        required: true,
                        placeholder: 'Contoh: Blender 2 liter',
                    },
                    { name: 'specification', label: 'Merek / Spesifikasi' },
                    {
                        name: 'quantity',
                        label: 'Jumlah',
                        type: 'number',
                        required: true,
                        defaultValue: 1,
                    },
                    {
                        name: 'unit',
                        label: 'Satuan',
                        required: true,
                        defaultValue: 'unit',
                    },
                    {
                        name: 'estimated_price',
                        label: 'Perkiraan Harga Satuan (Rp)',
                        type: 'number',
                        help: 'Boleh dikosongkan bila belum tahu harganya.',
                    },
                    {
                        name: 'reason',
                        label: 'Alasan / Kegunaan',
                        type: 'textarea',
                        required: true,
                    },
                ]}
            />

            {manage && shortages.length > 0 && (
                <div className="px-4 pb-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Alat di bawah standar</CardTitle>
                            <CardDescription>
                                Unit layak pakai kurang dari standar kebutuhan
                                dan belum ada pengajuan yang berjalan.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ul className="divide-y">
                                {shortages.map((item) => (
                                    <li
                                        key={item.id}
                                        className="flex flex-wrap items-center gap-3 py-2"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <Link
                                                href={`/lab/alat/${item.id}`}
                                                className="font-medium hover:underline"
                                            >
                                                {item.name}
                                            </Link>
                                            <div className="text-xs text-muted-foreground">
                                                {item.lab} · layak{' '}
                                                {item.good_count} dari standar{' '}
                                                {item.required_quantity}
                                            </div>
                                        </div>
                                        <Badge variant="destructive">
                                            Kurang {item.shortage} {item.unit}
                                        </Badge>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => setQuick(item)}
                                        >
                                            <Send className="size-4" />
                                            Ajukan
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        </CardContent>
                    </Card>
                </div>
            )}

            {quick && (
                <QuickRequestDialog
                    item={quick}
                    onClose={() => setQuick(null)}
                />
            )}
            {rejecting && (
                <RejectDialog
                    row={rejecting}
                    onClose={() => setRejecting(null)}
                />
            )}
        </>
    );
}

function QuickRequestDialog({
    item,
    onClose,
}: {
    item: Shortage;
    onClose: () => void;
}) {
    const form = useForm({
        room_id: String(item.room_id),
        lab_item_id: String(item.id),
        item_name: item.name,
        specification: item.specification ?? '',
        quantity: String(item.shortage),
        unit: item.unit,
        estimated_price: '',
        reason: `Unit layak pakai tinggal ${item.good_count} dari standar ${item.required_quantity}.`,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post('/lab/pengajuan', {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent>
                <form onSubmit={submit} className="space-y-4">
                    <DialogHeader>
                        <DialogTitle>Ajukan {item.name}</DialogTitle>
                        <DialogDescription>{item.lab}</DialogDescription>
                    </DialogHeader>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label htmlFor="quick-qty">
                                Jumlah ({item.unit})
                            </Label>
                            <Input
                                id="quick-qty"
                                type="number"
                                min={1}
                                value={form.data.quantity}
                                onChange={(event) =>
                                    form.setData('quantity', event.target.value)
                                }
                            />
                            {form.errors.quantity && (
                                <p className="text-sm text-destructive">
                                    {form.errors.quantity}
                                </p>
                            )}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="quick-price">
                                Harga satuan (Rp)
                            </Label>
                            <Input
                                id="quick-price"
                                type="number"
                                min={0}
                                placeholder="Opsional"
                                value={form.data.estimated_price}
                                onChange={(event) =>
                                    form.setData(
                                        'estimated_price',
                                        event.target.value,
                                    )
                                }
                            />
                            {form.errors.estimated_price && (
                                <p className="text-sm text-destructive">
                                    {form.errors.estimated_price}
                                </p>
                            )}
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="quick-reason">Alasan</Label>
                        <Textarea
                            id="quick-reason"
                            value={form.data.reason}
                            onChange={(event) =>
                                form.setData('reason', event.target.value)
                            }
                        />
                        {form.errors.reason && (
                            <p className="text-sm text-destructive">
                                {form.errors.reason}
                            </p>
                        )}
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            Kirim Pengajuan
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function RejectDialog({
    row,
    onClose,
}: {
    row: RequestRow;
    onClose: () => void;
}) {
    const form = useForm({ status: 'ditolak', decision_note: '' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(`/lab/pengajuan/${row.id}/status`, {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent>
                <form onSubmit={submit} className="space-y-4">
                    <DialogHeader>
                        <DialogTitle>Tolak pengajuan</DialogTitle>
                        <DialogDescription>
                            {row.quantity} {row.unit} {row.item_name}
                            {row.lab ? ` · ${row.lab}` : ''}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-1.5">
                        <Label htmlFor="reject-note">Alasan penolakan</Label>
                        <Textarea
                            id="reject-note"
                            autoFocus
                            value={form.data.decision_note}
                            onChange={(event) =>
                                form.setData(
                                    'decision_note',
                                    event.target.value,
                                )
                            }
                        />
                        {form.errors.decision_note && (
                            <p className="text-sm text-destructive">
                                {form.errors.decision_note}
                            </p>
                        )}
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            variant="destructive"
                            disabled={form.processing}
                        >
                            Tolak
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

LabRequestsPage.layout = {
    breadcrumbs: [
        { title: 'Lab Jurusan', href: '/lab/alat' },
        { title: 'Pengajuan Kebutuhan', href: '/lab/pengajuan' },
    ],
};
