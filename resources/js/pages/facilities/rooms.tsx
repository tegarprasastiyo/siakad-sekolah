import {
    ConditionBadge,
    type Condition,
} from '@/components/facilities/condition-badge';
import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { useCan } from '@/hooks/use-can';
import type { Paginated, SelectOption } from '@/types';

type Room = {
    id: number;
    code: string;
    name: string;
    type: string;
    building: string | null;
    capacity: number | null;
    condition: Condition;
    notes: string | null;
    inventories_count: number;
    open_reports_count: number;
};

type Props = {
    rooms: Paginated<Room>;
    filters: { search: string };
    types: SelectOption[];
    conditions: SelectOption[];
};

export default function RoomsPage({
    rooms,
    filters,
    types,
    conditions,
}: Props) {
    const can = useCan();
    const manage = can('facilities.manage');
    const typeLabel = (value: string) =>
        types.find((type) => type.value === value)?.label ?? value;

    return (
        <MasterPage<Room>
            title="Ruang"
            description="Daftar ruang sekolah beserta kondisinya. Laporan kerusakan yang masih terbuka ikut terhitung di sini."
            resource="/sarpras/ruang"
            rows={rooms}
            searchValue={filters.search}
            searchPlaceholder="Cari kode atau nama ruang…"
            createLabel="Tambah Ruang"
            editLabel="Ubah Ruang"
            deleteLabel={(row) => `Ruang ${row.code} ${row.name}`}
            emptyText="Belum ada data ruang."
            can={{ create: manage, update: manage, delete: manage }}
            buildValues={(row) => ({
                code: row?.code ?? '',
                name: row?.name ?? '',
                type: row?.type ?? 'kelas',
                building: row?.building ?? '',
                capacity: row?.capacity ?? '',
                condition: row?.condition ?? 'baik',
                notes: row?.notes ?? '',
            })}
            columns={[
                {
                    header: 'Kode',
                    cell: (row) => (
                        <span className="font-mono text-xs">{row.code}</span>
                    ),
                    className: 'w-24',
                },
                {
                    header: 'Ruang',
                    cell: (row) => (
                        <div>
                            <div className="font-medium">{row.name}</div>
                            <div className="text-xs text-muted-foreground">
                                {typeLabel(row.type)}
                                {row.building ? ` · ${row.building}` : ''}
                                {row.capacity ? ` · ${row.capacity} orang` : ''}
                            </div>
                        </div>
                    ),
                },
                {
                    header: 'Kondisi',
                    cell: (row) => <ConditionBadge condition={row.condition} />,
                    className: 'w-32',
                },
                {
                    header: 'Barang',
                    cell: (row) => row.inventories_count,
                    className: 'w-20 tabular-nums',
                },
                {
                    header: 'Laporan terbuka',
                    cell: (row) =>
                        row.open_reports_count > 0 ? (
                            <Badge variant="outline">
                                {row.open_reports_count}
                            </Badge>
                        ) : (
                            <span className="text-muted-foreground">—</span>
                        ),
                    className: 'w-32',
                },
            ]}
            fields={[
                {
                    name: 'code',
                    label: 'Kode Ruang',
                    required: true,
                    placeholder: 'Contoh: R-101',
                },
                {
                    name: 'name',
                    label: 'Nama Ruang',
                    required: true,
                    placeholder: 'Contoh: Lab Komputer 1',
                },
                {
                    name: 'type',
                    label: 'Jenis',
                    type: 'select',
                    required: true,
                    options: types,
                },
                { name: 'building', label: 'Gedung/Lantai' },
                {
                    name: 'capacity',
                    label: 'Kapasitas (orang)',
                    type: 'number',
                },
                {
                    name: 'condition',
                    label: 'Kondisi',
                    type: 'select',
                    required: true,
                    options: conditions,
                },
                { name: 'notes', label: 'Catatan', type: 'textarea' },
            ]}
        />
    );
}

RoomsPage.layout = {
    breadcrumbs: [
        { title: 'Sarpras', href: '/sarpras/kerusakan' },
        { title: 'Ruang', href: '/sarpras/ruang' },
    ],
};
