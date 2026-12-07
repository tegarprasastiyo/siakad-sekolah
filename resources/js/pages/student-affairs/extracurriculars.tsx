import { Link, router } from '@inertiajs/react';
import { Users } from 'lucide-react';
import FilterSelect from '@/components/master/filter-select';
import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Paginated, SelectOption } from '@/types';

type Category = 'wajib' | 'pilihan' | 'organisasi';

type Extracurricular = {
    id: number;
    name: string;
    category: Category;
    coach_teacher_id: number | null;
    coach: string | null;
    schedule: string | null;
    location: string | null;
    description: string | null;
    is_active: boolean;
    members_count: number;
};

type Props = {
    rows: Paginated<Extracurricular>;
    filters: { search: string; kategori: string };
    activeYear: string | null;
    categories: SelectOption[];
    coaches: SelectOption[];
    canManage: boolean;
};

const categoryVariant: Record<Category, 'default' | 'secondary' | 'outline'> = {
    wajib: 'default',
    organisasi: 'secondary',
    pilihan: 'outline',
};

export default function ExtracurricularsPage({
    rows,
    filters,
    activeYear,
    categories,
    coaches,
    canManage,
}: Props) {
    const categoryLabel = (value: Category) =>
        categories.find((item) => item.value === value)?.label ?? value;

    return (
        <MasterPage<Extracurricular>
            title="Ekskul & Organisasi Siswa"
            description={
                canManage
                    ? `Ekstrakurikuler wajib (Pramuka), pilihan, dan organisasi siswa (OSIS/MPK) beserta pembinanya. Anggota dihitung untuk tahun ajaran ${activeYear ?? 'aktif'}.`
                    : 'Ekstrakurikuler yang Anda bina. Buka untuk mengisi anggota dan predikat rapor.'
            }
            resource="/kesiswaan/ekskul"
            rows={rows}
            searchValue={filters.search}
            searchPlaceholder="Cari nama ekskul…"
            createLabel="Tambah Ekskul"
            editLabel="Ubah Ekskul"
            deleteLabel={(row) => `Ekskul ${row.name}`}
            emptyText={
                canManage
                    ? 'Belum ada ekstrakurikuler.'
                    : 'Anda belum ditunjuk sebagai pembina ekskul.'
            }
            can={{ create: canManage, update: canManage, delete: canManage }}
            filterBar={
                <FilterSelect
                    value={filters.kategori}
                    onChange={(value) =>
                        router.get(
                            '/kesiswaan/ekskul',
                            {
                                search: filters.search || undefined,
                                kategori: value || undefined,
                            },
                            {
                                preserveState: true,
                                preserveScroll: true,
                                replace: true,
                            },
                        )
                    }
                    options={categories}
                    placeholder="Semua jenis"
                />
            }
            extraRowActions={(row) => (
                <Button size="sm" variant="outline" asChild>
                    <Link href={`/kesiswaan/ekskul/${row.id}`}>
                        <Users className="size-4" />
                        Anggota
                    </Link>
                </Button>
            )}
            buildValues={(row) => ({
                name: row?.name ?? '',
                category: row?.category ?? 'pilihan',
                coach_teacher_id: row?.coach_teacher_id ?? '',
                schedule: row?.schedule ?? '',
                location: row?.location ?? '',
                description: row?.description ?? '',
                is_active: row ? (row.is_active ? '1' : '0') : '1',
            })}
            columns={[
                {
                    header: 'Ekskul / Organisasi',
                    cell: (row) => (
                        <div>
                            <div className="font-medium">{row.name}</div>
                            <div className="text-xs text-muted-foreground">
                                {[row.schedule, row.location]
                                    .filter(Boolean)
                                    .join(' · ') || '—'}
                            </div>
                        </div>
                    ),
                },
                {
                    header: 'Jenis',
                    cell: (row) => (
                        <Badge variant={categoryVariant[row.category]}>
                            {categoryLabel(row.category)}
                        </Badge>
                    ),
                    className: 'w-36',
                },
                {
                    header: 'Pembina',
                    cell: (row) => row.coach ?? '—',
                },
                {
                    header: 'Anggota',
                    cell: (row) => row.members_count,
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
            ]}
            fields={[
                {
                    name: 'name',
                    label: 'Nama',
                    required: true,
                    placeholder: 'Contoh: Pramuka, OSIS, Paskibra',
                },
                {
                    name: 'category',
                    label: 'Jenis',
                    type: 'select',
                    required: true,
                    defaultValue: 'pilihan',
                    options: categories,
                    help: 'Pramuka adalah ekskul wajib (Permendikbud 63/2014).',
                },
                {
                    name: 'coach_teacher_id',
                    label: 'Pembina',
                    type: 'select',
                    options: coaches,
                    help: 'Pembina dapat mengisi anggota dan predikat rapor ekskul ini.',
                },
                {
                    name: 'schedule',
                    label: 'Jadwal',
                    placeholder: 'Contoh: Jumat, 14.00–16.00',
                },
                { name: 'location', label: 'Tempat' },
                {
                    name: 'is_active',
                    label: 'Status',
                    type: 'select',
                    required: true,
                    defaultValue: '1',
                    options: [
                        { value: '1', label: 'Aktif' },
                        { value: '0', label: 'Nonaktif' },
                    ],
                },
                { name: 'description', label: 'Keterangan', type: 'textarea' },
            ]}
        />
    );
}

ExtracurricularsPage.layout = {
    breadcrumbs: [
        { title: 'Kesiswaan', href: '/kesiswaan/ekskul' },
        { title: 'Ekskul & OSIS', href: '/kesiswaan/ekskul' },
    ],
};
