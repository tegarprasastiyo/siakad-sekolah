import MasterPage from '@/components/master/master-page';
import { useCan } from '@/hooks/use-can';
import type { Guardian, Paginated } from '@/types';

type Props = {
    guardians: Paginated<Guardian>;
    filters: { search: string };
};

export default function GuardiansPage({ guardians }: Props) {
    const can = useCan();

    return (
        <MasterPage<Guardian>
            title="Wali Murid"
            description="Data wali murid (orang tua/wali)."
            resource="/guardians"
            rows={guardians}
            searchPlaceholder="Cari nama, telepon, email, alamat…"
            createLabel="Tambah Wali Murid"
            editLabel="Ubah Wali Murid"
            deleteLabel={(row) => `Wali murid ${row.name}`}
            can={{
                create: can('users.create'),
                update: can('users.update'),
                delete: can('users.delete'),
            }}
            columns={[
                { header: 'Nama', cell: (row) => row.name },
                {
                    header: 'L/P',
                    cell: (row) =>
                        row.gender === 'L'
                            ? 'Laki-laki'
                            : row.gender === 'P'
                              ? 'Perempuan'
                              : '—',
                    className: 'w-28',
                },
                {
                    header: 'Telepon',
                    cell: (row) => row.phone ?? '—',
                },
                {
                    header: 'Email',
                    cell: (row) => row.email ?? '—',
                },
                {
                    header: 'Alamat',
                    cell: (row) => (
                        <span className="line-clamp-2 text-muted-foreground">
                            {row.address ?? '—'}
                        </span>
                    ),
                },
            ]}
            fields={[
                {
                    name: 'name',
                    label: 'Nama',
                    required: true,
                    placeholder: 'Nama wali murid',
                },
                {
                    name: 'gender',
                    label: 'Jenis Kelamin',
                    type: 'select',
                    options: [
                        { value: 'L', label: 'Laki-laki' },
                        { value: 'P', label: 'Perempuan' },
                    ],
                },
                {
                    name: 'phone',
                    label: 'Telepon',
                    placeholder: 'Contoh: 0812xxxxxxx',
                },
                {
                    name: 'email',
                    label: 'Email',
                    type: 'email',
                    placeholder: 'nama@email.com',
                },
                {
                    name: 'address',
                    label: 'Alamat',
                    type: 'textarea',
                },
            ]}
        />
    );
}

GuardiansPage.layout = {
    breadcrumbs: [{ title: 'Wali Murid', href: '/guardians' }],
};
