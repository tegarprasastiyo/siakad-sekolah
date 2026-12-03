import { Link, router } from '@inertiajs/react';
import { Eye, ExternalLink, QrCode } from 'lucide-react';
import FilterSelect from '@/components/master/filter-select';
import MasterPage from '@/components/master/master-page';
import PmbStatusBadge from '@/components/pmb/status-badge';
import { Button } from '@/components/ui/button';
import type { Major, Paginated, PmbApplication, SelectOption } from '@/types';

type Props = {
    applications: Paginated<PmbApplication>;
    filters: { search: string; status: string; major_id: string };
    majors: Pick<Major, 'id' | 'code' | 'name'>[];
};

const statusOptions: SelectOption[] = [
    { value: 'pending', label: 'Menunggu Verifikasi' },
    { value: 'diterima', label: 'Diterima' },
    { value: 'ditolak', label: 'Tidak Diterima' },
];

function formatDate(value: string | null): string {
    if (!value) {
        return '—';
    }

    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(new Date(value));
}

export default function PmbAdminPage({ applications, filters, majors }: Props) {
    const applyFilters = (next: Partial<Props['filters']>) => {
        const merged = { ...filters, ...next };

        router.get(
            '/pmb-admin',
            {
                search: merged.search || undefined,
                status: merged.status || undefined,
                major_id: merged.major_id || undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    return (
        <MasterPage<PmbApplication>
            title="PMB — Pendaftaran Baru"
            description="Pendaftaran murid baru secara digital"
            resource="/pmb-admin"
            rows={applications}
            searchValue={filters.search}
            searchPlaceholder="Cari nomor, nama, NISN, atau HP…"
            emptyText="Belum ada pendaftaran masuk."
            can={{}}
            fields={[]}
            headerExtra={
                <Button asChild variant="outline" size="sm">
                    <a href="/pmb" target="_blank" rel="noreferrer">
                        <ExternalLink className="size-4" />
                        Landing PMB
                    </a>
                </Button>
            }
            filterBar={
                <div className="flex flex-wrap items-center gap-2">
                    <FilterSelect
                        value={filters.status}
                        onChange={(value) => applyFilters({ status: value })}
                        options={statusOptions}
                        placeholder="Semua status"
                    />
                    <FilterSelect
                        value={filters.major_id}
                        onChange={(value) => applyFilters({ major_id: value })}
                        options={majors.map((major) => ({
                            value: major.id,
                            label: `${major.name} (${major.code})`,
                        }))}
                        placeholder="Semua jurusan"
                    />
                </div>
            }
            columns={[
                {
                    header: 'No. Pendaftaran',
                    cell: (row) => (
                        <span className="font-mono text-[13px]">
                            {row.registration_number}
                        </span>
                    ),
                    className: 'w-40',
                },
                {
                    header: 'Nama',
                    cell: (row) => (
                        <div>
                            <div>{row.name}</div>
                            <div className="text-xs text-muted-foreground">
                                {row.nisn ?? 'Tanpa NISN'}
                            </div>
                        </div>
                    ),
                },
                {
                    header: 'Jurusan',
                    cell: (row) =>
                        row.major ? (
                            <span>
                                {row.major.name}{' '}
                                <span className="text-muted-foreground">
                                    ({row.major.code})
                                </span>
                            </span>
                        ) : (
                            <span className="text-muted-foreground">—</span>
                        ),
                },
                {
                    header: 'No. HP',
                    cell: (row) => row.phone,
                },
                {
                    header: 'Tanggal',
                    cell: (row) => formatDate(row.submitted_at),
                    className: 'w-32',
                },
                {
                    header: 'Status',
                    cell: (row) => <PmbStatusBadge status={row.status} />,
                    className: 'w-44',
                },
                {
                    header: 'Bukti',
                    cell: (row) =>
                        row.proof_url ? (
                            <Button variant="outline" size="sm" asChild>
                                <a
                                    href={row.proof_url}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    <QrCode className="size-4" />
                                    QR
                                </a>
                            </Button>
                        ) : (
                            <span className="text-muted-foreground">—</span>
                        ),
                    className: 'w-24',
                },
            ]}
            extraRowActions={(row) => (
                <Button variant="ghost" size="sm" asChild>
                    <Link href={`/pmb-admin/${row.id}`}>
                        <Eye className="size-4" />
                        Detail
                    </Link>
                </Button>
            )}
        />
    );
}

PmbAdminPage.layout = {
    breadcrumbs: [{ title: 'PMB', href: '/pmb-admin' }],
};
