import { router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Check, Play, X } from 'lucide-react';
import { formatDate } from '@/components/finance/format';
import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useCan } from '@/hooks/use-can';
import { cn } from '@/lib/utils';
import type { Paginated, SelectOption } from '@/types';

type Status = 'dilaporkan' | 'diproses' | 'selesai' | 'ditolak';
type Severity = 'ringan' | 'sedang' | 'berat';

type Report = {
    id: number;
    description: string;
    severity: Severity;
    status: Status;
    target: string;
    reporter: string | null;
    handler: string | null;
    resolution_note: string | null;
    created_at: string | null;
    resolved_at: string | null;
    can_cancel: boolean;
};

type Props = {
    reports: Paginated<Report>;
    filters: { status: string };
    counts: Record<Status, number>;
    severities: SelectOption[];
    rooms: SelectOption[];
    inventories: (SelectOption & { room_id: string | null })[];
    sees_all: boolean;
    can_manage: boolean;
};

const statusLabel: Record<Status, string> = {
    dilaporkan: 'Dilaporkan',
    diproses: 'Diproses',
    selesai: 'Selesai',
    ditolak: 'Ditolak',
};

const statusVariant: Record<
    Status,
    'default' | 'secondary' | 'outline' | 'destructive'
> = {
    dilaporkan: 'default',
    diproses: 'outline',
    selesai: 'secondary',
    ditolak: 'outline',
};

const severityLabel: Record<Severity, string> = {
    ringan: 'Ringan',
    sedang: 'Sedang',
    berat: 'Berat',
};

type Closing = { row: Report; status: 'selesai' | 'ditolak' };

