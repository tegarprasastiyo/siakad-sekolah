import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { useCan } from '@/hooks/use-can';
import type { Paginated, SelectOption, Staff } from '@/types';

type Props = {
    staff: Paginated<Staff>;
    filters: { search: string; status: string };
};

const genderOptions: SelectOption[] = [
    { value: 'L', label: 'Laki-laki' },
    { value: 'P', label: 'Perempuan' },
];

const employmentOptions: SelectOption[] = [
    { value: 'pns', label: 'PNS' },
    { value: 'pppk', label: 'PPPK' },
    { value: 'honorer', label: 'Honorer' },
];

const statusOptions: SelectOption[] = [
    { value: 'aktif', label: 'Aktif' },
    { value: 'nonaktif', label: 'Nonaktif' },
];

export default function StaffPage({ staff }: Props) {
    const can = useCan();

    return (
        <MasterPage<Staff>
            title="Tendik"
            description="Data tenaga kependidikan"
            resource="/staff"
            rows={staff}
            searchPlaceholder="Cari nama, NIP, atau jabatan…"
            createLabel="Tambah Tendik"
            editLabel="Ubah Tendik"
            deleteLabel={(row) => `Tendik ${row.name}`}
            can={{
                create: can('staff.create'),
                update: can('staff.update'),
                delete: can('staff.delete'),
            }}
            columns={[
                {
                    header: 'NIP',
                    cell: (row) => row.nip ?? '—',
                    className: 'w-44',
                },
                { header: 'Nama', cell: (row) => row.name },
                { header: 'Jabatan', cell: (row) => row.position ?? '—' },
                {
                    header: 'Kepegawaian',
                    cell: (row) => (
                        <Badge variant="secondary">
                            {row.employment_status.toUpperCase()}
                        </Badge>
                    ),
                },
                {
                    header: 'Status',
                    cell: (row) => (
                        <Badge
                            variant={
                                row.status === 'aktif' ? 'default' : 'secondary'
                            }
                        >
                            {row.status}
                        </Badge>
                    ),
                },
            ]}
            fields={[
                {
                    name: 'name',
                    label: 'Nama Lengkap',
                    required: true,
                    placeholder: 'Nama tendik',
                },
                { name: 'nip', label: 'NIP' },
                {
                    name: 'gender',
                    label: 'Jenis Kelamin',
                    type: 'select',
                    options: genderOptions,
                    required: true,
                    defaultValue: 'L',
                },
                {
                    name: 'position',
                    label: 'Jabatan',
                    placeholder: 'Contoh: Operator Sekolah',
                },
                {
                    name: 'employment_status',
                    label: 'Kepegawaian',
                    type: 'select',
                    options: employmentOptions,
                    required: true,
                    defaultValue: 'honorer',
                },
                {
                    name: 'status',
                    label: 'Status',
                    type: 'select',
                    options: statusOptions,
                    required: true,
                    defaultValue: 'aktif',
                },
                { name: 'phone', label: 'No. HP', placeholder: '08xx' },
                { name: 'address', label: 'Alamat', type: 'textarea' },
            ]}
        />
    );
}

StaffPage.layout = {
    breadcrumbs: [{ title: 'Tendik', href: '/staff' }],
};
