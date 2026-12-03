import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { useCan } from '@/hooks/use-can';
import type { Paginated, SelectOption, Subject } from '@/types';

type Props = {
    subjects: Paginated<Subject>;
    filters: { search: string; category: string };
};

const categoryOptions: SelectOption[] = [
    { value: 'umum', label: 'Umum' },
    { value: 'jurusan', label: 'Jurusan' },
    { value: 'peminatan', label: 'Peminatan' },
];

export default function SubjectsPage({ subjects }: Props) {
    const can = useCan();

    return (
        <MasterPage<Subject>
            title="Mata Pelajaran"
            description="Daftar mata pelajaran kurikulum"
            resource="/subjects"
            rows={subjects}
            searchPlaceholder="Cari kode atau nama mapel…"
            createLabel="Tambah Mapel"
            editLabel="Ubah Mapel"
            deleteLabel={(row) => `Mata pelajaran ${row.name}`}
            can={{
                create: can('subjects.create'),
                update: can('subjects.update'),
                delete: can('subjects.delete'),
            }}
            columns={[
                {
                    header: 'Kode',
                    cell: (row) => row.code,
                    className: 'w-24',
                },
                { header: 'Nama', cell: (row) => row.name },
                {
                    header: 'Kategori',
                    cell: (row) => (
                        <Badge variant="secondary">{row.category}</Badge>
                    ),
                },
                {
                    header: 'JP',
                    cell: (row) => row.credits ?? '—',
                    className: 'w-16',
                },
            ]}
            fields={[
                {
                    name: 'code',
                    label: 'Kode',
                    required: true,
                    placeholder: 'Contoh: MTK',
                },
                {
                    name: 'name',
                    label: 'Nama Mata Pelajaran',
                    required: true,
                    placeholder: 'Contoh: Matematika',
                },
                {
                    name: 'category',
                    label: 'Kategori',
                    type: 'select',
                    options: categoryOptions,
                    required: true,
                    defaultValue: 'umum',
                },
                {
                    name: 'credits',
                    label: 'Jam Pelajaran / Minggu',
                    type: 'number',
                },
            ]}
        />
    );
}

SubjectsPage.layout = {
    breadcrumbs: [{ title: 'Mata Pelajaran', href: '/subjects' }],
};