function CloseDialog({
    closing,
    onClose,
}: {
    closing: Closing;
    onClose: () => void;
}) {
    const rejecting = closing.status === 'ditolak';
    const form = useForm({ status: closing.status, resolution_note: '' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.put(`/sarpras/kerusakan/${closing.row.id}`, {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    const error = form.errors.resolution_note ?? form.errors.status;

    return (
        <Dialog open onOpenChange={(next) => (!next ? onClose() : null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {rejecting ? 'Tolak laporan' : 'Tandai selesai'}
                    </DialogTitle>
                    <DialogDescription>
                        {closing.row.target}. Pelapor diberi tahu catatan ini.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-2">
                        <Label htmlFor="resolution-note">
                            {rejecting ? 'Alasan' : 'Tindakan perbaikan'}
                        </Label>
                        <Textarea
                            id="resolution-note"
                            rows={3}
                            maxLength={1000}
                            value={form.data.resolution_note}
                            onChange={(event) =>
                                form.setData(
                                    'resolution_note',
                                    event.target.value,
                                )
                            }
                            placeholder={
                                rejecting
                                    ? 'Contoh: sudah dilaporkan sebelumnya'
                                    : 'Contoh: kabel proyektor diganti'
                            }
                            required
                        />
                        {error && (
                            <p className="text-sm text-red-600 dark:text-red-400">
                                {error}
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
                        <Button
                            type="submit"
                            variant={rejecting ? 'destructive' : 'default'}
                            disabled={form.processing}
                        >
                            {form.processing ? 'Menyimpan…' : 'Simpan'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function DamageReportsPage({
    reports,
    filters,
    counts,
    severities,
    rooms,
    inventories,
    sees_all,
    can_manage,
}: Props) {
    const can = useCan();
    const [closing, setClosing] = useState<Closing | null>(null);
    const [cancelling, setCancelling] = useState<Report | null>(null);
    const [busyId, setBusyId] = useState<number | null>(null);

    const open = counts.dilaporkan + counts.diproses;
    const all = open + counts.selesai + counts.ditolak;
    const tabs: { value: string; label: string; count: number }[] = [
        ...(sees_all
            ? [{ value: 'terbuka', label: 'Terbuka', count: open }]
            : []),
        ...(Object.keys(statusLabel) as Status[]).map((value) => ({
            value,
            label: statusLabel[value],
            count: counts[value],
        })),
        { value: '', label: 'Semua', count: all },
    ];

    const startProcess = (row: Report) =>
        router.put(
            `/sarpras/kerusakan/${row.id}`,
            { status: 'diproses' },
            {
                preserveScroll: true,
                onStart: () => setBusyId(row.id),
                onFinish: () => setBusyId(null),
            },
        );

    return (
        <>
            <MasterPage<Report>
                title="Laporan Kerusakan"
                description={
                    sees_all
                        ? 'Laporan kerusakan ruang dan barang dari GTK. Pelapor dikabari setiap kali status berubah.'
                        : 'Laporkan ruang atau barang yang rusak. Anda dikabari setiap kali pengelola sarpras menindaklanjuti.'
                }
                resource="/sarpras/kerusakan"
                rows={reports}
                hideSearch
                createLabel="Laporkan Kerusakan"
                emptyText={
                    filters.status === 'terbuka'
                        ? 'Tidak ada laporan yang menunggu.'
                        : 'Belum ada laporan.'
                }
                can={{
                    create: can('damage_reports.create'),
                    update: false,
                    delete: false,
                }}
                filterBar={
                    <div className="flex flex-wrap gap-1 rounded-md bg-muted p-1">
                        {tabs.map((tab) => (
                            <button
                                key={tab.value || 'semua'}
                                type="button"
                                onClick={() =>
                                    router.get(
                                        '/sarpras/kerusakan',
                                        { status: tab.value || 'semua' },
                                        { preserveScroll: true, replace: true },
                                    )
                                }
                                className={cn(
                                    'rounded px-3 py-1 text-sm font-medium transition-colors',
                                    (filters.status === 'semua'
                                        ? ''
                                        : filters.status) === tab.value
                                        ? 'bg-background shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground',
                                )}
                            >
                                {tab.label} ({tab.count})
                            </button>
                        ))}
                    </div>
                }
                buildValues={() => ({
                    room_id: '',
                    inventory_id: '',
                    severity: 'sedang',
                    description: '',
                })}
                columns={[
                    {
                        header: 'Tanggal',
                        cell: (row) => formatDate(row.created_at),
                        className: 'w-28 whitespace-nowrap',
                    },
                    {
                        header: 'Ruang/Barang',
                        cell: (row) => (
                            <div className="min-w-0">
                                <div className="font-medium">{row.target}</div>
                                <div className="line-clamp-2 text-xs text-muted-foreground">
                                    {row.description}
                                </div>
                                {sees_all && row.reporter && (
                                    <div className="text-xs text-muted-foreground">
                                        Pelapor: {row.reporter}
                                    </div>
                                )}
                                {row.resolution_note && (
                                    <div className="mt-1 text-xs">
                                        <span className="font-medium">
                                            {row.handler ?? 'Sarpras'}:
                                        </span>{' '}
                                        {row.resolution_note}
                                    </div>
                                )}
                            </div>
                        ),
                    },
                    {
                        header: 'Tingkat',
                        cell: (row) => (
                            <Badge
                                variant={
                                    row.severity === 'berat'
                                        ? 'destructive'
                                        : 'outline'
                                }
                            >
                                {severityLabel[row.severity]}
                            </Badge>
                        ),
                        className: 'w-24',
                    },
                    {
                        header: 'Status',
                        cell: (row) => (
                            <Badge variant={statusVariant[row.status]}>
                                {statusLabel[row.status]}
                            </Badge>
                        ),
                        className: 'w-28',
                    },
                ]}
                extraRowActions={(row) => {
                    const openRow =
                        row.status === 'dilaporkan' ||
                        row.status === 'diproses';

                    return (
                        <div className="flex flex-wrap justify-end gap-1">
                            {can_manage && row.status === 'dilaporkan' && (
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => startProcess(row)}
                                    disabled={busyId === row.id}
                                >
                                    <Play className="size-4" />
                                    {busyId === row.id
                                        ? 'Menyimpan…'
                                        : 'Proses'}
                                </Button>
                            )}
                            {can_manage && openRow && (
                                <>
                                    <Button
                                        size="sm"
                                        onClick={() =>
                                            setClosing({
                                                row,
                                                status: 'selesai',
                                            })
                                        }
                                    >
                                        <Check className="size-4" />
                                        Selesai
                                    </Button>
                                    <Button
                                        size="icon"
                                        variant="ghost"
                                        className="size-8"
                                        aria-label="Tolak laporan"
                                        onClick={() =>
                                            setClosing({
                                                row,
                                                status: 'ditolak',
                                            })
                                        }
                                    >
                                        <X className="size-4" />
                                    </Button>
                                </>
                            )}
                            {row.can_cancel && !can_manage && (
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setCancelling(row)}
                                >
                                    Batalkan
                                </Button>
                            )}
                        </div>
                    );
                }}
                fields={[
                    {
                        name: 'room_id',
                        label: 'Ruang',
                        type: 'select',
                        options: rooms,
                        help: 'Pilih ruang, barang, atau keduanya.',
                    },
                    {
                        name: 'inventory_id',
                        label: 'Barang',
                        type: 'select',
                        options: inventories,
                    },
                    {
                        name: 'severity',
                        label: 'Tingkat Kerusakan',
                        type: 'select',
                        required: true,
                        defaultValue: 'sedang',
                        options: severities,
                    },
                    {
                        name: 'description',
                        label: 'Keterangan',
                        type: 'textarea',
                        required: true,
                        placeholder:
                            'Contoh: proyektor tidak menyala sejak Senin, lampu indikator berkedip merah',
                    },
                ]}
            />

            {closing && (
                <CloseDialog
                    closing={closing}
                    onClose={() => setClosing(null)}
                />
            )}

            <Dialog
                open={cancelling !== null}
                onOpenChange={(next) => (!next ? setCancelling(null) : null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Batalkan laporan?</DialogTitle>
                        <DialogDescription>
                            Laporan kerusakan {cancelling?.target} dihapus dan
                            tidak lagi muncul di daftar sarpras.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setCancelling(null)}
                        >
                            Kembali
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() =>
                                cancelling &&
                                router.delete(
                                    `/sarpras/kerusakan/${cancelling.id}`,
                                    {
                                        preserveScroll: true,
                                        onSuccess: () => setCancelling(null),
                                    },
                                )
                            }
                        >
                            Batalkan laporan
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

DamageReportsPage.layout = {
    breadcrumbs: [
        { title: 'Sarpras', href: '/sarpras/kerusakan' },
        { title: 'Laporan Kerusakan', href: '/sarpras/kerusakan' },
    ],
};
