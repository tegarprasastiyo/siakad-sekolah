import { Link, router } from '@inertiajs/react';
import { CalendarDays, FileText, ListChecks, Sigma, Users } from 'lucide-react';
import BkLetterMenu from '@/components/bk/letter-menu';
import FilterSelect from '@/components/master/filter-select';
import MasterPage from '@/components/master/master-page';
import StatCard from '@/components/stat-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { useCan } from '@/hooks/use-can';
import type { Paginated, SelectOption } from '@/types';

type DisciplineRow = {
    id: number;
    student_id: number;
    student_name: string | null;
    student_nis: string | null;
    class_name: string | null;
    violation_type_id: number;
    violation_name: string | null;
    violation_category: 'ringan' | 'sedang' | 'berat' | null;
    points: number;
    occurred_on: string;
    description: string | null;
    action_taken: string | null;
    reporter: string | null;
};

type RankingRow = {
    student_id: number;
    name: string;
    class_name: string | null;
    points: number;
    records: number;
};

type Props = {
    records: Paginated<DisciplineRow>;
    filters: { search: string; class_id: number | null };
    activeYear: string | null;
    summary: {
        records: number;
        students: number;
        points: number;
        this_month: number;
    };
    ranking: RankingRow[];
    studentOptions: SelectOption[];
    classOptions: SelectOption[];
    violationOptions: SelectOption[];
};

const formatDate = (value: string) =>
    new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });

const today = () => new Date().toISOString().slice(0, 10);

export default function DisciplinePage({
    records,
    filters,
    activeYear,
    summary,
    ranking,
    studentOptions,
    classOptions,
    violationOptions,
}: Props) {
    const can = useCan();

    const applyClass = (value: string) => {
        router.get(
            '/bk/kedisiplinan',
            {
                search: filters.search || undefined,
                class_id: value || undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    return (
        <>
            <div className="grid gap-4 px-4 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    icon={ListChecks}
                    label="Catatan pelanggaran"
                    value={summary.records}
                    hint={activeYear ? `Tahun ajaran ${activeYear}` : undefined}
                />
                <StatCard
                    icon={Users}
                    label="Siswa tercatat"
                    value={summary.students}
                />
                <StatCard
                    icon={Sigma}
                    label="Total poin"
                    value={summary.points}
                />
                <StatCard
                    icon={CalendarDays}
                    label="Bulan ini"
                    value={summary.this_month}
                />
            </div>

            <MasterPage<DisciplineRow>
                title="Kedisiplinan"
                description={
                    activeYear
                        ? `Catatan pelanggaran tata tertib tahun ajaran ${activeYear}. Poin disalin dari jenis pelanggaran saat dicatat.`
                        : 'Belum ada tahun ajaran aktif — catatan baru belum dapat disimpan.'
                }
                resource="/bk/kedisiplinan"
                rows={records}
                searchValue={filters.search}
                searchPlaceholder="Cari nama atau NIS siswa…"
                createLabel="Catat Pelanggaran"
                editLabel="Ubah Catatan"
                deleteLabel={(row) =>
                    `Catatan ${row.violation_name ?? ''} untuk ${row.student_name ?? ''}`
                }
                emptyText="Belum ada catatan pelanggaran."
                can={{
                    create: can('discipline.create'),
                    update: can('discipline.update'),
                    delete: can('discipline.delete'),
                }}
                headerExtra={
                    can('letters.create') ? (
                        <Button size="sm" variant="outline" asChild>
                            <Link href="/letters/buat?kategori=bk">
                                <FileText className="size-4" />
                                Surat BK
                            </Link>
                        </Button>
                    ) : undefined
                }
                filterBar={
                    classOptions.length > 1 ? (
                        <FilterSelect
                            value={
                                filters.class_id ? String(filters.class_id) : ''
                            }
                            onChange={applyClass}
                            options={classOptions}
                            placeholder="Semua kelas"
                        />
                    ) : undefined
                }
                extraRowActions={(row) =>
                    can('letters.create') ? (
                        <BkLetterMenu
                            studentId={row.student_id}
                            disciplineId={row.id}
                        />
                    ) : null
                }
                buildValues={(row) => ({
                    student_id: row?.student_id ?? '',
                    violation_type_id: row?.violation_type_id ?? '',
                    occurred_on: row?.occurred_on ?? today(),
                    description: row?.description ?? '',
                    action_taken: row?.action_taken ?? '',
                })}
                columns={[
                    {
                        header: 'Tanggal',
                        cell: (row) => formatDate(row.occurred_on),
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
                        header: 'Pelanggaran',
                        cell: (row) => (
                            <div>
                                <div>{row.violation_name ?? '—'}</div>
                                {row.action_taken && (
                                    <div className="line-clamp-1 text-xs text-muted-foreground">
                                        Tindak lanjut: {row.action_taken}
                                    </div>
                                )}
                            </div>
                        ),
                    },
                    {
                        header: 'Poin',
                        cell: (row) => (
                            <Badge
                                variant={
                                    row.violation_category === 'berat'
                                        ? 'destructive'
                                        : 'outline'
                                }
                            >
                                {row.points}
                            </Badge>
                        ),
                        className: 'w-16',
                    },
                    {
                        header: 'Pencatat',
                        cell: (row) => (
                            <span className="text-muted-foreground">
                                {row.reporter ?? '—'}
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
                        name: 'violation_type_id',
                        label: 'Jenis Pelanggaran',
                        type: 'select',
                        required: true,
                        options: violationOptions,
                    },
                    {
                        name: 'occurred_on',
                        label: 'Tanggal Kejadian',
                        type: 'date',
                        required: true,
                    },
                    {
                        name: 'description',
                        label: 'Kronologi',
                        type: 'textarea',
                    },
                    {
                        name: 'action_taken',
                        label: 'Tindak Lanjut',
                        type: 'textarea',
                        help: 'Terlihat oleh orang tua di portal Anak Saya.',
                    },
                ]}
            />

            <div className="px-4 pb-4">
                <Card>
                    <CardHeader>
                        <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                            Akumulasi poin
                        </div>
                        <CardTitle className="mt-1 text-xl">
                            10 poin tertinggi
                        </CardTitle>
                        <CardDescription>
                            Siswa dengan akumulasi poin terbesar pada tahun
                            ajaran aktif — prioritas pembinaan.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                        {ranking.length > 0 ? (
                            <ul className="divide-y">
                                {ranking.map((row, index) => (
                                    <li
                                        key={row.student_id}
                                        className="flex items-center justify-between gap-3 px-6 py-3 text-sm"
                                    >
                                        <div className="flex min-w-0 items-center gap-3">
                                            <span className="w-5 text-right text-muted-foreground tabular-nums">
                                                {index + 1}
                                            </span>
                                            <div className="min-w-0">
                                                <div className="truncate font-medium">
                                                    {row.name}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {row.class_name ??
                                                        'Tanpa kelas'}{' '}
                                                    · {row.records} catatan
                                                </div>
                                            </div>
                                        </div>
                                        <Badge variant="outline">
                                            {row.points} poin
                                        </Badge>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="px-6 pb-6 text-sm text-muted-foreground">
                                Belum ada poin tercatat.
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

DisciplinePage.layout = {
    breadcrumbs: [
        { title: 'Bimbingan Konseling', href: '/bk/kedisiplinan' },
        { title: 'Kedisiplinan', href: '/bk/kedisiplinan' },
    ],
};
