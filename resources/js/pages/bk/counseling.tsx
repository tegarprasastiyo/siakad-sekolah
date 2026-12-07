import { router } from '@inertiajs/react';
import { CircleCheck, CircleDot, Eye, Lock } from 'lucide-react';
import BkLetterMenu from '@/components/bk/letter-menu';
import FilterSelect from '@/components/master/filter-select';
import MasterPage from '@/components/master/master-page';
import StatCard from '@/components/stat-card';
import { Badge } from '@/components/ui/badge';
import { useCan } from '@/hooks/use-can';
import type { Paginated, SelectOption } from '@/types';

type Category = 'pribadi' | 'sosial' | 'belajar' | 'karier';
type Status = 'terbuka' | 'dipantau' | 'selesai';

type CounselingRow = {
    id: number;
    student_id: number;
    student_name: string | null;
    student_nis: string | null;
    class_name: string | null;
    session_date: string;
    category: Category;
    status: Status;
    summary: string;
    follow_up: string | null;
    counselor: string | null;
};

type Props = {
    records: Paginated<CounselingRow>;
    filters: { search: string; status: string; category: string };
    activeYear: string | null;
    summary: Record<Status, number>;
    studentOptions: SelectOption[];
};

const categoryOptions: SelectOption[] = [
    { value: 'pribadi', label: 'Pribadi' },
    { value: 'sosial', label: 'Sosial' },
    { value: 'belajar', label: 'Belajar' },
    { value: 'karier', label: 'Karier' },
];

const statusOptions: SelectOption[] = [
    { value: 'terbuka', label: 'Terbuka' },
    { value: 'dipantau', label: 'Dipantau' },
    { value: 'selesai', label: 'Selesai' },
];

const statusVariant: Record<Status, 'destructive' | 'secondary' | 'outline'> = {
    terbuka: 'destructive',
    dipantau: 'secondary',
    selesai: 'outline',
};

const labelOf = (options: SelectOption[], value: string) =>
    options.find((option) => option.value === value)?.label ?? value;

const formatDate = (value: string) =>
    new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });

const today = () => new Date().toISOString().slice(0, 10);

export default function CounselingPage({
    records,
    filters,
    activeYear,
    summary,
    studentOptions,
}: Props) {
    const can = useCan();

    const applyFilter = (key: 'status' | 'category', value: string) => {
        router.get(
            '/bk/konseling',
            {
                search: filters.search || undefined,
                status:
                    (key === 'status' ? value : filters.status) || undefined,
                category:
                    (key === 'category' ? value : filters.category) ||
                    undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    return (
        <>
            <div className="grid gap-4 px-4 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    icon={CircleDot}
                    label="Kasus terbuka"
                    value={summary.terbuka}
                    hint={activeYear ? `Tahun ajaran ${activeYear}` : undefined}
                />
                <StatCard
                    icon={Eye}
                    label="Dipantau"
                    value={summary.dipantau}
                />
                <StatCard
                    icon={CircleCheck}
                    label="Selesai"
                    value={summary.selesai}
                />
                <StatCard
                    icon={Lock}
                    label="Kerahasiaan"
                    value="Rahasia"
                    hint="Hanya BK & kepala sekolah; akses tercatat"
                />
            </div>

            <MasterPage<CounselingRow>
                title="Catatan Konseling"
                description="Catatan sesi bimbingan konseling. Bersifat rahasia: tidak tampil bagi wali kelas maupun orang tua."
                resource="/bk/konseling"
                rows={records}
                searchValue={filters.search}
                searchPlaceholder="Cari nama atau NIS siswa…"
                createLabel="Catat Sesi"
                editLabel="Ubah Catatan Konseling"
                deleteLabel={(row) =>
                    `Catatan konseling ${row.student_name ?? ''} (${formatDate(row.session_date)})`
                }
                emptyText="Belum ada catatan konseling."
                can={{
                    create: can('counseling.create'),
                    update: can('counseling.update'),
                    delete: can('counseling.delete'),
                }}
                filterBar={
                    <>
                        <FilterSelect
                            value={filters.status}
                            onChange={(value) => applyFilter('status', value)}
                            options={statusOptions}
                            placeholder="Semua status"
                        />
                        <FilterSelect
                            value={filters.category}
                            onChange={(value) => applyFilter('category', value)}
                            options={categoryOptions}
                            placeholder="Semua kategori"
                        />
                    </>
                }
                extraRowActions={(row) =>
                    can('letters.create') ? (
                        <BkLetterMenu studentId={row.student_id} />
                    ) : null
                }
                buildValues={(row) => ({
                    student_id: row?.student_id ?? '',
                    session_date: row?.session_date ?? today(),
                    category: row?.category ?? '',
                    status: row?.status ?? 'terbuka',
                    summary: row?.summary ?? '',
                    follow_up: row?.follow_up ?? '',
                })}
                columns={[
                    {
                        header: 'Tanggal',
                        cell: (row) => formatDate(row.session_date),
                        className: 'w-28 whitespace-nowrap',
                    },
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
                        header: 'Uraian',
                        cell: (row) => (
                            <div className="max-w-md">
                                <div className="line-clamp-2">
                                    {row.summary}
                                </div>
                                {row.follow_up && (
                                    <div className="line-clamp-1 text-xs text-muted-foreground">
                                        Tindak lanjut: {row.follow_up}
                                    </div>
                                )}
                            </div>
                        ),
                    },
                    {
                        header: 'Kategori',
                        cell: (row) => labelOf(categoryOptions, row.category),
                        className: 'w-24',
                    },
                    {
                        header: 'Status',
                        cell: (row) => (
                            <Badge variant={statusVariant[row.status]}>
                                {labelOf(statusOptions, row.status)}
                            </Badge>
                        ),
                        className: 'w-24',
                    },
                    {
                        header: 'Konselor',
                        cell: (row) => (
                            <span className="text-muted-foreground">
                                {row.counselor ?? '—'}
                            </span>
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
                        options: studentOptions,
                    },
                    {
                        name: 'session_date',
                        label: 'Tanggal Sesi',
                        type: 'date',
                        required: true,
                    },
                    {
                        name: 'category',
                        label: 'Kategori',
                        type: 'select',
                        required: true,
                        options: categoryOptions,
                    },
                    {
                        name: 'status',
                        label: 'Status',
                        type: 'select',
                        required: true,
                        options: statusOptions,
                    },
                    {
                        name: 'summary',
                        label: 'Uraian',
                        type: 'textarea',
                        required: true,
                        help: 'Disimpan terenkripsi.',
                    },
                    {
                        name: 'follow_up',
                        label: 'Tindak Lanjut',
                        type: 'textarea',
                    },
                ]}
            />
        </>
    );
}

CounselingPage.layout = {
    breadcrumbs: [
        { title: 'Bimbingan Konseling', href: '/bk/konseling' },
        { title: 'Catatan Konseling', href: '/bk/konseling' },
    ],
};
