import { Head, router, useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Pencil, Plus, Send, Trash2 } from 'lucide-react';
import FilterSelect from '@/components/master/filter-select';
import {
    formatDateTime,
    phaseLabel,
    phaseVariant,
} from '@/components/quizzes/types';
import type { QuizRow } from '@/components/quizzes/types';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { SelectOption } from '@/types';

type Question = {
    id: number;
    position: number;
    type: 'pg' | 'isian';
    prompt: string;
    options: string[] | null;
    points: number;
    correct_option: number | null;
    accepted_answers: string[];
};

type Result = {
    student_id: number;
    name: string;
    nis: string;
    status: 'belum' | 'mengerjakan' | 'perlu_koreksi' | 'selesai';
    score: number | null;
    earned_points: number | null;
    max_points: number | null;
    submitted_at: string | null;
};

type PendingReview = {
    id: number;
    student: string | null;
    question: string | null;
    max_points: number | null;
    answer: string | null;
};

type Props = {
    quiz: QuizRow;
    questions: Question[];
    results: Result[];
    pending_reviews: PendingReview[];
    locked: boolean;
    can_manage: boolean;
    grade_types: SelectOption[];
};

const resultLabel: Record<Result['status'], string> = {
    belum: 'Belum mengerjakan',
    mengerjakan: 'Sedang mengerjakan',
    perlu_koreksi: 'Perlu koreksi',
    selesai: 'Selesai',
};

const letters = ['A', 'B', 'C', 'D', 'E'];

const fieldError = (message: string | undefined) =>
    message ? (
        <p className="text-sm text-red-600 dark:text-red-400">{message}</p>
    ) : null;

