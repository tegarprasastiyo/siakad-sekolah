import { Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Check, FilePlus2, Play, X } from 'lucide-react';
import { formatDate } from '@/components/finance/format';
import MasterPage from '@/components/master/master-page';
import { serviceStatusVariant } from '@/components/services/types';
import type { ServiceRow, ServiceStatus } from '@/components/services/types';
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
import { cn } from '@/lib/utils';
import type { Paginated } from '@/types';

type Props = {
    requests: Paginated<ServiceRow>;
    status: ServiceStatus;
    counts: Record<ServiceStatus, number>;
};

const tabs: { value: ServiceStatus; label: string }[] = [
    { value: 'diajukan', label: 'Diajukan' },
    { value: 'diproses', label: 'Diproses' },
    { value: 'selesai', label: 'Selesai' },
    { value: 'ditolak', label: 'Ditolak' },
];

type Closing = { row: ServiceRow; mode: 'selesai' | 'tolak' };

function CloseDialog({
    closing,
    onClose,
}: {
    closing: Closing;
    onClose: () => void;
}) {
    const rejecting = closing.mode === 'tolak';
    const form = useForm({ reason: '', note: '' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(
            `/layanan/${closing.row.id}/${rejecting ? 'tolak' : 'selesai'}`,
            { preserveScroll: true, onSuccess: onClose },
        );
    };

    const field = rejecting ? 'reason' : 'note';
    const error = rejecting ? form.errors.reason : form.errors.note;

    return (
        <Dialog open onOpenChange={(next) => (!next ? onClose() : null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        {rejecting ? 'Tolak pengajuan' : 'Selesaikan pengajuan'}
                    </DialogTitle>
                    <DialogDescription>
                        {closing.row.type_label} untuk{' '}
                        {closing.row.student?.name}.{' '}
                        {rejecting
                            ? 'Pemohon diberi tahu alasannya.'
                            : closing.row.letter
                              ? 'Pemohon bisa mengunduh surat yang sudah diterbitkan.'
                              : 'Pemohon diberi tahu bahwa layanan sudah selesai.'}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-2">
                        <Label htmlFor="close-text">
                            {rejecting ? 'Alasan' : 'Catatan untuk pemohon'}
                        </Label>
                        <Textarea
                            id="close-text"
                            rows={3}
                            maxLength={500}
                            value={form.data[field]}
                            onChange={(event) =>
                                form.setData(field, event.target.value)
                            }
                            placeholder={
                                rejecting
                                    ? 'Contoh: dokumen asli belum dibawa ke TU'
                                    : 'Contoh: legalisir bisa diambil di ruang TU'
                            }
                            required={rejecting}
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

export default function ServicesManage({ requests, status, counts }: Props) {
    const [closing, setClosing] = useState<Closing | null>(null);
    const [busyId, setBusyId] = useState<number | null>(null);

    const process = (row: ServiceRow) =>
        router.post(
            `/layanan/${row.id}/proses`,
            {},
            {
                preserveScroll: true,
                onStart: () => setBusyId(row.id),
                onFinish: () => setBusyId(null),
            },
        );

    return (
        <>
            <MasterPage<ServiceRow>
                title="Pengajuan Layanan"
                description="Permintaan surat dan layanan dari murid dan orang tua. Surat keterangan aktif dibuat langsung dari Surat Digital dan tertaut ke pengajuannya."
                resource="/layanan/kelola"
                rows={requests}
                hideSearch
                emptyText={
                    status === 'diajukan'
                        ? 'Tidak ada pengajuan baru.'
                        : 'Belum ada data.'
                }
                can={{ create: false, update: false, delete: false }}
                fields={[]}
                filterBar={
                    <div className="flex flex-wrap gap-1 rounded-md bg-muted p-1">
                        {tabs.map((tab) => (
                            <button
                                key={tab.value}
                                type="button"
                                onClick={() =>
                                    router.get(
                                        '/layanan/kelola',
                                        { status: tab.value },
                                        { preserveScroll: true, replace: true },
                                    )
                                }
                                className={cn(
                                    'rounded px-3 py-1 text-sm font-medium transition-colors',
                                    status === tab.value
                                        ? 'bg-background shadow-xs'
                                        : 'text-muted-foreground hover:text-foreground',
                                )}
                            >
                                {tab.label} ({counts[tab.value]})
                            </button>
                        ))}
                    </div>
                }
                extraRowActions={(row) =>
                    row.status === 'diajukan' || row.status === 'diproses' ? (
                        <div className="flex flex-wrap justify-end gap-1">
                            {row.status === 'diajukan' && (
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => process(row)}
                                    disabled={busyId === row.id}
                                >
                                    <Play className="size-4" />
                                    {busyId === row.id
                                        ? 'Menyimpan…'
                                        : 'Proses'}
                                </Button>
                            )}
                            {row.compose_url && (
                                <Button size="sm" variant="outline" asChild>
                                    <Link href={row.compose_url}>
                                        <FilePlus2 className="size-4" />
                                        Buat surat
                                    </Link>
                                </Button>
                            )}
                            {row.letter && (
                                <Button size="sm" variant="ghost" asChild>
                                    <Link
                                        href={`/letters/${row.letter.id}/cetak`}
                                    >
                                        Lihat surat
                                    </Link>
                                </Button>
                            )}
                            <Button
                                size="sm"
                                onClick={() =>
                                    setClosing({ row, mode: 'selesai' })
                                }
                            >
                                <Check className="size-4" />
                                Selesaikan
                            </Button>
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                    setClosing({ row, mode: 'tolak' })
                                }
                            >
                                <X className="size-4" />
                                Tolak
                            </Button>
                        </div>
                    ) : null
                }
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
                        header: 'Layanan',
                        cell: (row) => (
                            <div>
                                <div>{row.type_label}</div>
                                <div className="line-clamp-2 text-xs text-muted-foreground">
                                    {row.purpose}
                                </div>
                                {row.details && (
                                    <div className="mt-1 line-clamp-3 text-xs text-muted-foreground">
                                        {row.details}
                                    </div>
                                )}
                            </div>
                        ),
                    },
                    {
                        header: 'Pemohon',
                        cell: (row) => (
                            <div className="text-sm">
                                <div>{row.requester ?? '—'}</div>
                                <div className="text-xs text-muted-foreground">
                                    {formatDate(row.created_at)}
                                </div>
                            </div>
                        ),
                        className: 'w-40',
                    },
                    {
                        header: 'Status',
                        cell: (row) => (
                            <div>
                                <Badge
                                    variant={serviceStatusVariant[row.status]}
                                >
                                    {row.status_label}
                                </Badge>
                                {row.letter?.number && (
                                    <div className="mt-1 text-xs text-muted-foreground">
                                        {row.letter.number}
                                    </div>
                                )}
                                {row.handler && (
                                    <div className="text-xs text-muted-foreground">
                                        oleh {row.handler}
                                    </div>
                                )}
                                {row.response_note && (
                                    <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                                        {row.response_note}
                                    </div>
                                )}
                            </div>
                        ),
                        className: 'w-44',
                    },
                ]}
            />

            {closing && (
                <CloseDialog
                    closing={closing}
                    onClose={() => setClosing(null)}
                />
            )}
        </>
    );
}

ServicesManage.layout = {
    breadcrumbs: [
        { title: 'Tata Usaha', href: '/letters' },
        { title: 'Pengajuan Layanan', href: '/layanan/kelola' },
    ],
};
