import { router } from '@inertiajs/react';
import { BadgeCheck, Download, HandCoins, Hourglass } from 'lucide-react';
import FilterSelect from '@/components/master/filter-select';
import MasterPage from '@/components/master/master-page';
import StatCard from '@/components/stat-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useCan } from '@/hooks/use-can';
import type { Paginated, SelectOption } from '@/types';

type Status = 'diusulkan' | 'ditetapkan' | 'dicairkan' | 'ditolak';

type Scholarship = {
    id: number;
    student_id: number;
    student_name: string | null;
    student_nis: string | null;
    class_name: string | null;
    program: string;
    provider: string | null;
    amount: number | null;
    status: Status;
    decided_on: string | null;
    notes: string | null;
};

type Filters = {
    search: string;
    program: string;
    status: string;
    tahun: number | null;
};

type Props = {
    rows: Paginated<Scholarship>;
    filters: Filters;
    summary: {
        counts: { key: Status; label: string; total: number }[];
        disbursed: number;
    };
    yearOptions: SelectOption[];
    studentOptions: SelectOption[];
    programs: SelectOption[];
    statuses: SelectOption[];
};

const rupiah = (value: number) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value);

const statusVariant: Record<
    Status,
    'default' | 'secondary' | 'outline' | 'destructive'
> = {
    diusulkan: 'outline',
    ditetapkan: 'secondary',
    dicairkan: 'default',
    ditolak: 'destructive',
};

export default function ScholarshipsPage({
    rows,
    filters,
    summary,
    yearOptions,
    studentOptions,
    programs,
    statuses,
}: Props) {
    const can = useCan();
    const manage = can('student_affairs.manage');
    const count = (key: Status) =>
        summary.counts.find((item) => item.key === key)?.total ?? 0;
    const programLabel = (value: string) =>
        programs.find((item) => item.value === value)?.label ?? value;
    const statusLabel = (value: string) =>
        statuses.find((item) => item.value === value)?.label ?? value;

    const query = (params: Partial<Filters> = {}) =>
        Object.fromEntries(
            Object.entries({ ...filters, ...params }).filter(
                ([, value]) => value !== '' && value !== null,
            ),
        );
    const apply = (params: Partial<Filters>) =>
        router.get('/kesiswaan/beasiswa', query(params), {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });

    return (
        <>
            <div className="grid gap-4 px-4 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    icon={Hourglass}
                    label="Diusulkan"
                    value={count('diusulkan')}
                />
                <StatCard
                    icon={BadgeCheck}
                    label="Ditetapkan"
                    value={count('ditetapkan')}
                />
                <StatCard
                    icon={HandCoins}
                    label="Sudah dicairkan"
                    value={count('dicairkan')}
                />
                <StatCard
                    icon={HandCoins}
                    label="Total dana cair"
                    value={rupiah(summary.disbursed)}
                />
            </div>

            <MasterPage<Scholarship>
                title="Beasiswa & PIP"
                description="Data penerima Program Indonesia Pintar (PIP/KIP) dan beasiswa lain, dari usulan sampai pencairan."
                resource="/kesiswaan/beasiswa"
                rows={rows}
                searchValue={filters.search}
                searchPlaceholder="Cari nama atau NIS siswa…"
                createLabel="Tambah Penerima"
                editLabel="Ubah Data Beasiswa"
                deleteLabel={(row) => `Data beasiswa ${row.student_name ?? ''}`}
                emptyText="Belum ada data beasiswa pada tahun ajaran ini."
                can={{ create: manage, update: manage, delete: manage }}
                headerExtra={
                    <Button asChild size="sm" variant="outline">
                        <a
                            href={`/kesiswaan/beasiswa/ekspor?${new URLSearchParams(query() as Record<string, string>).toString()}`}
                        >
                            <Download className="size-4" />
                            Unduh CSV
                        </a>
                    </Button>
                }
                filterBar={
                    <>
                        <FilterSelect
                            value={filters.tahun ? String(filters.tahun) : ''}
                            onChange={(value) =>
                                apply({ tahun: value ? Number(value) : null })
                            }
                            options={yearOptions}
                            placeholder="Tahun ajaran aktif"
                        />
                        <FilterSelect
                            value={filters.program}
                            onChange={(value) => apply({ program: value })}
                            options={programs}
                            placeholder="Semua program"
                        />
                        <FilterSelect
                            value={filters.status}
                            onChange={(value) => apply({ status: value })}
                            options={statuses}
                            placeholder="Semua status"
                        />
                    </>
                }
                buildValues={(row) => ({
                    student_id: row?.student_id ?? '',
                    program: row?.program ?? 'pip',
                    provider: row?.provider ?? '',
                    amount: row?.amount ?? '',
                    status: row?.status ?? 'diusulkan',
                    decided_on: row?.decided_on ?? '',
                    notes: row?.notes ?? '',
                })}
                columns={[
                    {
                        header: 'Siswa',
                        cell: (row) => (
                            <div>
                                <div className="font-medium">
                                    {row.student_name ?? '—'}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    {row.class_name ?? 'Tanpa kelas'} ·{' '}
                                    {row.student_nis}
                                </div>
                            </div>
                        ),
                    },
                    {
                        header: 'Program',
                        cell: (row) => (
                            <div>
                                <div>{programLabel(row.program)}</div>
                                {row.provider && (
                                    <div className="text-xs text-muted-foreground">
                                        {row.provider}
                                    </div>
                                )}
                            </div>
                        ),
                    },
                    {
                        header: 'Nominal',
                        cell: (row) =>
                            row.amount !== null ? rupiah(row.amount) : '—',
                        className: 'w-36 whitespace-nowrap',
                    },
                    {
                        header: 'Status',
                        cell: (row) => (
                            <Badge variant={statusVariant[row.status]}>
                                {statusLabel(row.status)}
                            </Badge>
                        ),
                        className: 'w-28',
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
                        name: 'program',
                        label: 'Program',
                        type: 'select',
                        required: true,
                        defaultValue: 'pip',
                        options: programs,
                    },
                    {
                        name: 'provider',
                        label: 'Pemberi Beasiswa',
                        placeholder: 'Contoh: Kemendikdasmen, Pemkab Asahan',
                    },
                    {
                        name: 'amount',
                        label: 'Nominal (Rp)',
                        type: 'number',
                    },
                    {
                        name: 'status',
                        label: 'Status',
                        type: 'select',
                        required: true,
                        defaultValue: 'diusulkan',
                        options: statuses,
                    },
                    {
                        name: 'decided_on',
                        label: 'Tanggal SK/Pencairan',
                        type: 'date',
                    },
                    { name: 'notes', label: 'Catatan', type: 'textarea' },
                ]}
            />
        </>
    );
}

ScholarshipsPage.layout = {
    breadcrumbs: [
        { title: 'Kesiswaan', href: '/kesiswaan' },
        { title: 'Beasiswa & PIP', href: '/kesiswaan/beasiswa' },
    ],
};
