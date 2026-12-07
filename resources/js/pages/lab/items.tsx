import { Link, router } from '@inertiajs/react';
import { ClipboardPlus, Eye } from 'lucide-react';
import type { LabItemRow } from '@/components/lab/types';
import FilterSelect from '@/components/master/filter-select';
import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useCan } from '@/hooks/use-can';
import type { Paginated, SelectOption } from '@/types';

type Props = {
    items: Paginated<LabItemRow>;
    filters: { search: string; lab: string };
    labs: SelectOption[];
    summary: { units: number; baik: number; rusak: number; hilang: number };
    no_lab_hint: boolean;
};

export default function LabItemsPage({
    items,
    filters,
    labs,
    summary,
    no_lab_hint,
}: Props) {
    const can = useCan();
    const manage = can('lab_inventory.manage') && labs.length > 0;

    return (
        <MasterPage<LabItemRow>
            title="Inventaris Alat Lab"
            description={
                no_lab_hint
                    ? 'Belum ada lab yang tertaut ke jurusan Anda. Minta operator/waka mengisi kolom Jurusan pada ruang lab di menu Sarpras › Ruang.'
                    : `${summary.units} unit alat: ${summary.baik} baik, ${summary.rusak} rusak, ${summary.hilang} hilang.`
            }
            resource="/lab/alat"
            rows={items}
            searchValue={filters.search}
            searchPlaceholder="Cari nama atau spesifikasi alat…"
            createLabel="Tambah Jenis Alat"
            editLabel="Ubah Data Alat"
            deleteLabel={(row) => `alat ${row.name}`}
            emptyText="Belum ada alat tercatat."
            can={{ create: manage, update: manage, delete: manage }}
            headerExtra={
                <Button asChild size="sm" variant="outline">
                    <Link href="/lab/pengajuan">
                        <ClipboardPlus className="size-4" />
                        Pengajuan Kebutuhan
                    </Link>
                </Button>
            }
            filterBar={
                labs.length > 1 ? (
                    <FilterSelect
                        value={filters.lab}
                        onChange={(value) =>
                            router.get(
                                '/lab/alat',
                                {
                                    search: filters.search || undefined,
                                    lab: value || undefined,
                                },
                                {
                                    preserveState: true,
                                    preserveScroll: true,
                                    replace: true,
                                },
                            )
                        }
                        options={labs}
                        placeholder="Semua lab"
                    />
                ) : undefined
            }
            extraRowActions={(row) => (
                <Button asChild size="sm" variant="outline">
                    <Link href={`/lab/alat/${row.id}`}>
                        <Eye className="size-4" />
                        Unit & Label
                    </Link>
                </Button>
            )}
            columns={[
                {
                    header: 'Alat',
                    cell: (row) => (
                        <div>
                            <Link
                                href={`/lab/alat/${row.id}`}
                                className="font-medium hover:underline"
                            >
                                {row.name}
                            </Link>
                            <div className="text-xs text-muted-foreground">
                                {[row.specification, row.lab?.name]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </div>
                        </div>
                    ),
                },
                {
                    header: 'Jumlah',
                    cell: (row) => (
                        <span className="tabular-nums">
                            {row.units_count} {row.unit}
                        </span>
                    ),
                    className: 'w-24',
                },
                {
                    header: 'Kondisi',
                    cell: (row) => (
                        <div className="flex flex-wrap gap-1">
                            <Badge variant="secondary">
                                {row.good_count} baik
                            </Badge>
                            {row.damaged_count > 0 && (
                                <Badge variant="outline">
                                    {row.damaged_count} rusak
                                </Badge>
                            )}
                            {row.lost_count > 0 && (
                                <Badge variant="destructive">
                                    {row.lost_count} hilang
                                </Badge>
                            )}
                        </div>
                    ),
                    className: 'w-48',
                },
                {
                    header: 'Kebutuhan',
                    cell: (row) =>
                        row.required_quantity === 0 ? (
                            <span className="text-muted-foreground">—</span>
                        ) : row.shortage > 0 ? (
                            <Badge variant="destructive">
                                Kurang {row.shortage} dari{' '}
                                {row.required_quantity}
                            </Badge>
                        ) : (
                            <span className="text-sm text-muted-foreground">
                                Cukup ({row.required_quantity})
                            </span>
                        ),
                    className: 'w-40',
                },
            ]}
            buildValues={(row) => ({
                room_id: row ? String(row.room_id) : (labs[0]?.value ?? ''),
                name: row?.name ?? '',
                specification: row?.specification ?? '',
                unit: row?.unit ?? 'unit',
                required_quantity: row?.required_quantity ?? 0,
                notes: row?.notes ?? '',
            })}
            fields={[
                {
                    name: 'room_id',
                    label: 'Lab',
                    type: 'select',
                    required: true,
                    options: labs,
                    defaultValue: labs.length === 1 ? labs[0].value : undefined,
                },
                {
                    name: 'name',
                    label: 'Nama Alat',
                    required: true,
                    placeholder: 'Contoh: Kompor gas 2 tungku',
                },
                {
                    name: 'specification',
                    label: 'Merek / Spesifikasi',
                },
                {
                    name: 'unit',
                    label: 'Satuan',
                    required: true,
                    defaultValue: 'unit',
                    placeholder: 'unit, set, buah',
                },
                {
                    name: 'required_quantity',
                    label: 'Standar Kebutuhan',
                    type: 'number',
                    required: true,
                    defaultValue: 0,
                    help: 'Jumlah unit layak pakai yang seharusnya ada. Kekurangannya muncul di Pengajuan Kebutuhan. Isi 0 bila tidak ada standar.',
                },
                { name: 'notes', label: 'Catatan', type: 'textarea' },
            ]}
        />
    );
}

LabItemsPage.layout = {
    breadcrumbs: [
        { title: 'Lab Jurusan', href: '/lab/alat' },
        { title: 'Inventaris Alat Lab', href: '/lab/alat' },
    ],
};
