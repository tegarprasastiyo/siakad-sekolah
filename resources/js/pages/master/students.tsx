import type { ReactNode } from 'react';
import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { useCan } from '@/hooks/use-can';
import type { Paginated, SelectOption, Student } from '@/types';

type Props = {
    students: Paginated<Student>;
    classes: { id: number; label: string }[];
    guardians: { id: number; label: string }[];
    filters: { search: string; class_id: string; status: string };
    isTeacher?: boolean;
    isCounselor?: boolean;
    isAdministrativeView?: boolean;
    isCareerService?: boolean;
};

type StudentColumn = {
    header: string;
    cell: (row: Student) => ReactNode;
};

const genderOptions: SelectOption[] = [
    { value: 'L', label: 'Laki-laki' },
    { value: 'P', label: 'Perempuan' },
];

const statusOptions: SelectOption[] = [
    { value: 'aktif', label: 'Aktif' },
    { value: 'lulus', label: 'Lulus' },
    { value: 'keluar', label: 'Keluar' },
];

export default function StudentsPage({
    students,
    classes,
    guardians,
    filters,
    isTeacher = false,
    isCounselor = false,
    isAdministrativeView = false,
    isCareerService = false,
}: Props) {
    const can = useCan();
    const isRestrictedView =
        isTeacher || isCounselor || isAdministrativeView || isCareerService;
    const columns: StudentColumn[] = [
        {
            header: isRestrictedView ? 'NIS' : 'NIS / NISN',
            cell: (row) => (
                <div className="text-sm">
                    <div>{row.nis}</div>
                    {!isRestrictedView && (
                        <div className="text-xs text-muted-foreground">
                            {row.nisn ?? '—'}
                        </div>
                    )}
                </div>
            ),
        },
        { header: 'Nama', cell: (row) => row.name },
        ...(!isCareerService
            ? [
                  {
                      header: 'L/P',
                      cell: (row: Student) => (
                          <Badge variant="outline">{row.gender}</Badge>
                      ),
                  },
              ]
            : []),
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
                    <span className="text-muted-foreground">
                        Belum ada kelas
                    </span>
                ),
        },
        {
            header: 'Status',
            cell: (row) => (
                <Badge
                    variant={row.status === 'aktif' ? 'default' : 'secondary'}
                >
                    {row.status}
                </Badge>
            ),
        },
        ...(!isRestrictedView
            ? [
                  {
                      header: 'Wali',
                      cell: (row: Student) =>
                          row.guardians && row.guardians.length > 0 ? (
                              <span className="line-clamp-2 text-muted-foreground">
                                  {row.guardians
                                      .map((guardian) => guardian.name)
                                      .join(', ')}
                              </span>
                          ) : (
                              <span className="text-muted-foreground">—</span>
                          ),
                  },
                  {
                      header: 'Tahun Masuk',
                      cell: (row: Student) => row.entrance_year ?? '—',
                  },
              ]
            : []),
    ];

    return (
        <MasterPage<Student>
            title="Siswa"
            description={
                isTeacher
                    ? 'Siswa pada kelas yang ditugaskan kepada Anda'
                    : isCounselor
                      ? 'Siswa dalam penugasan konseling Anda'
                      : isAdministrativeView
                        ? 'Data administrasi siswa dengan informasi pribadi terbatas'
                        : isCareerService
                          ? 'Data ringkas siswa untuk layanan karier'
                          : 'Data master siswa SMKS As Syifa Kisaran'
            }
            resource="/students"
            rows={students}
            searchValue={filters.search}
            searchPlaceholder={
                isRestrictedView
                    ? 'Cari nama atau NIS…'
                    : 'Cari nama, NIS, atau NISN…'
            }
            createLabel="Tambah Siswa"
            editLabel="Ubah Siswa"
            deleteLabel={(row) => `Siswa ${row.name} (NIS ${row.nis})`}
            buildValues={(row) =>
                row
                    ? {
                          ...row,
                          guardian_ids: (row.guardians ?? []).map(
                              (item) => item.id,
                          ),
                      }
                    : {}
            }
            can={{
                create: can('students.create'),
                update: can('students.update'),
                delete: can('students.delete'),
            }}
            columns={columns}
            fields={[
                {
                    name: 'name',
                    label: 'Nama Lengkap',
                    required: true,
                    placeholder: 'Nama siswa',
                },
                {
                    name: 'nis',
                    label: 'NIS',
                    required: true,
                    placeholder: 'Contoh: 2026001',
                },
                {
                    name: 'nisn',
                    label: 'NISN',
                    placeholder: 'Nomor Induk Siswa Nasional',
                },
                {
                    name: 'gender',
                    label: 'Jenis Kelamin',
                    type: 'select',
                    options: genderOptions,
                    required: true,
                    defaultValue: 'L',
                },
                {
                    name: 'class_id',
                    label: 'Kelas',
                    type: 'select',
                    options: classes.map((item) => ({
                        value: item.id,
                        label: item.label,
                    })),
                },
                {
                    name: 'status',
                    label: 'Status',
                    type: 'select',
                    options: statusOptions,
                    required: true,
                    defaultValue: 'aktif',
                },
                {
                    name: 'entrance_year',
                    label: 'Tahun Masuk',
                    type: 'number',
                    placeholder: 'Contoh: 2026',
                },
                {
                    name: 'birth_place',
                    label: 'Tempat Lahir',
                    placeholder: 'Contoh: Kisaran',
                },
                { name: 'birth_date', label: 'Tanggal Lahir', type: 'date' },
                { name: 'phone', label: 'No. HP', placeholder: '08xx' },
                {
                    name: 'address',
                    label: 'Alamat',
                    type: 'textarea',
                    placeholder: 'Alamat siswa',
                },
                {
                    name: 'guardian_ids',
                    label: 'Wali Murid',
                    type: 'multiselect',
                    options: guardians.map((item) => ({
                        value: item.id,
                        label: item.label,
                    })),
                    help: 'Pilih satu atau lebih wali (orang tua/wali) untuk siswa ini.',
                },
            ]}
        />
    );
}

StudentsPage.layout = {
    breadcrumbs: [{ title: 'Siswa', href: '/students' }],
};
