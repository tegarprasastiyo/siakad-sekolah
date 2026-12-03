import { Head, Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { ClipboardCheck, ClipboardList, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { LearnAssignment, Paginated } from '@/types';

type Props = {
    mode: 'student' | 'teacher';
    assignments: Paginated<LearnAssignment>;
};

function formatDate(value: string | null | undefined): string {
    if (!value) {
        return '—';
    }

    return new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

function Pagination({
    paginator,
    url,
}: {
    paginator: Paginated<unknown>;
    url: string;
}) {
    if (paginator.last_page <= 1) {
        return null;
    }

    const go = (page: number) =>
        router.get(
            url,
            { page },
            { preserveScroll: true, preserveState: true },
        );

    return (
        <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
                Menampilkan {paginator.from ?? 0}–{paginator.to ?? 0} dari{' '}
                {paginator.total}
            </span>
            <div className="flex gap-2">
                <Button
                    variant="outline"
                    size="sm"
                    disabled={paginator.current_page <= 1}
                    onClick={() => go(paginator.current_page - 1)}
                >
                    Sebelumnya
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    disabled={paginator.current_page >= paginator.last_page}
                    onClick={() => go(paginator.current_page + 1)}
                >
                    Berikutnya
                </Button>
            </div>
        </div>
    );
}

function SubmitDialog({
    assignment,
    onClose,
}: {
    assignment: LearnAssignment;
    onClose: () => void;
}) {
    const existing = assignment.my_submission;
    const graded =
        existing !== null &&
        existing.score !== null &&
        existing.score !== undefined;

    const form = useForm({
        assignment_id: assignment.id,
        content: existing?.content ?? '',
        file_path: existing?.file_path ?? '',
    });

    const submit = () => {
        const options = {
            preserveScroll: true,
            onSuccess: () => onClose(),
        };

        if (existing && !graded) {
            form.put(`/submissions/${existing.id}`, options);
        } else {
            form.post('/submissions', options);
        }
    };

    return (
        <Dialog open onOpenChange={(next) => (!next ? onClose() : null)}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Kumpulkan Tugas</DialogTitle>
                    <DialogDescription>{assignment.title}</DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="learn-submission-content">
                            Jawaban / Tautan
                        </Label>
                        <Textarea
                            id="learn-submission-content"
                            value={form.data.content}
                            onChange={(event) =>
                                form.setData('content', event.target.value)
                            }
                            rows={6}
                            placeholder="Tulis jawaban atau tempel tautan dokumen Anda…"
                        />
                        {form.errors.content && (
                            <p className="text-sm text-red-600">
                                {form.errors.content}
                            </p>
                        )}
                    </div>
                </div>

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={form.processing}
                    >
                        Batal
                    </Button>
                    <Button onClick={submit} disabled={form.processing}>
                        {form.processing ? 'Mengirim…' : 'Kumpulkan'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function StudentTasks({
    assignments,
}: {
    assignments: Paginated<LearnAssignment>;
}) {
    const [submitting, setSubmitting] = useState<LearnAssignment | null>(null);

    return (
        <>
            {assignments.data.length === 0 ? (
                <Card>
                    <CardContent className="py-10 text-center text-sm text-muted-foreground">
                        Belum ada tugas untuk kelas Anda.
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-4 lg:grid-cols-2">
                    {assignments.data.map((assignment) => {
                        const submission = assignment.my_submission;
                        const graded =
                            submission !== null &&
                            submission.score !== null &&
                            submission.score !== undefined;

                        return (
                            <Card key={assignment.id}>
                                <CardHeader>
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <CardTitle className="text-base">
                                                {assignment.title}
                                            </CardTitle>
                                            <CardDescription>
                                                {assignment.subject?.name ??
                                                    '—'}
                                                {assignment.teacher?.name
                                                    ? ` · ${assignment.teacher.name}`
                                                    : ''}
                                            </CardDescription>
                                        </div>
                                        {graded ? (
                                            <Badge>
                                                Nilai{' '}
                                                {String(submission?.score)}
                                            </Badge>
                                        ) : submission ? (
                                            <Badge variant="secondary">
                                                Terkumpul
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline">
                                                Belum dikumpulkan
                                            </Badge>
                                        )}
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-3 text-sm">
                                    {assignment.description && (
                                        <p className="text-muted-foreground">
                                            {assignment.description}
                                        </p>
                                    )}
                                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                                        <span>
                                            Tenggat:{' '}
                                            {formatDate(assignment.due_date)}
                                        </span>
                                        <span>
                                            Skor maks: {assignment.max_score}
                                        </span>
                                    </div>
                                    {graded && submission?.feedback && (
                                        <div className="rounded-md bg-muted/50 p-2.5 text-xs">
                                            <span className="font-medium">
                                                Umpan balik:
                                            </span>{' '}
                                            {submission.feedback}
                                        </div>
                                    )}
                                    {!graded && (
                                        <Button
                                            size="sm"
                                            onClick={() =>
                                                setSubmitting(assignment)
                                            }
                                        >
                                            <ClipboardCheck className="size-4" />
                                            {submission ? 'Ubah' : 'Kumpulkan'}
                                        </Button>
                                    )}
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}

            <Pagination paginator={assignments} url="/belajar/tugas" />

            {submitting && (
                <SubmitDialog
                    assignment={submitting}
                    onClose={() => setSubmitting(null)}
                />
            )}
        </>
    );
}

function TeacherTasks({
    assignments,
}: {
    assignments: Paginated<LearnAssignment>;
}) {
    return (
        <>
            <Card>
                <CardContent className="px-0">
                    {assignments.data.length === 0 ? (
                        <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                            Anda belum membuat tugas.
                        </p>
                    ) : (
                        <ul className="divide-y">
                            {assignments.data.map((assignment) => (
                                <li
                                    key={assignment.id}
                                    className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                                >
                                    <div className="min-w-0">
                                        <div className="truncate font-medium">
                                            {assignment.title}
                                        </div>
                                        <div className="truncate text-xs text-muted-foreground">
                                            {assignment.subject?.name ?? '—'}
                                            {assignment.school_class?.name
                                                ? ` · ${assignment.school_class.name}`
                                                : ''}
                                            {assignment.due_date
                                                ? ` · Tenggat ${formatDate(assignment.due_date)}`
                                                : ''}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <Badge variant="secondary">
                                            {assignment.submissions_count ?? 0}{' '}
                                            terkumpul
                                        </Badge>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-8"
                                            asChild
                                        >
                                            <Link
                                                href={`/assignments/${assignment.id}/submissions`}
                                                title="Lihat pengumpulan"
                                            >
                                                <ExternalLink className="size-4" />
                                            </Link>
                                        </Button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>

            <Pagination paginator={assignments} url="/belajar/tugas" />
        </>
    );
}

export default function TugasPage({ mode, assignments }: Props) {
    return (
        <>
            <Head title="Tugas" />
            <div className="flex flex-col gap-4 p-4">
                <div>
                    <h1 className="flex items-center gap-2 text-xl font-bold">
                        <ClipboardList className="size-5" />
                        {mode === 'student'
                            ? 'Tugas Saya'
                            : 'Tugas Saya (Guru)'}
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        {mode === 'student'
                            ? 'Kerjakan dan kumpulkan tugas dari guru Anda.'
                            : 'Tugas yang Anda buat beserta jumlah pengumpulan.'}
                    </p>
                </div>

                {mode === 'student' ? (
                    <StudentTasks assignments={assignments} />
                ) : (
                    <TeacherTasks assignments={assignments} />
                )}
            </div>
        </>
    );
}

TugasPage.layout = {
    breadcrumbs: [
        { title: 'Ruang Belajar', href: '/belajar' },
        { title: 'Tugas', href: '/belajar/tugas' },
    ],
};
