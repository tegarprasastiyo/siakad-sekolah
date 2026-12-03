import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { useCan } from '@/hooks/use-can';
import type { AcademicYear, Paginated, SelectOption } from '@/types';

type Props = {
    academicYears: Paginated<AcademicYear>;
};

const semesterOptions: SelectOption[] = [
    { value: 'ganjil', label: 'Ganjil' },
    { value: 'genap', label: 'Genap' },
];

const activeOptions: SelectOption[] = [
    { value: '1', label: 'Aktif (tahun ajaran berjalan)' },
    { value: '0', label: 'Nonaktif' },
];

export default function AcademicYearsPage({ academicYears }: Props) {
    const can = useCan();

    return (
        <MasterPage<AcademicYear>
            title="Tahun Ajaran"
            description="Periode tahun ajaran dan semester"
            resource="/academic-years"
            rows={academicYears}
            createLabel="Tambah Tahun Ajaran"
            editLabel="Ubah Tahun Ajaran"
            deleteLabel={(row) => `Tahun ajaran ${row.name}`}
            can={{
                create: can('academic_years.create'),
                update: can('academic_years.update'),
                delete: can('academic_years.delete'),
            }}
            buildValues={(row) => ({
                name: row?.name ?? '',
                semester: row?.semester ?? 'ganjil',
                is_active: row?.is_active ? '1' : '0',
                start_date: row?.start_date ?? '',
                end_date: row?.end_date ?? '',
            })}
            columns={[
                { header: 'Tahun', cell: (row) => row.name },
                {
                    header: 'Semester',
                    cell: (row) => (
                        <Badge variant="outline">{row.semester}</Badge>
                    ),
                },
                {
                    header: 'Status',
                    cell: (row) => (
                        <Badge
                            variant={row.is_active ? 'default' : 'secondary'}
                        >
                            {row.is_active ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                    ),
                },
                {
                    header: 'Periode',
                    cell: (row) =>
                        row.start_date && row.end_date
                            ? `${row.start_date} s.d. ${row.end_date}`
                            : '—',
                },
                {
                    header: 'Kelas',
                    cell: (row) => row.classes_count ?? 0,
                    className: 'w-20',
                },
            ]}
            fields={[
                {
                    name: 'name',
                    label: 'Tahun Ajaran',
                    required: true,
                    placeholder: 'Contoh: 2026/2027',
                },
                {
                    name: 'semester',
                    label: 'Semester',
                    type: 'select',
                    options: semesterOptions,
                    required: true,
                    defaultValue: 'ganjil',
                },
                {
                    name: 'is_active',
                    label: 'Status Aktif',
                    type: 'select',
                    options: activeOptions,
                    required: true,
                    defaultValue: '0',
                    help: 'Hanya satu tahun ajaran yang bisa aktif.',
                },
                { name: 'start_date', label: 'Tanggal Mulai', type: 'date' },
                { name: 'end_date', label: 'Tanggal Selesai', type: 'date' },
            ]}
        />
    );
}

AcademicYearsPage.layout = {
    breadcrumbs: [{ title: 'Tahun Ajaran', href: '/academic-years' }],
};
