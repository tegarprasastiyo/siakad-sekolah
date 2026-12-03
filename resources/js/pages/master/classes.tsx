import MasterPage from '@/components/master/master-page';
import { useCan } from '@/hooks/use-can';
import type {
    AcademicYear,
    Major,
    Paginated,
    SchoolClass,
    Teacher,
} from '@/types';

type Props = {
    classes: Paginated<SchoolClass>;
    majors: Major[];
    academicYears: AcademicYear[];
    teachers: Teacher[];
    filters: { search: string; major_id: string };
};

export default function ClassesPage({
    classes,
    majors,
    academicYears,
    teachers,
}: Props) {
    const can = useCan();

    return (
        <MasterPage<SchoolClass>
            title="Kelas"
            description="Data rombongan belajar per tahun ajaran"
            resource="/classes"
            rows={classes}
            searchPlaceholder="Cari nama kelas…"
            createLabel="Tambah Kelas"
            editLabel="Ubah Kelas"
            deleteLabel={(row) => `Kelas ${row.name}`}
            can={{
                create: can('classes.create'),
                update: can('classes.update'),
                delete: can('classes.delete'),
            }}
            buildValues={(row) => ({
                name: row?.name ?? '',
                major_id: row?.major_id ? String(row.major_id) : '',
                academic_year_id: row?.academic_year_id
                    ? String(row.academic_year_id)
                    : '',
                homeroom_teacher_id: row?.homeroom_teacher_id
                    ? String(row.homeroom_teacher_id)
                    : '',
                capacity: row?.capacity ? String(row.capacity) : '40',
            })}
            columns={[
                { header: 'Nama Kelas', cell: (row) => row.name },
                {
                    header: 'Jurusan',
                    cell: (row) => row.major?.name ?? '—',
                },
                {
                    header: 'Tahun Ajaran',
                    cell: (row) =>
                        row.academic_year ? (
                            <span>
                                {row.academic_year.name}{' '}
                                <span className="text-muted-foreground">
                                    ({row.academic_year.semester})
                                </span>
                            </span>
                        ) : (
                            '—'
                        ),
                },
                {
                    header: 'Wali Kelas',
                    cell: (row) => row.homeroom_teacher?.name ?? '—',
                },
                {
                    header: 'Kapasitas',
                    cell: (row) => row.capacity,
                    className: 'w-24',
                },
            ]}
            fields={[
                {
                    name: 'name',
                    label: 'Nama Kelas',
                    required: true,
                    placeholder: 'Contoh: XI TKJ 1',
                },
                {
                    name: 'major_id',
                    label: 'Jurusan',
                    type: 'select',
                    required: true,
                    options: majors.map((major) => ({
                        value: major.id,
                        label: `${major.code} — ${major.name}`,
                    })),
                },
                {
                    name: 'academic_year_id',
                    label: 'Tahun Ajaran',
                    type: 'select',
                    required: true,
                    options: academicYears.map((year) => ({
                        value: year.id,
                        label: `${year.name} (${year.semester})`,
                    })),
                },
                {
                    name: 'homeroom_teacher_id',
                    label: 'Wali Kelas',
                    type: 'select',
                    options: teachers.map((teacher) => ({
                        value: teacher.id,
                        label: teacher.name,
                    })),
                },
                {
                    name: 'capacity',
                    label: 'Kapasitas',
                    type: 'number',
                    defaultValue: '40',
                    required: true,
                },
            ]}
        />
    );
}

ClassesPage.layout = {
    breadcrumbs: [{ title: 'Kelas', href: '/classes' }],
};
