import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { useCan } from '@/hooks/use-can';
import type { Paginated, SelectOption, Teacher } from '@/types';

type Props = {
    teachers: Paginated<Teacher>;
    users: { id: number; name: string; email: string }[];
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

export default function TeachersPage({ teachers, users }: Props) {
    const can = useCan();

    return (
        <MasterPage<Teacher>
            title="Guru"
            description="Data master guru dan tenaga pendidik"
            resource="/teachers"
            rows={teachers}
            searchPlaceholder="Cari nama, NUPTK, atau jabatan…"
            createLabel="Tambah Guru"
            editLabel="Ubah Guru"
            deleteLabel={(row) => `Guru ${row.name}`}
            can={{
                create: can('teachers.create'),
                update: can('teachers.update'),
                delete: can('teachers.delete'),
            }}
            buildValues={(row) => ({
                name: row?.name ?? '',
                nip: row?.nip ?? '',
                nuptk: row?.nuptk ?? '',
                gender: row?.gender ?? 'L',
                user_id: row?.user?.id ? String(row.user.id) : '',
                birth_place: row?.birth_place ?? '',
                birth_date: row?.birth_date ?? '',
                phone: row?.phone ?? '',
                address: row?.address ?? '',
                position: row?.position ?? '',
                employment_status: row?.employment_status ?? 'honorer',
                status: row?.status ?? 'aktif',
            })}
            columns={[
                {
                    header: 'NUPTK / NIP',
                    cell: (row) =>
                        [row.nuptk, row.nip].filter(Boolean).join(' / ') ||
                        '—',
                    className: 'w-44',
                },
                { header: 'Nama', cell: (row) => row.name },
                {
                    header: 'Jabatan',
                    cell: (row) => row.position ?? '—',
                },
                {
                    header: 'Kepegawaian',
                    cell: (row) => (
                        <Badge variant="secondary">
                            {row.employment_status.toUpperCase()}
                        </Badge>
                    ),
                },
                {
                    header: 'Akun',
                    cell: (row) =>
                        row.user ? (
                            <span className="text-muted-foreground">
                                {row.user.email}
                            </span>
                        ) : (
                            <span className="text-muted-foreground">
                                Belum ada akun
                            </span>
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
                    placeholder: 'Nama guru',
                },
                {
                    name: 'nip',
                    label: 'NIP',
                    placeholder: 'Kosongkan jika honorer tanpa NUPTK',
                },
                {
                    name: 'nuptk',
                    label: 'NUPTK',
                    placeholder: 'Nomor unik pendidik dan tenaga kependidikan',
                },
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
                    placeholder: 'Contoh: Guru Mata Pelajaran',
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
                {
                    name: 'user_id',
                    label: 'Akun Login Guru',
                    type: 'select',
                    options: users.map((user) => ({
                        value: user.id,
                        label: `${user.name} (${user.email})`,
                    })),
                    help: 'Pilih akun berperan Guru yang emailnya sesuai dengan NIP/NUPTK atau nama profil. Server akan menolak akun yang tidak cocok.',
                },
                { name: 'birth_place', label: 'Tempat Lahir' },
                { name: 'birth_date', label: 'Tanggal Lahir', type: 'date' },
                { name: 'phone', label: 'No. HP', placeholder: '08xx' },
                { name: 'address', label: 'Alamat', type: 'textarea' },
            ]}
        />
    );
}

TeachersPage.layout = {
    breadcrumbs: [{ title: 'Guru', href: '/teachers' }],
};
