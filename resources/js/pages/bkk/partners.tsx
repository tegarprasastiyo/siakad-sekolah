import { formatDate } from '@/components/finance/format';
import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { useCan } from '@/hooks/use-can';
import type { Paginated } from '@/types';

type Partner = {
    id: number;
    name: string;
    sector: string | null;
    address: string | null;
    contact_person: string | null;
    phone: string | null;
    email: string | null;
    mou_number: string | null;
    mou_until: string | null;
    is_active: boolean;
    notes: string | null;
    internships_count: number;
    alumni_count: number;
};

type Props = {
    partners: Paginated<Partner>;
    filters: { search: string };
    today: string;
};

export default function PartnersPage({ partners, filters, today }: Props) {
    const can = useCan();
    const manage = can('bkk.manage');

    return (
        <MasterPage<Partner>
            title="Mitra Industri"
            description="Dunia usaha dan industri tempat PKL dan penyerapan lulusan. Mitra yang punya riwayat PKL cukup dinonaktifkan, tidak dihapus."
            resource="/bkk/mitra"
            rows={partners}
            searchValue={filters.search}
            searchPlaceholder="Cari nama atau bidang usaha…"
            createLabel="Tambah Mitra"
            editLabel="Ubah Mitra Industri"
            deleteLabel={(row) => `Mitra ${row.name}`}
            emptyText="Belum ada mitra industri."
            can={{ create: manage, update: manage, delete: manage }}
            buildValues={(row) => ({
                name: row?.name ?? '',
                sector: row?.sector ?? '',
                address: row?.address ?? '',
                contact_person: row?.contact_person ?? '',
                phone: row?.phone ?? '',
                email: row?.email ?? '',
                mou_number: row?.mou_number ?? '',
                mou_until: row?.mou_until ?? '',
                is_active: row ? (row.is_active ? '1' : '0') : '1',
                notes: row?.notes ?? '',
            })}
            columns={[
                {
                    header: 'Mitra',
                    cell: (row) => (
                        <div>
                            <div className="font-medium">{row.name}</div>
                            <div className="text-xs text-muted-foreground">
                                {[row.sector, row.contact_person, row.phone]
                                    .filter(Boolean)
                                    .join(' · ') || '—'}
                            </div>
                        </div>
                    ),
                },
                {
                    header: 'MoU',
                    cell: (row) => {
                        if (!row.mou_until) {
                            return (
                                <span className="text-muted-foreground">
                                    {row.mou_number ?? '—'}
                                </span>
                            );
                        }

                        const expired = row.mou_until < today;

                        return (
                            <div className="text-xs">
                                <div>{row.mou_number ?? 'Tanpa nomor'}</div>
                                <div
                                    className={
                                        expired
                                            ? 'text-red-600 dark:text-red-400'
                                            : 'text-muted-foreground'
                                    }
                                >
                                    {expired ? 'Berakhir' : 'Berlaku s.d.'}{' '}
                                    {formatDate(row.mou_until)}
                                </div>
                            </div>
                        );
                    },
                    className: 'w-44',
                },
                {
                    header: 'PKL',
                    cell: (row) => row.internships_count,
                    className: 'w-16 tabular-nums',
                },
                {
                    header: 'Alumni',
                    cell: (row) => row.alumni_count,
                    className: 'w-20 tabular-nums',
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
                { name: 'name', label: 'Nama Mitra', required: true },
                {
                    name: 'sector',
                    label: 'Bidang Usaha',
                    placeholder: 'Contoh: Jaringan & telekomunikasi',
                },
                { name: 'address', label: 'Alamat', type: 'textarea' },
                { name: 'contact_person', label: 'Narahubung' },
                { name: 'phone', label: 'Telepon' },
                { name: 'email', label: 'Email', type: 'email' },
                { name: 'mou_number', label: 'Nomor MoU' },
                { name: 'mou_until', label: 'MoU Berlaku s.d.', type: 'date' },
                {
                    name: 'is_active',
                    label: 'Status',
                    type: 'select',
                    required: true,
                    defaultValue: '1',
                    options: [
                        {
                            value: '1',
                            label: 'Aktif — bisa dipilih untuk PKL baru',
                        },
                        { value: '0', label: 'Nonaktif' },
                    ],
                },
                { name: 'notes', label: 'Catatan', type: 'textarea' },
            ]}
        />
    );
}

PartnersPage.layout = {
    breadcrumbs: [
        { title: 'BKK', href: '/bkk/mitra' },
        { title: 'Mitra Industri', href: '/bkk/mitra' },
    ],
};
