import { Link, router } from '@inertiajs/react';
import { FileText } from 'lucide-react';
import {
    formatDate,
    paymentStatusVariant,
    rupiah,
} from '@/components/finance/format';
import type { PaymentRow } from '@/components/finance/format';
import PaymentReview from '@/components/finance/payment-review';
import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useCan } from '@/hooks/use-can';
import { cn } from '@/lib/utils';
import type { Paginated } from '@/types';

type Row = PaymentRow & {
    invoice: { id: number | null; number: string | null; title: string | null };
    student: { name: string; nis: string } | null;
    class_name: string | null;
};

type Status = PaymentRow['status'];

type Props = {
    payments: Paginated<Row>;
    status: Status;
    counts: Record<Status, number>;
};

const tabs: { value: Status; label: string }[] = [
    { value: 'menunggu', label: 'Menunggu' },
    { value: 'diterima', label: 'Diterima' },
    { value: 'ditolak', label: 'Ditolak' },
];

export default function PaymentsPage({ payments, status, counts }: Props) {
    const can = useCan();

    return (
        <MasterPage<Row>
            title="Verifikasi Pembayaran"
            description="Bukti transfer dari orang tua diperiksa di sini. Pembayaran yang diterima langsung mengurangi sisa tagihan dan menerbitkan kwitansi."
            resource="/keuangan/pembayaran"
            rows={payments}
            hideSearch
            emptyText={
                status === 'menunggu'
                    ? 'Tidak ada bukti transfer yang menunggu.'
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
                                    '/keuangan/pembayaran',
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
            extraRowActions={(row) => (
                <div className="flex flex-col items-end gap-1">
                    <div className="flex gap-1">
                        {row.proof_url && (
                            <Button size="sm" variant="ghost" asChild>
                                <a
                                    href={row.proof_url}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    <FileText className="size-4" />
                                    Bukti
                                </a>
                            </Button>
                        )}
                        {row.receipt_url && (
                            <Button size="sm" variant="ghost" asChild>
                                <Link href={row.receipt_url}>Kwitansi</Link>
                            </Button>
                        )}
                    </div>
                    {row.status === 'menunggu' && can('payments.verify') && (
                        <PaymentReview paymentId={row.id} amount={row.amount} />
                    )}
                </div>
            )}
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
                    cell: (row) =>
                        row.invoice.id ? (
                            <Link
                                href={`/keuangan/tagihan/${row.invoice.id}`}
                                className="hover:underline"
                            >
                                <div>{row.invoice.title}</div>
                                <div className="text-xs text-muted-foreground">
                                    {row.invoice.number}
                                </div>
                            </Link>
                        ) : (
                            '—'
                        ),
                },
                {
                    header: 'Jumlah',
                    cell: (row) => (
                        <div className="tabular-nums">
                            <div className="font-medium">
                                {rupiah(row.amount)}
                            </div>
                            <div className="text-xs text-muted-foreground capitalize">
                                {row.method} · {formatDate(row.paid_on)}
                            </div>
                        </div>
                    ),
                    className: 'w-36',
                },
                {
                    header: 'Status',
                    cell: (row) => (
                        <div>
                            <Badge variant={paymentStatusVariant[row.status]}>
                                {row.status_label}
                            </Badge>
                            {row.payer_note && (
                                <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                                    {row.payer_note}
                                </div>
                            )}
                            {row.rejection_reason && (
                                <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                                    {row.rejection_reason}
                                </div>
                            )}
                        </div>
                    ),
                    className: 'w-44',
                },
            ]}
        />
    );
}

PaymentsPage.layout = {
    breadcrumbs: [
        { title: 'Keuangan', href: '/keuangan/tagihan' },
        { title: 'Verifikasi Pembayaran', href: '/keuangan/pembayaran' },
    ],
};
