import { router } from '@inertiajs/react';
import {
    ConditionBadge,
    type Condition,
} from '@/components/facilities/condition-badge';
import FilterSelect from '@/components/master/filter-select';
import MasterPage from '@/components/master/master-page';
import { useCan } from '@/hooks/use-can';
import type { Paginated, SelectOption } from '@/types';

type Item = {
    id: number;
    code: string;
    name: string;
    category: string;
    room_id: number | null;
    room: { id: number; code: string; name: string } | null;
    quantity: number;
    condition: Condition;
    acquired_year: number | null;
    funding_source: string | null;
    notes: string | null;
};

type Props = {
    items: Paginated<Item>;
    filters: { search: string; ruang: string; kondisi: string };
    rooms: SelectOption[];
    categories: SelectOption[];
    conditions: SelectOption[];
    totals: Record<Condition, number>;
};

export default function InventoriesPage({
    items,
    filters,
    rooms,
    categories,
    conditions,
    totals,
}: Props) {
    const can = useCan();
    const manage = can('facilities.manage');
    const categoryLabel = (value: string) =>
        categories.find((item) => item.value === value)?.label ?? value;

    const apply = (params: Partial<Props['filters']>) =>
        router.get(
            '/sarpras/inventaris',
            {
                search: filters.search || undefined,
                ruang: filters.ruang || undefined,
                kondisi: filters.kondisi || undefined,
                ...Object.fromEntries(
                    Object.entries(params).map(([key, value]) => [
                        key,
                        value || undefined,
                    ]),
                ),
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );

    return (
        <MasterPage<Item>
            title="Inventaris"
            description={`Jumlah barang: ${totals.baik.toLocaleString('id-ID')} baik, ${totals.rusak_ringan.toLocaleString('id-ID')} rusak ringan, ${totals.rusak_berat.toLocaleString('id-ID')} rusak berat.`}
            resource="/sarpras/inventaris"
            rows={items}
            searchValue={filters.search}
            searchPlaceholder="Cari kode atau nama barang…"
            createLabel="Tambah Barang"
            editLabel="Ubah Barang"
            deleteLabel={(row) => `Barang ${row.code} ${row.name}`}
            emptyText="Belum ada inventaris yang cocok."
            can={{ create: manage, update: manage, delete: manage }}
            filterBar={
                <>
                    <FilterSelect
                        value={filters.ruang}
                        onChange={(value) => apply({ ruang: value })}
                        options={rooms}
                        placeholder="Semua ruang"
                    />
                    <FilterSelect
                        value={filters.kondisi}
                        onChange={(value) => apply({ kondisi: value })}
                        options={conditions}
                        placeholder="Semua kondisi"
                    />
                </>
            }
            buildValues={(row) => ({
                code: row?.code ?? '',
                name: row?.name ?? '',
                category: row?.category ?? '',
                room_id: row?.room_id ? String(row.room_id) : '',
                quantity: row?.quantity ?? 1,
                condition: row?.condition ?? 'baik',
                acquired_year: row?.acquired_year ?? '',
                funding_source: row?.funding_source ?? '',
                notes: row?.notes ?? '',
            })}
            columns={[
                {
                    header: 'Kode',
                    cell: (row) => (
                        <span className="font-mono text-xs">{row.code}</span>
                    ),
                    className: 'w-28',
                },
                {
                    header: 'Barang',
                    cell: (row) => (
                        <div>
                            <div className="font-medium">{row.name}</div>
                            <div className="text-xs text-muted-foreground">
                                {categoryLabel(row.category)}
                                {row.acquired_year
                                    ? ` · ${row.acquired_year}`
                                    : ''}
                                {row.funding_source
                                    ? ` · ${row.funding_source}`
                                    : ''}
                            </div>
                        </div>
                    ),
                },
                {
                    header: 'Ruang',
                    cell: (row) =>
                        row.room ? (
                            `${row.room.code} · ${row.room.name}`
                        ) : (
                            <span className="text-muted-foreground">—</span>
                        ),
                },
                {
                    header: 'Jumlah',
                    cell: (row) => row.quantity.toLocaleString('id-ID'),
                    className: 'w-20 tabular-nums',
                },
                {
                    header: 'Kondisi',
                    cell: (row) => <ConditionBadge condition={row.condition} />,
                    className: 'w-32',
                },
            ]}
            fields={[
                {
                    name: 'code',
                    label: 'Kode Barang',
                    required: true,
                    placeholder: 'Contoh: INV/ELK/001',
                },
                { name: 'name', label: 'Nama Barang', required: true },
                {
                    name: 'category',
                    label: 'Kategori',
                    type: 'select',
                    required: true,
                    options: categories,
                },
                {
                    name: 'room_id',
                    label: 'Ruang',
                    type: 'select',
                    options: rooms,
                    help: 'Kosongkan bila barang tidak menetap di satu ruang.',
                },
                {
                    name: 'quantity',
                    label: 'Jumlah',
                    type: 'number',
                    required: true,
                },
                {
                    name: 'condition',
                    label: 'Kondisi',
                    type: 'select',
                    required: true,
                    options: conditions,
                },
                {
                    name: 'acquired_year',
                    label: 'Tahun Pengadaan',
                    type: 'number',
                },
                {
                    name: 'funding_source',
                    label: 'Sumber Dana',
                    placeholder: 'Contoh: BOS 2026',
                },
                { name: 'notes', label: 'Catatan', type: 'textarea' },
            ]}
        />
    );
}

InventoriesPage.layout = {
    breadcrumbs: [
        { title: 'Sarpras', href: '/sarpras/kerusakan' },
        { title: 'Inventaris', href: '/sarpras/inventaris' },
    ],
};
