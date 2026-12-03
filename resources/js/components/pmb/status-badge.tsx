import { Badge } from '@/components/ui/badge';
import type { PmbStatus } from '@/types';

const meta: Record<PmbStatus, { label: string; className: string }> = {
    pending: {
        label: 'Menunggu Verifikasi',
        className: 'border-amber-200 bg-amber-100 text-amber-800',
    },
    diterima: {
        label: 'Diterima',
        className: 'border-emerald-200 bg-emerald-100 text-emerald-800',
    },
    ditolak: {
        label: 'Tidak Diterima',
        className: 'border-red-200 bg-red-100 text-red-700',
    },
};

export default function PmbStatusBadge({ status }: { status: PmbStatus }) {
    const current = meta[status];

    return (
        <Badge variant="outline" className={current.className}>
            {current.label}
        </Badge>
    );
}
