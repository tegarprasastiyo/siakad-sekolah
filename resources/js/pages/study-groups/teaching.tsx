import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { useCan } from '@/hooks/use-can';
import type {
    Paginated,
    StudyGroup,
    Subject,
    Teacher,
    TeachingAssignment,
} from '@/types';

type Props = {
    group: StudyGroup;
    assignments: Paginated<TeachingAssignment>;
    filters: { search: string };
    subjects: Subject[];
    teachers: Teacher[];
};

export default function TeachingPage({
    group,
    assignments,
    subjects,
    teachers,
}: Props) {
    const can = useCan();

    return (
        <>
            <div className="flex flex-col gap-4 p-4">
                <div className="rounded-md border bg-muted/40 px-4 py-3 text-sm">
                    <div className="flex flex-wrap gap-x-8 gap-y-1">
                        <span>
                            <strong className="font-medium">Rombel:</strong>{' '}
                            {group.name}
                        </span>
                        <span>
                            <strong className="font-medium">Tingkat:</strong>{' '}
                            {group.tingkat ?? '—'}
                        </span>
                        <span>
                            <strong className="font-medium">
                                Program Keahlian:
                            </strong>{' '}
                            {group.program_keahlian ?? '—'}
                        </span>
                        <span>
                            <strong className="font-medium">
                                Jenis Rombel (Dapodik):
                            </strong>{' '}
                            {group.dapodik_jenis_rombel ?? '—'}
                        </span>
                        <span>
                            <strong className="font-medium">
                                Tahun Ajaran:
                            </strong>{' '}
                            {group.academic_year
                                ? `${group.academic_year.name} (${group.academic_year.semester})`
                                : '—'}
                        </span>
                    </div>
                </div>

                <MasterPage<TeachingAssignment>
                    title={`Pembelajaran — ${group.name}`}
                    description="Mata pelajaran yang diampu beserta guru pengampu (PTK) sesuai rekap Dapodik"
                    resource="/pembelajaran"
                    rows={assignments}
                    searchPlaceholder="Cari mapel, kode, atau nomor SK…"
                    createLabel="Tambah Pembelajaran"
                    editLabel="Ubah Pembelajaran"
                    deleteLabel={(row) =>
                        `Pembelajaran ${row.subject?.name ?? row.subject_code ?? `#${row.id}`}`
                    }
                    can={{
                        create: can('study_groups.create'),
                        update: can('study_groups.update'),
                        delete: can('study_groups.delete'),
                    }}
                    buildValues={(row) => ({
                        study_group_id: String(group.id),
                        subject_id: row?.subject_id
                            ? String(row.subject_id)
                            : '',
                        subject_code: row?.subject_code ?? '',
                        teacher_id: row?.teacher_id
                            ? String(row.teacher_id)
                            : '',
                        nuptk: row?.nuptk ?? '',
                        ptk_induk: row?.ptk_induk ?? '',
                        kepegawaian: row?.kepegawaian ?? '',
                        jjm: row?.jjm ? String(row.jjm) : '',
                        student_count: row?.student_count
                            ? String(row.student_count)
                            : '',
                        sk_date: row?.sk_date ?? '',
                        sk_number: row?.sk_number ?? '',
                        curriculum_status: row?.curriculum_status ?? '',
                    })}
                    columns={[
                        {
                            header: 'Mata Pelajaran',
                            cell: (row) => (
                                <span>
                                    {row.subject?.name ??
                                        row.subject_code ??
                                        '—'}
                                    {row.subject_code && row.subject && (
                                        <span className="ml-1 text-muted-foreground">
                                            ({row.subject_code})
                                        </span>
                                    )}
                                </span>
                            ),
                        },
                        {
                            header: 'Guru Pengampu (PTK)',
                            cell: (row) => row.teacher?.name ?? '—',
                        },
                        {
                            header: 'NUPTK',
                            cell: (row) => row.nuptk ?? '—',
                            className: 'w-40',
                        },
                        {
                            header: 'PTK Induk',
                            cell: (row) => row.ptk_induk ?? '—',
                            className: 'w-28',
                        },
                        {
                            header: 'Kepegawaian',
                            cell: (row) => row.kepegawaian ?? '—',
                            className: 'w-40',
                        },
                        {
                            header: 'JJM',
                            cell: (row) => row.jjm ?? '—',
                            className: 'w-16',
                        },
                        {
                            header: 'Jml Siswa',
                            cell: (row) => row.student_count ?? '—',
                            className: 'w-20',
                        },
                        {
                            header: 'Status di Kurikulum',
                            cell: (row) =>
                                row.curriculum_status &&
                                row.curriculum_status !== '-' ? (
                                    <Badge variant="secondary">
                                        {row.curriculum_status}
                                    </Badge>
                                ) : (
                                    '—'
                                ),
                        },
                    ]}
                    fields={[
                        {
                            name: 'study_group_id',
                            label: 'Rombel',
                            type: 'hidden',
                            defaultValue: String(group.id),
                        },
                        {
                            name: 'subject_id',
                            label: 'Mata Pelajaran',
                            type: 'select',
                            options: subjects.map((subject) => ({
                                value: subject.id,
                                label: `${subject.code} — ${subject.name}`,
                            })),
                        },
                        {
                            name: 'subject_code',
                            label: 'Kode Matpel (Dapodik)',
                            placeholder: 'Contoh: 800000125',
                        },
                        {
                            name: 'teacher_id',
                            label: 'Guru Pengampu (PTK)',
                            type: 'select',
                            options: teachers.map((teacher) => ({
                                value: teacher.id,
                                label: teacher.name,
                            })),
                        },
                        {
                            name: 'nuptk',
                            label: 'NUPTK',
                            placeholder: 'Contoh: 0250768669130073',
                        },
                        {
                            name: 'ptk_induk',
                            label: 'PTK Induk',
                            type: 'select',
                            options: [
                                { value: 'Induk', label: 'Induk' },
                                { value: 'Non Induk', label: 'Non Induk' },
                            ],
                        },
                        {
                            name: 'kepegawaian',
                            label: 'Kepegawaian',
                            type: 'select',
                            options: [
                                { value: 'GTY/PTY', label: 'GTY/PTY' },
                                {
                                    value: 'Guru Honor Sekolah',
                                    label: 'Guru Honor Sekolah',
                                },
                                {
                                    value: 'PPPK Paruh Waktu',
                                    label: 'PPPK Paruh Waktu',
                                },
                                { value: 'PNS', label: 'PNS' },
                                { value: 'PPPK', label: 'PPPK' },
                            ],
                        },
                        {
                            name: 'jjm',
                            label: 'JJM',
                            type: 'number',
                            help: 'Jumlah jam mengajar per minggu.',
                        },
                        {
                            name: 'student_count',
                            label: 'Jumlah Siswa (Dapodik)',
                            type: 'number',
                        },
                        {
                            name: 'sk_date',
                            label: 'Tgl SK Mengajar',
                            type: 'date',
                        },
                        {
                            name: 'sk_number',
                            label: 'Nomor SK Mengajar',
                            placeholder:
                                'Contoh: 019/400.3.5.01/SUPEM.TM/AS SYIFA/VII/2026',
                        },
                        {
                            name: 'curriculum_status',
                            label: 'Status di Kurikulum',
                            type: 'select',
                            options: [
                                {
                                    value: 'Matpel Bidang Studi Wajib A',
                                    label: 'Matpel Bidang Studi Wajib A',
                                },
                                {
                                    value: 'Kejuruan',
                                    label: 'Kejuruan',
                                },
                                {
                                    value: 'Matpel Bidang Studi Wajib (tambahan jam)',
                                    label: 'Wajib (tambahan jam)',
                                },
                                { value: '-', label: '— (tidak terkait)' },
                            ],
                        },
                    ]}
                />
            </div>
        </>
    );
}

TeachingPage.layout = (props: Props) => ({
    breadcrumbs: [
        { title: 'Rombongan Pembelajaran', href: '/study-groups/reguler' },
        {
            title: props.group.name,
            href: `/study-groups/${props.group.id}/pembelajaran`,
        },
    ],
});
