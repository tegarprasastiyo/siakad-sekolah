import { router } from '@inertiajs/react';
import { useState } from 'react';
import { Briefcase, Search, TrendingUp, UserCheck, Users } from 'lucide-react';
import { formatDate } from '@/components/finance/format';
import FilterSelect from '@/components/master/filter-select';
import MasterPage from '@/components/master/master-page';
import StatCard from '@/components/stat-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useCan } from '@/hooks/use-can';
import type { Paginated, SelectOption } from '@/types';

type Activity =
    | 'belum_terdata'
    | 'bekerja'
    | 'kuliah'
    | 'wirausaha'
    | 'mencari_kerja'
    | 'lainnya';

type Alumnus = {
    id: number;
    name: string;
    nis: string | null;
    major_id: number | null;
    major: { id: number; code: string } | null;
    graduation_year: number;
    phone: string | null;
    activity: Activity;
    institution: string | null;
    position: string | null;
    industry_partner_id: number | null;
    partner: { id: number; name: string } | null;
    is_linear: boolean | null;
    traced_at: string | null;
    notes: string | null;
};

type Props = {
    alumni: Paginated<Alumnus>;
    filters: {
        search: string;
        tahun: string;
        kegiatan: string;
        jurusan: string;
    };
    summary: {
        total: number;
        traced: number;
        absorbed: number;
        absorbed_rate: number | null;
        linear_rate: number | null;
        by_activity: Record<Activity, number>;
    };
    years: SelectOption[];
    activities: SelectOption[];
    majors: SelectOption[];
    partners: SelectOption[];
    pending_graduates: number;
};

const activityVariant: Record<Activity, 'default' | 'secondary' | 'outline'> = {
    belum_terdata: 'outline',
    bekerja: 'default',
    kuliah: 'secondary',
    wirausaha: 'secondary',
    mencari_kerja: 'outline',
    lainnya: 'outline',
};

const percent = (value: number | null) =>
    value === null ? '—' : `${value.toLocaleString('id-ID')}%`;

