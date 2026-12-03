import { router } from '@inertiajs/react';
import MasterPage from '@/components/master/master-page';
import FilterSelect from '@/components/master/filter-select';
import { Badge } from '@/components/ui/badge';
import { useCan } from '@/hooks/use-can';
import type { ClassOption, Paginated, Schedule, SubjectOption } from '@/types';

type Props = {
    schedules: Paginated<Schedule>;
    filters: { class_id: string; day: string; teacher_id: string };
    classes: ClassOption[];
    subjects: SubjectOption[];
    teachers: { id: number; label: string }[];
    academicYears: { id: number; label: string }[];
    dayOptions: { value: string; label: string }[];
    isTeacher: boolean;
};

export default function SchedulesPage({
    schedules,
    filters,
    classes,
    subjects,
    teachers,
    academicYears,
    dayOptions,
}: Props) {
    const can = useCan();

    const applyFilter = (key: string, value: string) => {
        router.get(
            '/schedules',
            {
                ...Object.fromEntries(
                    Object.entries(filters).filter(([, v]) => v !== ''),
                ),
                [key]: value || undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const filterBar = (
        <>
            <FilterSelect
                value={filters.day}
                onChange={(value) => applyFilter('day', value)}
                options={dayOptions}
                placeholder="Semua hari"
            />
            <FilterSelect
                value={filters.class_id}
                onChange={(value) => applyFilter('class_id', value)}
                options={classes.map((item) => ({
                    value: item.id,
                    label: item.label,
                }))}
                placeholder="Semua kelas"
            />
            <FilterSelect
                value={filters.teacher_id}
                onChange={(value) => applyFilter('teacher_id', value)}
                options={teachers.map((item) => ({
                    value: item.id,
                    label: item.label,
                }))}
                placeholder="Semua guru"
            />
        </>
    );

    return (
        <MasterPage<Schedule>
            title="Jadwal Pelajaran"
            description="Jadwal pelajaran per kelas dan hari"
            resource="/schedules"
            rows={schedules}
            filterBar={filterBar}
            hideSearch
            createLabel="Tambah Jadwal"
            editLabel="Ubah Jadwal"
            deleteLabel={(row) =>
                `Jadwal ${row.school_class?.name ?? ''} ${row.day} ${row.start_time}`
            }
            can={{
                create: can('schedules.create'),
                update: can('schedules.update'),
                delete: can('schedules.delete'),
            }}
            columns={[
                {
                    header: 'Hari',
                    cell: (row) => (
                        <Badge variant="outline" className="capitalize">
                            {row.day}
                        </Badge>
                    ),
                },
                {
                    header: 'Jam',
                    cell: (row) => (
                        <span className="whitespace-nowrap">
                            {row.start_time} – {row.end_time}
                        </span>
                    ),
                },
                {
                    header: 'Kelas',
                    cell: (row) =>
                        row.school_class ? (
                            <span>
                                {row.school_class.name}{' '}
                                <span className="text-muted-foreground">
                                    ({row.school_class.major?.code})
                                </span>
                            </span>
                        ) : (
                            '—'
                        ),
                },
                {
                    header: 'Mata Pelajaran',
                    cell: (row) => row.subject?.name ?? '—',
                },
                {
                    header: 'Guru',
                    cell: (row) => row.teacher?.name ?? '—',
                },
                {
                    header: 'Ruang',
                    cell: (row) => row.room ?? '—',
                },
            ]}
            fields={[
                {
                    name: 'academic_year_id',
                    label: 'Tahun Ajaran',
                    type: 'select',
                    options: academicYears.map((item) => ({
                        value: item.id,
                        label: item.label,
                    })),
                    required: true,
                },
                {
                    name: 'class_id',
                    label: 'Kelas',
                    type: 'select',
                    options: classes.map((item) => ({
                        value: item.id,
                        label: item.label,
                    })),
                    required: true,
                },
                {
                    name: 'subject_id',
                    label: 'Mata Pelajaran',
                    type: 'select',
                    options: subjects.map((item) => ({
                        value: item.id,
                        label: item.label,
                    })),
                    required: true,
                },
                {
                    name: 'teacher_id',
                    label: 'Guru',
                    type: 'select',
                    options: teachers.map((item) => ({
                        value: item.id,
                        label: item.label,
                    })),
                },
                {
                    name: 'day',
                    label: 'Hari',
                    type: 'select',
                    options: dayOptions,
                    required: true,
                    defaultValue: 'senin',
                },
                {
                    name: 'start_time',
                    label: 'Jam Mulai',
                    type: 'time',
                    required: true,
                    defaultValue: '07:30',
                },
                {
                    name: 'end_time',
                    label: 'Jam Selesai',
                    type: 'time',
                    required: true,
                    defaultValue: '08:15',
                },
                {
                    name: 'room',
                    label: 'Ruang',
                    placeholder: 'Contoh: R-01',
                },
            ]}
        />
    );
}

SchedulesPage.layout = {
    breadcrumbs: [{ title: 'Jadwal', href: '/schedules' }],
};
