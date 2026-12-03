import { router } from '@inertiajs/react';
import FilterSelect from '@/components/master/filter-select';
import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { useCan } from '@/hooks/use-can';
import type { Paginated, SelectOption } from '@/types';

type Category = 'prestasi' | 'perilaku' | 'komunikasi';

type NoteRow = {
    id: number;
    student_id: number;
    student_name: string | null;
    class_name: string | null;
    category: Category;
    noted_on: string;
    note: string;
    author: string | null;
    mine: boolean;
};

type Props = {
    notes: Paginated<NoteRow>;
    filters: { search: string; category: string };
    studentOptions: SelectOption[];
};

const categoryOptions: SelectOption[] = [
    { value: 'prestasi', label: 'Prestasi' },
    { value: 'perilaku', label: 'Perilaku' },
    { value: 'komunikasi', label: 'Komunikasi orang tua' },
];

const categoryVariant: Record<Category, 'secondary' | 'outline' | 'default'> = {
    prestasi: 'default',
    perilaku: 'secondary',
    komunikasi: 'outline',
};

const formatDate = (value: string) =>
    new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });

const today = () => new Date().toISOString().slice(0, 10);

export default function StudentNotesPage({
    notes,
    filters,
    studentOptions,
}: Props) {
    const can = useCan();

    return (
        <MasterPage<NoteRow>
            title="Catatan Siswa"
            description="Catatan wali kelas tentang prestasi, perilaku, dan komunikasi dengan orang tua. Dapat dibaca guru BK."
            resource="/catatan-siswa"
            rows={notes}
            searchValue={filters.search}
            searchPlaceholder="Cari nama atau NIS siswa…"
            createLabel="Tambah Catatan"
            editLabel="Ubah Catatan"
            deleteLabel={(row) => `Catatan untuk ${row.student_name ?? ''}`}
            emptyText="Belum ada catatan siswa."
            can={{
                create: can('student_notes.create'),
                update: can('student_notes.update'),
                delete: can('student_notes.delete'),
            }}
            filterBar={
                <FilterSelect
                    value={filters.category}
                    onChange={(value) =>
                        router.get(
                            '/catatan-siswa',
                            {
                                search: filters.search || undefined,
                                category: value || undefined,
                            },
                            {
                                preserveState: true,
                                preserveScroll: true,
                                replace: true,
                            },
                        )
                    }
                    options={categoryOptions}
                    placeholder="Semua kategori"
                />
            }
            buildValues={(row) => ({
                student_id: row?.student_id ?? '',
                category: row?.category ?? '',
                noted_on: row?.noted_on ?? today(),
                note: row?.note ?? '',
            })}
            columns={[
                {
                    header: 'Tanggal',
                    cell: (row) => formatDate(row.noted_on),
                    className: 'w-28 whitespace-nowrap',
                },
                {
                    header: 'Siswa',
                    cell: (row) => (
                        <div>
                            <div className="font-medium">
                                {row.student_name ?? '—'}
                            </div>
                            <div className="text-xs text-muted-foreground">
                                {row.class_name ?? 'Tanpa kelas'}
                            </div>
                        </div>
                    ),
                },
                {
                    header: 'Kategori',
                    cell: (row) => (
                        <Badge variant={categoryVariant[row.category]}>
                            {categoryOptions.find(
                                (option) => option.value === row.category,
                            )?.label ?? row.category}
                        </Badge>
                    ),
                    className: 'w-40',
                },
                {
                    header: 'Catatan',
                    cell: (row) => (
                        <span className="line-clamp-2 max-w-md">
                            {row.note}
                        </span>
                    ),
                },
                {
                    header: 'Penulis',
                    cell: (row) => (
                        <span className="text-muted-foreground">
                            {row.author ?? '—'}
                        </span>
                    ),
                    className: 'w-36',
                },
            ]}
            fields={[
                {
                    name: 'student_id',
                    label: 'Siswa',
                    type: 'select',
                    required: true,
                    options: studentOptions,
                },
                {
                    name: 'category',
                    label: 'Kategori',
                    type: 'select',
                    required: true,
                    options: categoryOptions,
                },
                {
                    name: 'noted_on',
                    label: 'Tanggal',
                    type: 'date',
                    required: true,
                },
                {
                    name: 'note',
                    label: 'Catatan',
                    type: 'textarea',
                    required: true,
                },
            ]}
        />
    );
}

StudentNotesPage.layout = {
    breadcrumbs: [
        { title: 'Rekap Kelas', href: '/wali-kelas' },
        { title: 'Catatan Siswa', href: '/catatan-siswa' },
    ],
};