export default function AlumniPage({
    alumni,
    filters,
    summary,
    years,
    activities,
    majors,
    partners,
    pending_graduates,
}: Props) {
    const can = useCan();
    const manage = can('bkk.manage');
    const [syncing, setSyncing] = useState(false);
    const activityLabel = (value: Activity) =>
        activities.find((item) => item.value === value)?.label ?? value;

    const apply = (params: Partial<Props['filters']>) =>
        router.get(
            '/bkk/alumni',
            {
                search: filters.search || undefined,
                tahun: filters.tahun || undefined,
                kegiatan: filters.kegiatan || undefined,
                jurusan: filters.jurusan || undefined,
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
        <>
            <div className="grid gap-4 px-4 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    icon={Users}
                    label="Alumni"
                    value={summary.total.toLocaleString('id-ID')}
                    hint={`${summary.by_activity.belum_terdata.toLocaleString('id-ID')} belum terdata`}
                />
                <StatCard
                    icon={TrendingUp}
                    label="Keterserapan"
                    value={percent(summary.absorbed_rate)}
                    hint="Bekerja, kuliah, atau wirausaha, dari alumni yang terdata"
                />
                <StatCard
                    icon={Briefcase}
                    label="Bekerja sesuai jurusan"
                    value={percent(summary.linear_rate)}
                    hint={`Dari ${summary.by_activity.bekerja.toLocaleString('id-ID')} alumni yang bekerja`}
                />
                <StatCard
                    icon={Search}
                    label="Mencari kerja"
                    value={summary.by_activity.mencari_kerja.toLocaleString(
                        'id-ID',
                    )}
                    hint="Calon peserta lowongan BKK"
                />
            </div>
            <MasterPage<Alumnus>
                title="Penelusuran Alumni"
                description="Kegiatan lulusan setelah lulus. Siswa yang diluluskan lewat Kenaikan Kelas otomatis masuk ke sini."
                resource="/bkk/alumni"
                rows={alumni}
                searchValue={filters.search}
                searchPlaceholder="Cari nama, NIS, atau tempat kerja/kampus…"
                createLabel="Tambah Alumni"
                editLabel="Perbarui Penelusuran"
                deleteLabel={(row) => `Data alumni ${row.name}`}
                emptyText="Belum ada data alumni yang cocok."
                can={{ create: manage, update: manage, delete: manage }}
                headerExtra={
                    manage && pending_graduates > 0 ? (
                        <Button
                            size="sm"
                            variant="outline"
                            disabled={syncing}
                            onClick={() =>
                                router.post(
                                    '/bkk/alumni/tarik',
                                    {},
                                    {
                                        preserveScroll: true,
                                        onStart: () => setSyncing(true),
                                        onFinish: () => setSyncing(false),
                                    },
                                )
                            }
                        >
                            <UserCheck className="size-4" />
                            {syncing
                                ? 'Menarik…'
                                : `Tarik ${pending_graduates} siswa lulus`}
                        </Button>
                    ) : undefined
                }
                filterBar={
                    <>
                        <FilterSelect
                            value={filters.tahun}
                            onChange={(value) => apply({ tahun: value })}
                            options={years}
                            placeholder="Semua angkatan"
                        />
                        <FilterSelect
                            value={filters.jurusan}
                            onChange={(value) => apply({ jurusan: value })}
                            options={majors}
                            placeholder="Semua jurusan"
                        />
                        <FilterSelect
                            value={filters.kegiatan}
                            onChange={(value) => apply({ kegiatan: value })}
                            options={activities}
                            placeholder="Semua kegiatan"
                        />
                    </>
                }
                buildValues={(row) => ({
                    name: row?.name ?? '',
                    nis: row?.nis ?? '',
                    major_id: row?.major_id ? String(row.major_id) : '',
                    graduation_year: row?.graduation_year ?? '',
                    phone: row?.phone ?? '',
                    activity: row?.activity ?? 'belum_terdata',
                    institution: row?.institution ?? '',
                    position: row?.position ?? '',
                    industry_partner_id: row?.industry_partner_id
                        ? String(row.industry_partner_id)
                        : '',
                    is_linear:
                        row?.is_linear === null || row?.is_linear === undefined
                            ? ''
                            : row.is_linear
                              ? '1'
                              : '0',
                    traced_at: row?.traced_at ?? '',
                    notes: row?.notes ?? '',
                })}
                columns={[
                    {
                        header: 'Alumni',
                        cell: (row) => (
                            <div>
                                <div className="font-medium">{row.name}</div>
                                <div className="text-xs text-muted-foreground">
                                    {[
                                        `Lulus ${row.graduation_year}`,
                                        row.major?.code,
                                        row.nis,
                                    ]
                                        .filter(Boolean)
                                        .join(' · ')}
                                </div>
                            </div>
                        ),
                    },
                    {
                        header: 'Kegiatan',
                        cell: (row) => (
                            <div>
                                <Badge variant={activityVariant[row.activity]}>
                                    {activityLabel(row.activity)}
                                </Badge>
                                {row.activity === 'bekerja' &&
                                    row.is_linear !== null && (
                                        <span className="ml-2 text-xs text-muted-foreground">
                                            {row.is_linear
                                                ? 'Sesuai jurusan'
                                                : 'Tidak sesuai jurusan'}
                                        </span>
                                    )}
                            </div>
                        ),
                        className: 'w-56',
                    },
                    {
                        header: 'Tempat',
                        cell: (row) => {
                            const place =
                                row.partner?.name ?? row.institution ?? null;

                            return place ? (
                                <div>
                                    <div>{place}</div>
                                    {row.position && (
                                        <div className="text-xs text-muted-foreground">
                                            {row.position}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <span className="text-muted-foreground">—</span>
                            );
                        },
                    },
                    {
                        header: 'Terakhir ditelusuri',
                        cell: (row) =>
                            row.traced_at ? (
                                formatDate(row.traced_at)
                            ) : (
                                <span className="text-muted-foreground">—</span>
                            ),
                        className: 'w-40 whitespace-nowrap',
                    },
                ]}
                fields={[
                    { name: 'name', label: 'Nama', required: true },
                    { name: 'nis', label: 'NIS' },
                    {
                        name: 'major_id',
                        label: 'Jurusan',
                        type: 'select',
                        options: majors,
                    },
                    {
                        name: 'graduation_year',
                        label: 'Tahun Lulus',
                        type: 'number',
                        required: true,
                    },
                    { name: 'phone', label: 'Telepon Alumni' },
                    {
                        name: 'activity',
                        label: 'Kegiatan Sekarang',
                        type: 'select',
                        required: true,
                        defaultValue: 'belum_terdata',
                        options: activities,
                    },
                    {
                        name: 'industry_partner_id',
                        label: 'Bekerja di Mitra Industri',
                        type: 'select',
                        options: partners,
                        help: 'Hanya untuk alumni yang bekerja di mitra BKK.',
                    },
                    {
                        name: 'institution',
                        label: 'Tempat Kerja/Kampus/Usaha',
                    },
                    { name: 'position', label: 'Jabatan/Program Studi' },
                    {
                        name: 'is_linear',
                        label: 'Sesuai Jurusan?',
                        type: 'select',
                        options: [
                            { value: '1', label: 'Ya, sesuai jurusan' },
                            { value: '0', label: 'Tidak sesuai' },
                        ],
                        help: 'Hanya dihitung untuk alumni yang bekerja.',
                    },
                    {
                        name: 'traced_at',
                        label: 'Tanggal Penelusuran',
                        type: 'date',
                    },
                    { name: 'notes', label: 'Catatan', type: 'textarea' },
                ]}
            />
        </>
    );
}

AlumniPage.layout = {
    breadcrumbs: [
        { title: 'BKK', href: '/bkk/mitra' },
        { title: 'Penelusuran Alumni', href: '/bkk/alumni' },
    ],
};