function QuestionDialog({
    quizId,
    question,
    onClose,
}: {
    quizId: number;
    question: Question | null;
    onClose: () => void;
}) {
    const form = useForm({
        type: question?.type ?? 'pg',
        prompt: question?.prompt ?? '',
        points: String(question?.points ?? 1),
        options: [...(question?.options ?? []), '', '', '', '', ''].slice(0, 5),
        correct_option:
            question?.correct_option !== null &&
            question?.correct_option !== undefined
                ? String(question.correct_option)
                : '',
        accepted_answers: (question?.accepted_answers ?? []).join('\n'),
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.transform((data) => ({
            ...data,
            accepted_answers: data.accepted_answers
                .split('\n')
                .map((item) => item.trim())
                .filter(Boolean),
        }));
        const options = { preserveScroll: true, onSuccess: onClose };
        if (question) {
            form.put(`/kuis/soal/${question.id}`, options);
        } else {
            form.post(`/kuis/${quizId}/soal`, options);
        }
    };

    return (
        <Dialog open onOpenChange={(next) => (!next ? onClose() : null)}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>
                        {question ? 'Ubah soal' : 'Tambah soal'}
                    </DialogTitle>
                    <DialogDescription>
                        Pilihan ganda dinilai otomatis. Isian dinilai otomatis
                        bila cocok dengan salah satu jawaban yang diterima;
                        selebihnya Anda koreksi.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
                        <div className="grid gap-2">
                            <Label htmlFor="q-type">Jenis soal</Label>
                            <FilterSelect
                                value={form.data.type}
                                onChange={(value) =>
                                    form.setData(
                                        'type',
                                        (value || 'pg') as 'pg' | 'isian',
                                    )
                                }
                                options={[
                                    { value: 'pg', label: 'Pilihan ganda' },
                                    { value: 'isian', label: 'Isian singkat' },
                                ]}
                                placeholder="Pilih jenis"
                                className="h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm shadow-xs"
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="q-points">Poin</Label>
                            <Input
                                id="q-points"
                                type="number"
                                min={1}
                                max={100}
                                value={form.data.points}
                                onChange={(event) =>
                                    form.setData('points', event.target.value)
                                }
                                required
                            />
                            {fieldError(form.errors.points)}
                        </div>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="q-prompt">Pertanyaan</Label>
                        <Textarea
                            id="q-prompt"
                            rows={3}
                            maxLength={2000}
                            value={form.data.prompt}
                            onChange={(event) =>
                                form.setData('prompt', event.target.value)
                            }
                            required
                        />
                        {fieldError(form.errors.prompt)}
                    </div>

                    {form.data.type === 'pg' ? (
                        <fieldset className="grid gap-2">
                            <legend className="mb-1 text-sm font-medium">
                                Pilihan jawaban
                            </legend>
                            <p className="text-xs text-muted-foreground">
                                Isi minimal dua, lalu tandai yang benar. Pilihan
                                kosong diabaikan.
                            </p>
                            {form.data.options.map((option, index) => (
                                <div
                                    key={letters[index]}
                                    className="flex items-center gap-2"
                                >
                                    <input
                                        type="radio"
                                        name="correct_option"
                                        aria-label={`Pilihan ${letters[index]} benar`}
                                        checked={
                                            form.data.correct_option ===
                                            String(index)
                                        }
                                        onChange={() =>
                                            form.setData(
                                                'correct_option',
                                                String(index),
                                            )
                                        }
                                        className="size-4 accent-primary"
                                    />
                                    <span className="w-4 text-sm font-medium">
                                        {letters[index]}
                                    </span>
                                    <Input
                                        value={option}
                                        maxLength={500}
                                        onChange={(event) =>
                                            form.setData(
                                                'options',
                                                form.data.options.map(
                                                    (item, i) =>
                                                        i === index
                                                            ? event.target.value
                                                            : item,
                                                ),
                                            )
                                        }
                                    />
                                </div>
                            ))}
                            {fieldError(form.errors.options)}
                            {fieldError(form.errors.correct_option)}
                        </fieldset>
                    ) : (
                        <div className="grid gap-2">
                            <Label htmlFor="q-accepted">
                                Jawaban yang diterima
                            </Label>
                            <Textarea
                                id="q-accepted"
                                rows={3}
                                value={form.data.accepted_answers}
                                onChange={(event) =>
                                    form.setData(
                                        'accepted_answers',
                                        event.target.value,
                                    )
                                }
                                placeholder={
                                    'Satu jawaban per baris\nContoh: fotosintesis'
                                }
                            />
                            <p className="text-xs text-muted-foreground">
                                Huruf besar/kecil dan spasi berlebih diabaikan.
                                Kosongkan bila semua jawaban ingin dikoreksi
                                manual.
                            </p>
                        </div>
                    )}

                    <DialogFooter className="pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={form.processing}
                        >
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'Menyimpan…' : 'Simpan'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function ReviewRow({ item }: { item: PendingReview }) {
    const form = useForm({ points: '' });

    return (
        <li className="grid gap-2 px-6 py-3 text-sm sm:grid-cols-[1fr_auto] sm:items-end">
            <div className="min-w-0">
                <div className="font-medium">{item.student}</div>
                <div className="text-xs text-muted-foreground">
                    {item.question}
                </div>
                <div className="mt-1 rounded bg-muted px-2 py-1">
                    {item.answer}
                </div>
            </div>
            <form
                className="flex items-end gap-2"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.put(`/kuis/jawaban/${item.id}`, {
                        preserveScroll: true,
                    });
                }}
            >
                <div className="grid gap-1">
                    <Label htmlFor={`review-${item.id}`} className="text-xs">
                        Poin (0–{item.max_points})
                    </Label>
                    <Input
                        id={`review-${item.id}`}
                        type="number"
                        min={0}
                        max={item.max_points ?? undefined}
                        className="w-24"
                        value={form.data.points}
                        onChange={(event) =>
                            form.setData('points', event.target.value)
                        }
                        required
                    />
                </div>
                <Button type="submit" size="sm" disabled={form.processing}>
                    {form.processing ? 'Menyimpan…' : 'Simpan'}
                </Button>
            </form>
            {form.errors.points && (
                <div className="sm:col-span-2">
                    {fieldError(form.errors.points)}
                </div>
            )}
        </li>
    );
}

export default function QuizShow({
    quiz,
    questions,
    results,
    pending_reviews,
    locked,
    can_manage,
    grade_types,
}: Props) {
    const { errors } = usePage<{ errors: Record<string, string> }>().props;
    const [editing, setEditing] = useState<Question | 'new' | null>(null);
    const [deleting, setDeleting] = useState<Question | null>(null);
    const [gradeType, setGradeType] = useState(quiz.grade_type ?? 'harian');
    const [busy, setBusy] = useState(false);
    const editable = can_manage && !locked;
    const maxPoints = questions.reduce((sum, item) => sum + item.points, 0);
    const submitted = results.filter((row) => row.score !== null);
    const average = submitted.length
        ? submitted.reduce((sum, row) => sum + (row.score ?? 0), 0) /
          submitted.length
        : null;

    const post = (url: string, data: Record<string, string> = {}) =>
        router.post(url, data, {
            preserveScroll: true,
            onStart: () => setBusy(true),
            onFinish: () => setBusy(false),
        });

    return (
        <>
            <Head title={quiz.title} />
            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="flex flex-col gap-4 space-y-0 md:flex-row md:items-start md:justify-between">
                        <div>
                            <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                Kuis Daring · {quiz.class_name} ·{' '}
                                {quiz.subject_name}
                            </div>
                            <CardTitle className="mt-1 text-xl">
                                {quiz.title}
                            </CardTitle>
                            <CardDescription>
                                {formatDateTime(quiz.opens_at)} s.d.{' '}
                                {formatDateTime(quiz.closes_at)} ·{' '}
                                {quiz.duration_minutes} menit · {maxPoints} poin
                            </CardDescription>
                            <div className="mt-2 flex flex-wrap gap-1">
                                <Badge variant={phaseVariant[quiz.phase]}>
                                    {phaseLabel[quiz.phase]}
                                </Badge>
                                {locked && (
                                    <Badge variant="outline">
                                        Soal terkunci
                                    </Badge>
                                )}
                            </div>
                        </div>
                        {can_manage && (
                            <div className="flex flex-wrap gap-2">
                                {!locked && (
                                    <Button
                                        variant={
                                            quiz.published
                                                ? 'outline'
                                                : 'default'
                                        }
                                        disabled={busy}
                                        onClick={() =>
                                            post(`/kuis/${quiz.id}/terbit`)
                                        }
                                    >
                                        {quiz.published
                                            ? 'Kembalikan ke draf'
                                            : 'Terbitkan'}
                                    </Button>
                                )}
                            </div>
                        )}
                    </CardHeader>
                    {(errors.quiz || quiz.instructions) && (
                        <CardContent className="space-y-2 text-sm">
                            {quiz.instructions && (
                                <p className="whitespace-pre-line text-muted-foreground">
                                    {quiz.instructions}
                                </p>
                            )}
                            {fieldError(errors.quiz)}
                        </CardContent>
                    )}
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
                        <div>
                            <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                Soal
                            </div>
                            <CardTitle className="mt-1 text-xl">
                                {questions.length} soal
                            </CardTitle>
                            {locked && can_manage && (
                                <CardDescription>
                                    Soal tidak bisa diubah karena sudah ada
                                    siswa yang mengerjakan.
                                </CardDescription>
                            )}
                        </div>
                        {editable && (
                            <Button size="sm" onClick={() => setEditing('new')}>
                                <Plus className="size-4" />
                                Tambah soal
                            </Button>
                        )}
                    </CardHeader>
                    <CardContent className="p-0">
                        {questions.length === 0 ? (
                            <p className="px-6 pb-6 text-sm text-muted-foreground">
                                Belum ada soal.
                            </p>
                        ) : (
                            <ol className="divide-y border-t">
                                {questions.map((question, index) => (
                                    <li
                                        key={question.id}
                                        className="flex gap-3 px-6 py-3 text-sm"
                                    >
                                        <span className="w-6 shrink-0 font-semibold tabular-nums">
                                            {index + 1}.
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="whitespace-pre-line">
                                                {question.prompt}
                                            </p>
                                            {question.type === 'pg' ? (
                                                <ul className="mt-1 grid gap-0.5">
                                                    {question.options?.map(
                                                        (option, i) => (
                                                            <li
                                                                key={i}
                                                                className={
                                                                    i ===
                                                                    question.correct_option
                                                                        ? 'font-medium text-emerald-700 dark:text-emerald-400'
                                                                        : 'text-muted-foreground'
                                                                }
                                                            >
                                                                {letters[i]}.{' '}
                                                                {option}
                                                                {i ===
                                                                    question.correct_option &&
                                                                    ' (kunci)'}
                                                            </li>
                                                        ),
                                                    )}
                                                </ul>
                                            ) : (
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    Isian · diterima:{' '}
                                                    {question.accepted_answers
                                                        .length
                                                        ? question.accepted_answers.join(
                                                              ', ',
                                                          )
                                                        : 'koreksi manual'}
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex shrink-0 items-start gap-1">
                                            <Badge variant="outline">
                                                {question.points} poin
                                            </Badge>
                                            {editable && (
                                                <>
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        className="size-7"
                                                        aria-label="Ubah soal"
                                                        onClick={() =>
                                                            setEditing(question)
                                                        }
                                                    >
                                                        <Pencil className="size-4" />
                                                    </Button>
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        className="size-7"
                                                        aria-label="Hapus soal"
                                                        onClick={() =>
                                                            setDeleting(
                                                                question,
                                                            )
                                                        }
                                                    >
                                                        <Trash2 className="size-4" />
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        )}
                    </CardContent>
                </Card>

                {can_manage && pending_reviews.length > 0 && (
                    <Card>
                        <CardHeader>
                            <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                Koreksi isian
                            </div>
                            <CardTitle className="mt-1 text-xl">
                                {pending_reviews.length} jawaban menunggu
                            </CardTitle>
                            <CardDescription>
                                Jawaban ini tidak cocok dengan kunci. Beri poin
                                sesuai penilaian Anda.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                            <ul className="divide-y border-t">
                                {pending_reviews.map((item) => (
                                    <ReviewRow key={item.id} item={item} />
                                ))}
                            </ul>
                        </CardContent>
                    </Card>
                )}

                <Card>
                    <CardHeader className="flex flex-col gap-3 space-y-0 md:flex-row md:items-start md:justify-between">
                        <div>
                            <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                Hasil
                            </div>
                            <CardTitle className="mt-1 text-xl">
                                {submitted.length} dari {results.length} siswa
                                dinilai
                            </CardTitle>
                            <CardDescription>
                                Rata-rata{' '}
                                {average === null
                                    ? '—'
                                    : average.toLocaleString('id-ID', {
                                          maximumFractionDigits: 1,
                                      })}
                                {quiz.grades_pushed_at &&
                                    ` · Nilai terakhir dikirim ${formatDateTime(quiz.grades_pushed_at)}`}
                            </CardDescription>
                        </div>
                        {can_manage && (
                            <div className="flex flex-wrap items-center gap-2">
                                <FilterSelect
                                    value={gradeType}
                                    onChange={(value) =>
                                        setGradeType(value || 'harian')
                                    }
                                    options={grade_types}
                                    placeholder="Jenis nilai"
                                />
                                <Button
                                    variant="outline"
                                    disabled={busy || submitted.length === 0}
                                    onClick={() =>
                                        post(`/kuis/${quiz.id}/kirim-nilai`, {
                                            type: gradeType,
                                        })
                                    }
                                >
                                    <Send className="size-4" />
                                    {busy ? 'Mengirim…' : 'Kirim ke nilai'}
                                </Button>
                            </div>
                        )}
                    </CardHeader>
                    <CardContent className="overflow-x-auto p-0">
                        <table className="w-full min-w-[520px] text-sm">
                            <thead className="border-y bg-muted/40 text-left text-xs text-muted-foreground">
                                <tr>
                                    <th className="px-6 py-2 font-medium">
                                        Siswa
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Status
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Poin
                                    </th>
                                    <th className="px-6 py-2 text-right font-medium">
                                        Nilai
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {results.map((row) => (
                                    <tr key={row.student_id}>
                                        <td className="px-6 py-2">
                                            <div className="font-medium">
                                                {row.name}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {row.nis}
                                            </div>
                                        </td>
                                        <td className="px-3 py-2">
                                            <Badge
                                                variant={
                                                    row.status === 'selesai'
                                                        ? 'default'
                                                        : row.status ===
                                                            'perlu_koreksi'
                                                          ? 'secondary'
                                                          : 'outline'
                                                }
                                            >
                                                {resultLabel[row.status]}
                                            </Badge>
                                        </td>
                                        <td className="px-3 py-2 tabular-nums">
                                            {row.earned_points !== null
                                                ? `${row.earned_points} / ${row.max_points}`
                                                : '—'}
                                        </td>
                                        <td className="px-6 py-2 text-right font-semibold tabular-nums">
                                            {row.score ?? '—'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>
            </div>

            {editing && (
                <QuestionDialog
                    quizId={quiz.id}
                    question={editing === 'new' ? null : editing}
                    onClose={() => setEditing(null)}
                />
            )}

            <Dialog
                open={deleting !== null}
                onOpenChange={(next) => (!next ? setDeleting(null) : null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Hapus soal</DialogTitle>
                        <DialogDescription>
                            Soal ini dihapus dari kuis. Tindakan ini tidak bisa
                            dibatalkan.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setDeleting(null)}
                        >
                            Batal
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() =>
                                deleting &&
                                router.delete(`/kuis/soal/${deleting.id}`, {
                                    preserveScroll: true,
                                    onSuccess: () => setDeleting(null),
                                })
                            }
                        >
                            Hapus
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

QuizShow.layout = {
    breadcrumbs: [{ title: 'Kuis Daring', href: '/kuis' }],
};
