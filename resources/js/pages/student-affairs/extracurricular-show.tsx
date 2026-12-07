import { Link, router } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import FilterSelect from '@/components/master/filter-select';
import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Paginated, SelectOption } from '@/types';

type Member = {
    id: number;
    student_id: number;
    student_name: string | null;
    student_nis: string | null;
    class_name: string | null;
    position: string | null;
    predicate: 'SB' | 'B' | 'C' | 'K' | null;
    description: string | null;
};

type Props = {
    extracurricular: {
        id: number;
        name: string;
        category_label: string;
        coach: string | null;
        schedule: string | null;
        location: string | null;
        is_active: boolean;
    };
    members: Paginated<Member>;
    filters: { search: string; tahun: number | null };
    year: { id: number; name: string; is_active: boolean } | null;
    yearOptions: SelectOption[];
    studentOptions: SelectOption[];
    predicates: SelectOption[];
    canAssess: boolean;
};

export default function ExtracurricularShowPage({
    extracurricular,
    members,
    year,
    yearOptions,
    studentOptions,
    predicates,
    canAssess,
}: Props) {
    const editable = canAssess && year !== null;
    const predicateLabel = (value: Member['predicate']) =>
        predicates.find((item) => item.value === value)?.label ?? null;
    const info = [
        extracurricular.category_label,
        `Pembina: ${extracurricular.coach ?? 'belum ditentukan'}`,
        extracurricular.schedule,
        extracurricular.location,
    ]
        .filter(Boolean)
        .join(' · ');

    return (
        <MasterPage<Member>
            title={extracurricular.name}
            description={`${info}. Anggota, jabatan, dan predikat tahun ajaran ${year?.name ?? '—'} — predikat dan keterangan tampil di rapor siswa.`}
            resource="/kesiswaan/anggota-ekskul"
            rows={members}
            hideSearch
            createLabel="Tambah Anggota"
            editLabel="Ubah Anggota"
            deleteLabel={(row) =>
                `${row.student_name ?? 'siswa'} dari ${extracurricular.name}`
            }
            emptyText="Belum ada anggota pada tahun ajaran ini."
            can={{ create: editable, update: editable, delete: editable }}
            headerExtra={
                <Button size="sm" variant="outline" asChild>
                    <Link href="/kesiswaan/ekskul">
                        <ArrowLeft className="size-4" />
                        Semua Ekskul
                    </Link>
                </Button>
            }
            filterBar={
                <FilterSelect
                    value={year ? String(year.id) : ''}
                    onChange={(value) =>
                        router.get(
                            `/kesiswaan/ekskul/${extracurricular.id}`,
                            { tahun: value || undefined },
                            { preserveScroll: true, replace: true },
                        )
                    }
                    options={yearOptions}
                    placeholder="Tahun ajaran aktif"
                />
            }
            buildValues={(row) => ({
                extracurricular_id: extracurricular.id,
                academic_year_id: year?.id ?? '',
                student_id: row?.student_id ?? '',
                position: row?.position ?? '',
                predicate: row?.predicate ?? '',
                description: row?.description ?? '',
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
                    header: 'Jabatan',
                    cell: (row) =>
                        row.position ? (
                            <Badge variant="secondary">{row.position}</Badge>
                        ) : (
                            'Anggota'
                        ),
                    className: 'w-36',
                },
                {
                    header: 'Predikat',
                    cell: (row) => predicateLabel(row.predicate) ?? '—',
                    className: 'w-32',
                },
                {
                    header: 'Keterangan Rapor',
                    cell: (row) => (
                        <span className="line-clamp-2 text-sm">
                            {row.description ?? '—'}
                        </span>
                    ),
                },
            ]}
            fields={[
                {
                    name: 'extracurricular_id',
                    label: 'Ekskul',
                    type: 'hidden',
                    defaultValue: extracurricular.id,
                },
                {
                    name: 'academic_year_id',
                    label: 'Tahun Ajaran',
                    type: 'hidden',
                    defaultValue: year?.id ?? '',
                },
                {
                    name: 'student_id',
                    label: 'Siswa',
                    type: 'select',
                    required: true,
                    options: studentOptions,
                    help: 'Saat mengubah data, siswa tidak ikut berganti.',
                },
                {
                    name: 'position',
                    label: 'Jabatan',
                    placeholder:
                        'Kosongkan bila anggota biasa — contoh: Ketua OSIS',
                },
                {
                    name: 'predicate',
                    label: 'Predikat Rapor',
                    type: 'select',
                    options: predicates,
                },
                {
                    name: 'description',
                    label: 'Keterangan Rapor',
                    type: 'textarea',
                    placeholder:
                        'Contoh: Aktif mengikuti latihan dan lomba tingkat kabupaten.',
                },
            ]}
        />
    );
}

ExtracurricularShowPage.layout = {
    breadcrumbs: [
        { title: 'Kesiswaan', href: '/kesiswaan/ekskul' },
        { title: 'Ekskul & OSIS', href: '/kesiswaan/ekskul' },
        { title: 'Anggota', href: '#' },
    ],
};
