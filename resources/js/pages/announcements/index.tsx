import MasterPage from '@/components/master/master-page';
import type { Announcement, ClassOption, Paginated } from '@/types';

type Props = {
    announcements: Paginated<Announcement>;
    filters: { search: string };
    roles: { id: number; label: string }[];
    classes: ClassOption[];
    can: { create: boolean; update: boolean; delete: boolean };
};

function audienceLabel(row: Announcement): string {
    if (row.audience_type === 'role') {
        return `Role: ${row.role?.label ?? '-'}`;
    }

    if (row.audience_type === 'class') {
        return `Kelas: ${row.school_class?.name ?? '-'}`;
    }

    return 'Semua warga sekolah';
}

export default function AnnouncementsPage({
    announcements,
    filters,
    roles,
    classes,
    can,
}: Props) {
    return (
        <MasterPage<Announcement>
            title="Pengumuman"
            description="Pengumuman sekolah untuk warga sesuai audiens target"
            resource="/announcements"
            rows={announcements}
            searchValue={filters.search}
            searchPlaceholder="Cari judul pengumuman…"
            createLabel="Buat Pengumuman"
            editLabel="Ubah Pengumuman"
            deleteLabel={(row) => `Pengumuman ${row.title}`}
            can={can}
            columns={[
                {
                    header: 'Judul',
                    cell: (row) => (
                        <div className="max-w-md">
                            <div className="font-medium">{row.title}</div>
                            <div className="line-clamp-1 text-xs text-muted-foreground">
                                {row.content}
                            </div>
                        </div>
                    ),
                },
                {
                    header: 'Audiens',
                    cell: (row) => audienceLabel(row),
                },
                {
                    header: 'Terbit',
                    cell: (row) => row.published_at ?? 'Segera',
                },
                {
                    header: 'Penulis',
                    cell: (row) => row.creator?.name ?? '—',
                },
            ]}
            fields={[
                {
                    name: 'title',
                    label: 'Judul',
                    required: true,
                    placeholder: 'Judul pengumuman',
                },
                {
                    name: 'content',
                    label: 'Isi Pengumuman',
                    type: 'textarea',
                    required: true,
                    placeholder: 'Tulis isi pengumuman…',
                },
                {
                    name: 'audience_type',
                    label: 'Audiens',
                    type: 'select',
                    required: true,
                    defaultValue: 'all',
                    options: [
                        { value: 'all', label: 'Semua warga sekolah' },
                        { value: 'role', label: 'Role tertentu' },
                        { value: 'class', label: 'Kelas tertentu' },
                    ],
                },
                {
                    name: 'role_id',
                    label: 'Role (wajib diisi jika audiens role)',
                    type: 'select',
                    options: roles.map((item) => ({
                        value: item.id,
                        label: item.label,
                    })),
                },
                {
                    name: 'class_id',
                    label: 'Kelas (wajib diisi jika audiens kelas)',
                    type: 'select',
                    options: classes.map((item) => ({
                        value: item.id,
                        label: item.label,
                    })),
                },
                {
                    name: 'published_at',
                    label: 'Tanggal Terbit (kosongkan untuk terbit segera)',
                    type: 'date',
                },
            ]}
        />
    );
}

AnnouncementsPage.layout = {
    breadcrumbs: [{ title: 'Pengumuman', href: '/announcements' }],
};
