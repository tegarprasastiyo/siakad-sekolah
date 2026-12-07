import { router } from '@inertiajs/react';
import { Download, Medal, Trophy } from 'lucide-react';
import FilterSelect from '@/components/master/filter-select';
import MasterPage from '@/components/master/master-page';
import StatCard from '@/components/stat-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useCan } from '@/hooks/use-can';
import type { Paginated, SelectOption } from '@/types';

type Achievement = {
    id: number;
    student_id: number;
    student_name: string | null;
    student_nis: string | null;
    class_name: string | null;
    extracurricular_id: number | null;
    extracurricular: string | null;
    title: string;
    field: 'akademik' | 'non_akademik';
    level: string;
    rank: string;
    organizer: string | null;
    achieved_on: string;
    notes: string | null;
};

type Filters = { search: string; tingkat: string; tahun: number | null };

type Props = {
    rows: Paginated<Achievement>;
    filters: Filters;
    byLevel: { key: string; label: string; total: number }[];
    yearOptions: SelectOption[];
    studentOptions: SelectOption[];
    extracurricularOptions: SelectOption[];
    fields: SelectOption[];
    levels: SelectOption[];
};

const formatDate = (value: string) =>
    new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });

const today = () => new Date().toISOString().slice(0, 10);

export default function AchievementsPage({
    rows,
    filters,
    byLevel,
    yearOptions,
    studentOptions,
    extracurricularOptions,
    fields,
    levels,
}: Props) {
    const can = useCan();
    const manage = can('student_affairs.manage');
    const total = byLevel.reduce((sum, item) => sum + item.total, 0);
    const regionalUp = byLevel
        .filter((item) =>
            ['provinsi', 'nasional', 'internasional'].includes(item.key),
        )
        .reduce((sum, item) => sum + item.total, 0);
    const levelLabel = (value: string) =>
        levels.find((item) => item.value === value)?.label ?? value;

    const query = (params: Partial<Filters> = {}) =>
        Object.fromEntries(
            Object.entries({ ...filters, ...params }).filter(
                ([, value]) => value !== '' && value !== null,
            ),
        );
    const apply = (params: Partial<Filters>) =>
        router.get('/kesiswaan/prestasi', query(params), {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });

    return (
        <>
            <div className="grid gap-4 px-4 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    icon={Trophy}
                    label="Prestasi tercatat"
                    value={total}
                />
                <StatCard
                    icon={Medal}
                    label="Provinsi ke atas"
                    value={regionalUp}
                />
                {byLevel
                    .filter((item) =>
                        ['kabupaten', 'nasional'].includes(item.key),
                    )
                    .map((item) => (
                        <StatCard
                            key={item.key}
                            icon={Medal}
                            label={`Tingkat ${item.label}`}
                            value={item.total}
                        />
                    ))}
            </div>

            <MasterPage<Achievement>
                title="Prestasi Siswa"
                description="Buku prestasi siswa bidang akademik dan non-akademik. Prestasi tahun ajaran ini ikut tercetak di rapor."
                resource="/kesiswaan/prestasi"
                rows={rows}
                searchValue={filters.search}
                searchPlaceholder="Cari nama siswa, NIS, atau lomba…"
                createLabel="Catat Prestasi"
                editLabel="Ubah Prestasi"
                deleteLabel={(row) => `Prestasi ${row.title}`}
                emptyText="Belum ada prestasi tercatat pada tahun ajaran ini."
                can={{ create: manage, update: manage, delete: manage }}
                headerExtra={
                    <Button asChild size="sm" variant="outline">
                        <a
                            href={`/kesiswaan/prestasi/ekspor?${new URLSearchParams(query() as Record<string, string>).toString()}`}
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
                            value={filters.tingkat}
                            onChange={(value) => apply({ tingkat: value })}
                            options={levels}
                            placeholder="Semua tingkat"
                        />
                    </>
                }
                buildValues={(row) => ({
                    student_id: row?.student_id ?? '',
                    title: row?.title ?? '',
                    field: row?.field ?? 'non_akademik',
                    level: row?.level ?? '',
                    rank: row?.rank ?? '',
                    organizer: row?.organizer ?? '',
                    achieved_on: row?.achieved_on ?? today(),
                    extracurricular_id: row?.extracurricular_id ?? '',
                    notes: row?.notes ?? '',
                })}
                columns={[
                    {
                        header: 'Tanggal',
                        cell: (row) => formatDate(row.achieved_on),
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
                        header: 'Prestasi',
                        cell: (row) => (
                            <div>
                                <div className="font-medium">{row.rank}</div>
                                <div className="text-xs text-muted-foreground">
                                    {row.title}
                                    {row.organizer ? ` · ${row.organizer}` : ''}
                                </div>
                            </div>
                        ),
                    },
                    {
                        header: 'Tingkat',
                        cell: (row) => (
                            <Badge variant="secondary">
                                {levelLabel(row.level)}
                            </Badge>
                        ),
                        className: 'w-32',
                    },
                    {
                        header: 'Bidang',
                        cell: (row) =>
                            row.field === 'akademik'
                                ? 'Akademik'
                                : 'Non-akademik',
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
                        name: 'title',
                        label: 'Nama Lomba/Kegiatan',
                        required: true,
                        placeholder:
                            'Contoh: Lomba Kompetensi Siswa bidang Hotel',
                    },
                    {
                        name: 'rank',
                        label: 'Peringkat',
                        required: true,
                        placeholder: 'Contoh: Juara 1, Medali Perak, Finalis',
                    },
                    {
                        name: 'level',
                        label: 'Tingkat',
                        type: 'select',
                        required: true,
                        options: levels,
                    },
                    {
                        name: 'field',
                        label: 'Bidang',
                        type: 'select',
                        required: true,
                        defaultValue: 'non_akademik',
                        options: fields,
                    },
                    { name: 'organizer', label: 'Penyelenggara' },
                    {
                        name: 'achieved_on',
                        label: 'Tanggal',
                        type: 'date',
                        required: true,
                        defaultValue: today(),
                    },
                    {
                        name: 'extracurricular_id',
                        label: 'Melalui Ekskul',
                        type: 'select',
                        options: extracurricularOptions,
                    },
                    { name: 'notes', label: 'Catatan', type: 'textarea' },
                ]}
            />
        </>
    );
}

AchievementsPage.layout = {
    breadcrumbs: [
        { title: 'Kesiswaan', href: '/kesiswaan' },
        { title: 'Prestasi Siswa', href: '/kesiswaan/prestasi' },
    ],
};
