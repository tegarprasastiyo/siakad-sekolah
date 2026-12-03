import { router } from '@inertiajs/react';
import MasterPage from '@/components/master/master-page';
import FilterSelect from '@/components/master/filter-select';
import { Input } from '@/components/ui/input';
import { useCan } from '@/hooks/use-can';
import type {
    ClassOption,
    Paginated,
    SubjectOption,
    TeachingJournal,
} from '@/types';

type Props = {
    journals: Paginated<TeachingJournal>;
    filters: { class_id: string; from: string; to: string };
    classes: ClassOption[];
    subjects: SubjectOption[];
    teachers: { id: number; label: string }[];
    isGuru: boolean;
};

export default function JournalsPage({
    journals,
    filters,
    classes,
    subjects,
    teachers,
}: Props) {
    const can = useCan();

    const applyFilter = (key: string, value: string) => {
        router.get(
            '/journals',
            {
                ...Object.fromEntries(
                    Object.entries(filters).filter(
                        ([, filterValue]) => filterValue !== '',
                    ),
                ),
                [key]: value || undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    return (
        <MasterPage<TeachingJournal>
            title="Jurnal Mengajar"
            description="Catatan kegiatan mengajar guru"
            resource="/journals"
            rows={journals}
            hideSearch
            filterBar={
                <>
                    <FilterSelect
                        value={filters.class_id}
                        onChange={(value) => applyFilter('class_id', value)}
                        options={classes.map((item) => ({
                            value: item.id,
                            label: item.label,
                        }))}
                        placeholder="Semua kelas"
                    />
                    <Input
                        type="date"
                        value={filters.from}
                        onChange={(event) =>
                            applyFilter('from', event.target.value)
                        }
                        className="h-9 w-auto"
                        title="Dari tanggal"
                    />
                    <Input
                        type="date"
                        value={filters.to}
                        onChange={(event) =>
                            applyFilter('to', event.target.value)
                        }
                        className="h-9 w-auto"
                        title="Sampai tanggal"
                    />
                </>
            }
            createLabel="Tulis Jurnal"
            editLabel="Ubah Jurnal"
            deleteLabel={(row) => `Jurnal ${row.date} — ${row.topic}`}
            can={{
                create: can('journals.create'),
                update: can('journals.update'),
                delete: can('journals.delete'),
            }}
            columns={[
                {
                    header: 'Tanggal',
                    cell: (row) => (
                        <span className="whitespace-nowrap">{row.date}</span>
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
                    header: 'Materi / Topik',
                    cell: (row) => (
                        <div className="max-w-md">
                            <div className="font-medium">{row.topic}</div>
                            {row.notes && (
                                <div className="line-clamp-1 text-xs text-muted-foreground">
                                    {row.notes}
                                </div>
                            )}
                        </div>
                    ),
                },
                {
                    header: 'Guru',
                    cell: (row) => row.teacher?.name ?? '—',
                },
            ]}
            fields={[
                {
                    name: 'date',
                    label: 'Tanggal',
                    type: 'date',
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
                    name: 'topic',
                    label: 'Materi / Topik',
                    required: true,
                    placeholder: 'Topik yang diajarkan',
                },
                {
                    name: 'notes',
                    label: 'Catatan',
                    type: 'textarea',
                    placeholder:
                        'Catatan kegiatan, kendala, atau tindak lanjut',
                },
            ]}
        />
    );
}

JournalsPage.layout = {
    breadcrumbs: [{ title: 'Jurnal Mengajar', href: '/journals' }],
};
