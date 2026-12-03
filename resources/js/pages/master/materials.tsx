import { router } from '@inertiajs/react';
import MasterPage from '@/components/master/master-page';
import FilterSelect from '@/components/master/filter-select';
import { useCan } from '@/hooks/use-can';
import type { ClassOption, Material, Paginated, SubjectOption } from '@/types';

type Props = {
    materials: Paginated<Material>;
    filters: { search: string; subject_id: string };
    subjects: SubjectOption[];
    classes: ClassOption[];
    teachers: { id: number; label: string }[];
    isStudent: boolean;
    isTeacher?: boolean;
};

export default function MaterialsPage({
    materials,
    filters,
    subjects,
    classes,
    teachers,
    isTeacher = false,
}: Props) {
    const can = useCan();

    const applySubject = (value: string) => {
        router.get(
            '/materials',
            {
                search: filters.search || undefined,
                subject_id: value || undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    return (
        <MasterPage<Material>
            title="Materi Pembelajaran"
            description="Materi yang dipublikasikan oleh guru"
            resource="/materials"
            rows={materials}
            searchValue={filters.search}
            searchPlaceholder="Cari judul materi…"
            filterBar={
                <FilterSelect
                    value={filters.subject_id}
                    onChange={applySubject}
                    options={subjects.map((item) => ({
                        value: item.id,
                        label: item.label,
                    }))}
                    placeholder="Semua mata pelajaran"
                />
            }
            createLabel="Tambah Materi"
            editLabel="Ubah Materi"
            deleteLabel={(row) => `Materi ${row.title}`}
            can={{
                create: can('materials.create'),
                update: can('materials.update'),
                delete: can('materials.delete'),
            }}
            columns={[
                {
                    header: 'Judul',
                    cell: (row) => (
                        <div className="max-w-md">
                            <div className="font-medium">{row.title}</div>
                            {row.content && (
                                <div className="line-clamp-1 text-xs text-muted-foreground">
                                    {row.content}
                                </div>
                            )}
                        </div>
                    ),
                },
                {
                    header: 'Mata Pelajaran',
                    cell: (row) => row.subject?.name ?? '—',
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
                            <span className="text-muted-foreground">
                                Semua kelas
                            </span>
                        ),
                },
                {
                    header: 'Guru',
                    cell: (row) => row.teacher?.name ?? '—',
                },
                {
                    header: 'Tanggal',
                    cell: (row) => row.published_at ?? '—',
                },
            ]}
            fields={[
                {
                    name: 'title',
                    label: 'Judul Materi',
                    required: true,
                    placeholder: 'Judul materi',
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
                    name: 'class_id',
                    label: isTeacher
                        ? 'Kelas'
                        : 'Kelas (kosongkan untuk semua kelas)',
                    type: 'select',
                    options: classes.map((item) => ({
                        value: item.id,
                        label: item.label,
                    })),
                    required: isTeacher,
                },
                {
                    name: 'teacher_id',
                    label: 'Guru (kosongkan untuk mengisi sendiri)',
                    type: 'select',
                    options: teachers.map((item) => ({
                        value: item.id,
                        label: item.label,
                    })),
                },
                {
                    name: 'published_at',
                    label: 'Tanggal Publikasi',
                    type: 'date',
                },
                {
                    name: 'file_path',
                    label: 'Tautan Lampiran',
                    placeholder: 'https://… atau path file',
                },
                {
                    name: 'content',
                    label: 'Isi Materi',
                    type: 'textarea',
                    placeholder: 'Ringkasan / isi materi',
                },
            ]}
        />
    );
}

MaterialsPage.layout = {
    breadcrumbs: [{ title: 'Materi', href: '/materials' }],
};
