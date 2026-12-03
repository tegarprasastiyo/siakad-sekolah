import { router } from '@inertiajs/react';
import { formatDate } from '@/components/finance/format';
import FilterSelect from '@/components/master/filter-select';
import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { useCan } from '@/hooks/use-can';
import type { Paginated, SelectOption } from '@/types';

type Status = 'direncanakan' | 'berjalan' | 'selesai' | 'batal';

type Internship = {
    id: number;
    student_id: number;
    student: { name: string; nis: string; class: string | null } | null;
    industry_partner_id: number;
    partner: string | null;
    academic_year_id: number | null;
    supervisor_id: number | null;
    supervisor: string | null;
    mentor_name: string | null;
    start_date: string;
    end_date: string;
    status: Status;
    score: string | null;
    notes: string | null;
};

type Props = {
    internships: Paginated<Internship>;
    filters: { search: string; status: string; mitra: string };
    counts: Record<Status, number>;
    statuses: SelectOption[];
    students: SelectOption[];
    partners: SelectOption[];
    teachers: SelectOption[];
    years: SelectOption[];
    active_year_id: number | null;
};

const statusVariant: Record<
    Status,
    'default' | 'secondary' | 'outline' | 'destructive'
> = {
    direncanakan: 'outline',
    berjalan: 'default',
    selesai: 'secondary',
    batal: 'outline',
};

export default function InternshipsPage({
    internships,
    filters,
    counts,
    statuses,
    students,
    partners,
    teachers,
    years,
    active_year_id,
}: Props) {
    const can = useCan();
    const manage = can('bkk.manage');
    const statusLabel = (value: Status) =>
        statuses.find((item) => item.value === value)?.label ?? value;

    const apply = (params: Partial<Props['filters']>) =>
        router.get(
            '/bkk/pkl',
            {
                search: filters.search || undefined,
                status: filters.status || undefined,
                mitra: filters.mitra || undefined,
                ...Object.fromEntries(
                    Object.entries(params).map(([key, value]) => [
                        key,
                        value || undefined,
                    ]),
                ),
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );

    return (
        <MasterPage<Internship>
            title="Penempatan PKL"
            description={`${counts.berjalan} siswa sedang PKL, ${counts.direncanakan} direncanakan, ${counts.selesai} selesai.`}
            resource="/bkk/pkl"
            rows={internships}
            searchValue={filters.search}
            searchPlaceholder="Cari nama atau NIS siswa…"
            createLabel="Tempatkan Siswa"
            editLabel="Ubah Data PKL"
            deleteLabel={(row) => `PKL ${row.student?.name ?? ''}`}
            emptyText="Belum ada penempatan PKL."
            can={{ create: manage, update: manage, delete: manage }}
            filterBar={
                <>
                    <FilterSelect
                        value={filters.status}
                        onChange={(value) => apply({ status: value })}
                        options={statuses}
                        placeholder="Semua status"
                    />
                    <FilterSelect
                        value={filters.mitra}
                        onChange={(value) => apply({ mitra: value })}
                        options={partners}
                        placeholder="Semua mitra"
                    />
                </>
            }
            buildValues={(row) => ({
                student_id: row ? String(row.student_id) : '',
                industry_partner_id: row ? String(row.industry_partner_id) : '',
                academic_year_id: row
                    ? row.academic_year_id
                        ? String(row.academic_year_id)
                        : ''
                    : active_year_id
                      ? String(active_year_id)
                      : '',
                supervisor_id: row?.supervisor_id
                    ? String(row.supervisor_id)
                    : '',
                mentor_name: row?.mentor_name ?? '',
                start_date: row?.start_date ?? '',
                end_date: row?.end_date ?? '',
                status: row?.status ?? 'direncanakan',
                score: row?.score ?? '',
                notes: row?.notes ?? '',
            })}
            columns={[
                {
                    header: 'Siswa',
                    cell: (row) => (
                        <div>
                            <div className="font-medium">
                                {row.student?.name ?? '—'}
                            </div>
                            <div className="text-xs text-muted-foreground">
                                {row.student?.class ?? 'Sudah lulus'} ·{' '}
                                {row.student?.nis}
                            </div>
                        </div>
                    ),
                },
                {
                    header: 'Mitra',
                    cell: (row) => (
                        <div>
                            <div>{row.partner}</div>
                            <div className="text-xs text-muted-foreground">
                                {[row.supervisor, row.mentor_name]
                                    .filter(Boolean)
                                    .join(' · ') || 'Pembimbing belum diisi'}
                            </div>
                        </div>
                    ),
                },
                {
                    header: 'Periode',
                    cell: (row) =>
                        `${formatDate(row.start_date)} – ${formatDate(row.end_date)}`,
                    className: 'w-52 whitespace-nowrap',
                },
                {
                    header: 'Status',
                    cell: (row) => (
                        <div className="flex items-center gap-2">
                            <Badge variant={statusVariant[row.status]}>
                                {statusLabel(row.status)}
                            </Badge>
                            {row.score !== null && (
                                <span className="tabular-nums">
                                    {Number(row.score)}
                                </span>
                            )}
                        </div>
                    ),
                    className: 'w-36',
                },
            ]}
            fields={[
                {
                    name: 'student_id',
                    label: 'Siswa',
                    type: 'select',
                    required: true,
                    options: students,
                },
                {
                    name: 'industry_partner_id',
                    label: 'Mitra Industri',
                    type: 'select',
                    required: true,
                    options: partners,
                },
                {
                    name: 'academic_year_id',
                    label: 'Tahun Ajaran',
                    type: 'select',
                    options: years,
                    defaultValue: active_year_id ?? undefined,
                },
                {
                    name: 'start_date',
                    label: 'Mulai',
                    type: 'date',
                    required: true,
                },
                {
                    name: 'end_date',
                    label: 'Selesai',
                    type: 'date',
                    required: true,
                },
                {
                    name: 'supervisor_id',
                    label: 'Guru Pembimbing',
                    type: 'select',
                    options: teachers,
                },
                { name: 'mentor_name', label: 'Pembimbing Industri' },
                {
                    name: 'status',
                    label: 'Status',
                    type: 'select',
                    required: true,
                    defaultValue: 'direncanakan',
                    options: statuses,
                },
                {
                    name: 'score',
                    label: 'Nilai PKL',
                    type: 'number',
                    help: 'Diisi setelah status Selesai, 0–100.',
                },
                { name: 'notes', label: 'Catatan', type: 'textarea' },
            ]}
        />
    );
}

InternshipsPage.layout = {
    breadcrumbs: [
        { title: 'BKK', href: '/bkk/mitra' },
        { title: 'Penempatan PKL', href: '/bkk/pkl' },
    ],
};
