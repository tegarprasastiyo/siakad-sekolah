import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { useCan } from '@/hooks/use-can';
import type { Paginated, SelectOption, SystemUser } from '@/types';

type Props = {
    users: Paginated<SystemUser>;
    roles: { id: number; name: string; label: string }[];
    filters: { search: string; role_id: string };
};

export default function UsersPage({ users, roles }: Props) {
    const can = useCan();

    const roleOptions: SelectOption[] = roles.map((role) => ({
        value: role.name,
        label: role.label,
    }));

    return (
        <MasterPage<SystemUser>
            title="Pengguna"
            description="Akun login dan peran (role) sistem"
            resource="/users"
            rows={users}
            searchPlaceholder="Cari nama atau email…"
            createLabel="Buat Akun"
            editLabel="Ubah Akun"
            deleteLabel={(row) => `Akun ${row.email}`}
            can={{
                create: can('users.create'),
                update: can('users.update'),
                delete: can('users.delete'),
            }}
            buildValues={(row) => ({
                name: row?.name ?? '',
                email: row?.email ?? '',
                password: '',
                // Role kajur dipasang otomatis dari data Jurusan, bukan dipilih di sini.
                role:
                    row?.roles?.find((role) => role.name !== 'kajur')?.name ??
                    '',
            })}
            columns={[
                {
                    header: 'Nama',
                    cell: (row) => (
                        <div className="text-sm">
                            <div>{row.name}</div>
                            <div className="text-xs text-muted-foreground">
                                {row.email}
                            </div>
                        </div>
                    ),
                },
                {
                    header: 'Peran',
                    cell: (row) => (
                        <div className="flex flex-wrap gap-1">
                            {row.roles.map((role) => (
                                <Badge key={role.id} variant="secondary">
                                    {role.label}
                                </Badge>
                            ))}
                        </div>
                    ),
                },
                {
                    header: 'Terdaftar',
                    cell: (row) =>
                        new Date(row.created_at).toLocaleDateString('id-ID'),
                },
            ]}
            fields={[
                {
                    name: 'name',
                    label: 'Nama',
                    required: true,
                    placeholder: 'Nama lengkap',
                },
                {
                    name: 'email',
                    label: 'Email',
                    type: 'email',
                    required: true,
                    placeholder: 'nama@sekolah.id',
                },
                {
                    name: 'password',
                    label: 'Password',
                    type: 'password',
                    placeholder: 'Minimal 8 karakter',
                    help: 'Saat mengubah akun, kosongkan jika password tidak diganti.',
                },
                {
                    name: 'role',
                    label: 'Peran',
                    type: 'select',
                    options: roleOptions,
                    required: true,
                },
            ]}
        />
    );
}

UsersPage.layout = {
    breadcrumbs: [{ title: 'Pengguna', href: '/users' }],
};
