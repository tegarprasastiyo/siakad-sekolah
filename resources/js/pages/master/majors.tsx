import MasterPage from '@/components/master/master-page';
import { useCan } from '@/hooks/use-can';
import type { Major, Paginated } from '@/types';

type Props = {
    majors: Paginated<Major>;
    filters: { search: string };
};

export default function MajorsPage({ majors }: Props) {
    const can = useCan();

    return (
        <MasterPage<Major>
            title="Jurusan"
            description="Kompetensi keahlian / jurusan"
            resource="/majors"
            rows={majors}
            searchPlaceholder="Cari kode atau nama jurusan…"
            createLabel="Tambah Jurusan"
            editLabel="Ubah Jurusan"
            deleteLabel={(row) => `Jurusan ${row.name}`}
            can={{
                create: can('majors.create'),
                update: can('majors.update'),
                delete: can('majors.delete'),
            }}
            columns={[
                {
                    header: 'Kode',
                    cell: (row) => row.code,
                    className: 'w-24',
                },
                { header: 'Nama', cell: (row) => row.name },
                {
                    header: 'Deskripsi',
                    cell: (row) => (
                        <span className="line-clamp-2 text-muted-foreground">
                            {row.description ?? '—'}
                        </span>
                    ),
                },
                {
                    header: 'Kelas',
                    cell: (row) => row.classes_count ?? 0,
                    className: 'w-20',
                },
            ]}
            fields={[
                {
                    name: 'code',
                    label: 'Kode',
                    required: true,
                    placeholder: 'Contoh: TKJ',
                },
                {
                    name: 'name',
                    label: 'Nama Jurusan',
                    required: true,
                    placeholder: 'Contoh: Teknik Komputer dan Jaringan',
                },
                {
                    name: 'description',
                    label: 'Deskripsi',
                    type: 'textarea',
                },
            ]}
        />
    );
}

MajorsPage.layout = {
    breadcrumbs: [{ title: 'Jurusan', href: '/majors' }],
};
