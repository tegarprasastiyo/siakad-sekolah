import { rupiah } from '@/components/finance/format';
import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { useCan } from '@/hooks/use-can';
import type { Paginated } from '@/types';

type Cycle = 'bulanan' | 'semester' | 'tahunan' | 'sekali';

type FeeType = {
    id: number;
    name: string;
    billing_cycle: Cycle;
    amount: number;
    description: string | null;
    is_active: boolean;
    invoices_count: number;
};

type Props = {
    types: Paginated<FeeType>;
    filters: { search: string };
};

const cycleLabel: Record<Cycle, string> = {
    bulanan: 'Bulanan',
    semester: 'Per semester',
    tahunan: 'Tahunan',
    sekali: 'Sekali bayar',
};

export default function FeeTypesPage({ types, filters }: Props) {
    const can = useCan();

    return (
        <MasterPage<FeeType>
            title="Jenis Biaya"
            description="Daftar biaya sekolah dan nominal bakunya. Mengubah nominal tidak mengubah tagihan yang sudah dibuat."
            resource="/keuangan/jenis-biaya"
            rows={types}
            searchValue={filters.search}
            searchPlaceholder="Cari nama biaya…"
            createLabel="Tambah Jenis Biaya"
            editLabel="Ubah Jenis Biaya"
            deleteLabel={(row) => `Jenis biaya ${row.name}`}
            emptyText="Belum ada jenis biaya."
            can={{
                create: can('fee_types.create'),
                update: can('fee_types.update'),
                delete: can('fee_types.delete'),
            }}
            buildValues={(row) => ({
                name: row?.name ?? '',
                billing_cycle: row?.billing_cycle ?? 'bulanan',
                amount: row?.amount ?? '',
                description: row?.description ?? '',
                is_active: row ? (row.is_active ? '1' : '0') : '1',
            })}
            columns={[
                {
                    header: 'Biaya',
                    cell: (row) => (
                        <div>
                            <div className="font-medium">{row.name}</div>
                            {row.description && (
                                <div className="line-clamp-1 text-xs text-muted-foreground">
                                    {row.description}
                                </div>
                            )}
                        </div>
                    ),
                },
                {
                    header: 'Siklus',
                    cell: (row) => cycleLabel[row.billing_cycle],
                    className: 'w-32',
                },
                {
                    header: 'Nominal',
                    cell: (row) => (
                        <span className="tabular-nums">
                            {rupiah(row.amount)}
                        </span>
                    ),
                    className: 'w-36',
                },
                {
                    header: 'Status',
                    cell: (row) =>
                        row.is_active ? (
                            <Badge variant="secondary">Aktif</Badge>
                        ) : (
                            <Badge variant="outline">Nonaktif</Badge>
                        ),
                    className: 'w-24',
                },
                {
                    header: 'Tagihan',
                    cell: (row) => `${row.invoices_count}×`,
                    className: 'w-20',
                },
            ]}
            fields={[
                {
                    name: 'name',
                    label: 'Nama Biaya',
                    required: true,
                    placeholder: 'Contoh: SPP',
                },
                {
                    name: 'billing_cycle',
                    label: 'Siklus Tagihan',
                    type: 'select',
                    required: true,
                    options: Object.entries(cycleLabel).map(
                        ([value, label]) => ({ value, label }),
                    ),
                },
                {
                    name: 'amount',
                    label: 'Nominal (Rp)',
                    type: 'number',
                    required: true,
                    help: 'Rupiah utuh tanpa titik, contoh 250000.',
                },
                {
                    name: 'is_active',
                    label: 'Status',
                    type: 'select',
                    required: true,
                    defaultValue: '1',
                    options: [
                        {
                            value: '1',
                            label: 'Aktif — bisa dipakai membuat tagihan',
                        },
                        { value: '0', label: 'Nonaktif' },
                    ],
                },
                {
                    name: 'description',
                    label: 'Keterangan',
                    type: 'textarea',
                },
            ]}
        />
    );
}

FeeTypesPage.layout = {
    breadcrumbs: [
        { title: 'Keuangan', href: '/keuangan/tagihan' },
        { title: 'Jenis Biaya', href: '/keuangan/jenis-biaya' },
    ],
};
