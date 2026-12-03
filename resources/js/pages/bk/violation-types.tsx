import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { useCan } from '@/hooks/use-can';
import type { Paginated } from '@/types';

type ViolationType = {
    id: number;
    name: string;
    category: 'ringan' | 'sedang' | 'berat';
    points: number;
    description: string | null;
    is_active: boolean;
    records_count: number;
};

type Props = {
    types: Paginated<ViolationType>;
    filters: { search: string };
};

const categoryLabel: Record<ViolationType['category'], string> = {
    ringan: 'Ringan',
    sedang: 'Sedang',
    berat: 'Berat',
};

const categoryVariant: Record<
    ViolationType['category'],
    'secondary' | 'outline' | 'destructive'
> = {
    ringan: 'outline',
    sedang: 'secondary',
    berat: 'destructive',
};

export default function ViolationTypesPage({ types, filters }: Props) {
    const can = useCan();

    return (
        <MasterPage<ViolationType>
            title="Jenis Pelanggaran"
            description="Daftar pelanggaran tata tertib dan bobot poinnya. Mengubah poin tidak mengubah catatan yang sudah ada."
            resource="/bk/jenis-pelanggaran"
            rows={types}
            searchValue={filters.search}
            searchPlaceholder="Cari nama pelanggaran…"
            createLabel="Tambah Jenis"
            editLabel="Ubah Jenis Pelanggaran"
            deleteLabel={(row) => `Jenis pelanggaran ${row.name}`}
            can={{
                create: can('violation_types.create'),
                update: can('violation_types.update'),
                delete: can('violation_types.delete'),
            }}
            buildValues={(row) => ({
                name: row?.name ?? '',
                category: row?.category ?? 'ringan',
                points: row?.points ?? '',
                description: row?.description ?? '',
                is_active: row ? (row.is_active ? '1' : '0') : '1',
            })}
            columns={[
                {
                    header: 'Pelanggaran',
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
                    header: 'Kategori',
                    cell: (row) => (
                        <Badge variant={categoryVariant[row.category]}>
                            {categoryLabel[row.category]}
                        </Badge>
                    ),
                    className: 'w-28',
                },
                {
                    header: 'Poin',
                    cell: (row) => row.points,
                    className: 'w-20',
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
                    header: 'Dipakai',
                    cell: (row) => `${row.records_count}×`,
                    className: 'w-20',
                },
            ]}
            fields={[
                {
                    name: 'name',
                    label: 'Nama Pelanggaran',
                    required: true,
                    placeholder: 'Contoh: Terlambat masuk kelas',
                },
                {
                    name: 'category',
                    label: 'Kategori',
                    type: 'select',
                    required: true,
                    options: [
                        { value: 'ringan', label: 'Ringan' },
                        { value: 'sedang', label: 'Sedang' },
                        { value: 'berat', label: 'Berat' },
                    ],
                },
                {
                    name: 'points',
                    label: 'Poin',
                    type: 'number',
                    required: true,
                    help: 'Antara 1 dan 1000, sesuai buku tata tertib.',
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
                            label: 'Aktif — bisa dipilih saat mencatat',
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

ViolationTypesPage.layout = {
    breadcrumbs: [
        { title: 'Bimbingan Konseling', href: '/bk/kedisiplinan' },
        { title: 'Jenis Pelanggaran', href: '/bk/jenis-pelanggaran' },
    ],
};
