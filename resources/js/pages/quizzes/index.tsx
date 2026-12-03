import { Link } from '@inertiajs/react';
import { Settings2 } from 'lucide-react';
import MasterPage from '@/components/master/master-page';
import {
    formatDateTime,
    phaseLabel,
    phaseVariant,
} from '@/components/quizzes/types';
import type { QuizRow } from '@/components/quizzes/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Paginated, SelectOption } from '@/types';

type Props = {
    quizzes: Paginated<QuizRow>;
    search: string;
    classes: SelectOption[];
    subjects: SelectOption[];
    can_manage: boolean;
};

export default function QuizzesIndex({
    quizzes,
    search,
    classes,
    subjects,
    can_manage,
}: Props) {
    return (
        <MasterPage<QuizRow>
            title="Kuis Daring"
            description="Kuis pilihan ganda dan isian singkat dengan batas waktu. Pilihan ganda dinilai otomatis; isian yang tidak cocok dengan kunci dikoreksi guru."
            resource="/kuis"
            rows={quizzes}
            searchValue={search}
            searchPlaceholder="Cari judul kuis"
            createLabel="Buat kuis"
            editLabel="Ubah kuis"
            emptyText="Belum ada kuis."
            can={{
                create: can_manage,
                update: can_manage,
                delete: can_manage,
            }}
            deleteLabel={(row) => row.title}
            fields={[
                { name: 'title', label: 'Judul', required: true },
                {
                    name: 'class_id',
                    label: 'Kelas',
                    type: 'select',
                    options: classes,
                    required: true,
                },
                {
                    name: 'subject_id',
                    label: 'Mata pelajaran',
                    type: 'select',
                    options: subjects,
                    required: true,
                },
                {
                    name: 'opens_at',
                    label: 'Dibuka',
                    type: 'datetime-local',
                    required: true,
                },
                {
                    name: 'closes_at',
                    label: 'Ditutup',
                    type: 'datetime-local',
                    required: true,
                },
                {
                    name: 'duration_minutes',
                    label: 'Durasi (menit)',
                    type: 'number',
                    defaultValue: 30,
                    required: true,
                    help: 'Waktu tiap siswa sejak mulai mengerjakan, tidak melewati jam tutup.',
                },
                {
                    name: 'show_score',
                    label: 'Tampilkan skor ke siswa',
                    type: 'select',
                    options: [
                        { value: '1', label: 'Ya, setelah dikumpulkan' },
                        { value: '0', label: 'Tidak' },
                    ],
                    defaultValue: '1',
                },
                {
                    name: 'instructions',
                    label: 'Petunjuk',
                    type: 'textarea',
                },
            ]}
            extraRowActions={(row) => (
                <Button size="sm" variant="outline" asChild>
                    <Link href={`/kuis/${row.id}`}>
                        <Settings2 className="size-4" />
                        {can_manage ? 'Soal & hasil' : 'Hasil'}
                    </Link>
                </Button>
            )}
            columns={[
                {
                    header: 'Kuis',
                    cell: (row) => (
                        <div>
                            <Link
                                href={`/kuis/${row.id}`}
                                className="font-medium hover:underline"
                            >
                                {row.title}
                            </Link>
                            <div className="text-xs text-muted-foreground">
                                {row.class_name} · {row.subject_name}
                                {!can_manage && row.teacher_name
                                    ? ` · ${row.teacher_name}`
                                    : ''}
                            </div>
                        </div>
                    ),
                },
                {
                    header: 'Jadwal',
                    cell: (row) => (
                        <div className="text-sm">
                            <div>{formatDateTime(row.opens_at)}</div>
                            <div className="text-xs text-muted-foreground">
                                s.d. {formatDateTime(row.closes_at)} ·{' '}
                                {row.duration_minutes} menit
                            </div>
                        </div>
                    ),
                    className: 'w-56',
                },
                {
                    header: 'Status',
                    cell: (row) => (
                        <div>
                            <Badge variant={phaseVariant[row.phase]}>
                                {phaseLabel[row.phase]}
                            </Badge>
                            <div className="mt-1 text-xs text-muted-foreground">
                                {row.questions_count} soal ·{' '}
                                {row.submitted_count} dikumpulkan
                            </div>
                        </div>
                    ),
                    className: 'w-40',
                },
            ]}
        />
    );
}

QuizzesIndex.layout = {
    breadcrumbs: [{ title: 'Kuis Daring', href: '/kuis' }],
};
