import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CircleCheck, Clock } from 'lucide-react';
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
import { cn } from '@/lib/utils';

type Question = {
    id: number;
    type: 'pg' | 'isian';
    prompt: string;
    options: string[] | null;
    points: number;
};

type Props = {
    quiz: {
        id: number;
        title: string;
        subject: string | null;
        instructions: string | null;
    };
    attempt: {
        deadline_at: string;
        server_now: string;
        submitted: boolean;
        score: number | null;
        needs_review: boolean;
        show_score: boolean;
    };
    questions: Question[];
    answers: Record<string, string | null>;
};

const letters = ['A', 'B', 'C', 'D', 'E'];

/** Jeda simpan otomatis setelah jawaban terakhir berubah. */
const AUTOSAVE_MS = 1500;

function clock(seconds: number) {
    const safe = Math.max(0, seconds);
    const m = Math.floor(safe / 60);
    const s = safe % 60;

    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function Result({ quiz, attempt }: Pick<Props, 'quiz' | 'attempt'>) {
    return (
        <Card className="mx-auto w-full max-w-xl">
            <CardHeader>
                <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                    {quiz.subject}
                </div>
                <CardTitle className="mt-1 text-xl">{quiz.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                    <CircleCheck className="size-5" />
                    <span className="font-medium">
                        Jawaban sudah dikumpulkan.
                    </span>
                </div>
                {attempt.score !== null ? (
                    <div>
                        <div className="text-4xl font-semibold tabular-nums">
                            {attempt.score}
                        </div>
                        <div className="text-sm text-muted-foreground">
                            Nilai dari 100
                        </div>
                    </div>
                ) : (
                    <p className="text-sm text-muted-foreground">
                        {attempt.needs_review
                            ? 'Sebagian jawaban isian sedang dikoreksi guru. Nilai muncul setelah koreksi selesai.'
                            : 'Guru tidak menampilkan skor untuk kuis ini.'}
                    </p>
                )}
                <Button variant="outline" asChild>
                    <Link href="/belajar/kuis">Kembali ke daftar kuis</Link>
                </Button>
            </CardContent>
        </Card>
    );
}

export default function KerjakanKuis({
    quiz,
    attempt,
    questions,
    answers: savedAnswers,
}: Props) {
    const [answers, setAnswers] = useState<Record<string, string>>(() =>
        Object.fromEntries(
            Object.entries(savedAnswers ?? {}).map(([key, value]) => [
                key,
                value ?? '',
            ]),
        ),
    );
    const [dirty, setDirty] = useState(false);
    const [savedAt, setSavedAt] = useState<Date | null>(null);
    const [saveError, setSaveError] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const submittedRef = useRef(false);

    // Selisih jam perangkat terhadap server, agar hitung mundur tidak bisa diakali.
    const offset = useMemo(
        () => new Date(attempt.server_now).getTime() - Date.now(),
        [attempt.server_now],
    );
    const deadline = new Date(attempt.deadline_at).getTime();
    const [remaining, setRemaining] = useState(() =>
        Math.round((deadline - (Date.now() + offset)) / 1000),
    );

    const submit = () => {
        if (submittedRef.current) return;
        submittedRef.current = true;
        router.post(
            `/belajar/kuis/${quiz.id}/kumpul`,
            { answers },
            {
                onStart: () => setSubmitting(true),
                onFinish: () => setSubmitting(false),
                onError: () => {
                    submittedRef.current = false;
                },
            },
        );
    };

    useEffect(() => {
        if (attempt.submitted) return;
        const timer = setInterval(() => {
            const left = Math.round((deadline - (Date.now() + offset)) / 1000);
            setRemaining(left);
            if (left <= 0) {
                clearInterval(timer);
                submit();
            }
        }, 1000);

        return () => clearInterval(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [attempt.submitted, deadline, offset]);

    useEffect(() => {
        if (!dirty || attempt.submitted) return;
        const timeout = setTimeout(() => {
            router.put(
                `/belajar/kuis/${quiz.id}/jawaban`,
                { answers },
                {
                    preserveState: true,
                    preserveScroll: true,
                    only: ['attempt'],
                    onSuccess: () => {
                        setDirty(false);
                        setSaveError(false);
                        setSavedAt(new Date());
                    },
                    onError: () => setSaveError(true),
                },
            );
        }, AUTOSAVE_MS);

        return () => clearTimeout(timeout);
    }, [answers, dirty, attempt.submitted, quiz.id]);

    if (attempt.submitted) {
        return (
            <>
                <Head title={quiz.title} />
                <div className="p-4">
                    <Result quiz={quiz} attempt={attempt} />
                </div>
            </>
        );
    }

    const setAnswer = (id: number, value: string) => {
        setAnswers((current) => ({ ...current, [id]: value }));
        setDirty(true);
    };
    const answered = questions.filter(
        (q) => (answers[q.id] ?? '') !== '',
    ).length;
    const lowTime = remaining <= 60;

    return (
        <>
            <Head title={quiz.title} />
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4">
                <div className="sticky top-0 z-10 -mx-4 flex flex-wrap items-center justify-between gap-3 border-b bg-background/95 px-4 py-3 backdrop-blur">
                    <div className="min-w-0">
                        <div className="truncate font-semibold">
                            {quiz.title}
                        </div>
                        <div className="text-xs text-muted-foreground">
                            {answered} dari {questions.length} terjawab ·{' '}
                            {saveError
                                ? 'Gagal menyimpan, akan dicoba lagi'
                                : dirty
                                  ? 'Menyimpan…'
                                  : savedAt
                                    ? `Tersimpan ${savedAt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`
                                    : 'Jawaban tersimpan otomatis'}
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <div
                            className={cn(
                                'flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-sm tabular-nums',
                                lowTime &&
                                    'border-red-600 text-red-600 dark:border-red-400 dark:text-red-400',
                            )}
                            role="timer"
                            aria-label="Sisa waktu"
                        >
                            <Clock className="size-4" />
                            {clock(remaining)}
                        </div>
                        <Button
                            onClick={() => setConfirming(true)}
                            disabled={submitting}
                        >
                            {submitting ? 'Mengumpulkan…' : 'Kumpulkan'}
                        </Button>
                    </div>
                </div>

                {quiz.instructions && (
                    <Card>
                        <CardHeader>
                            <CardDescription className="whitespace-pre-line">
                                {quiz.instructions}
                            </CardDescription>
                        </CardHeader>
                    </Card>
                )}

                {questions.map((question, index) => (
                    <Card key={question.id}>
                        <CardHeader>
                            <div className="flex items-start justify-between gap-3">
                                <CardTitle className="text-base font-medium whitespace-pre-line">
                                    <span className="mr-1 tabular-nums">
                                        {index + 1}.
                                    </span>
                                    {question.prompt}
                                </CardTitle>
                                <span className="shrink-0 text-xs text-muted-foreground">
                                    {question.points} poin
                                </span>
                            </div>
                        </CardHeader>
                        <CardContent>
                            {question.type === 'pg' ? (
                                <fieldset className="grid gap-2">
                                    <legend className="sr-only">
                                        Pilihan untuk soal {index + 1}
                                    </legend>
                                    {question.options?.map((option, i) => {
                                        const checked =
                                            answers[question.id] === String(i);

                                        return (
                                            <label
                                                key={i}
                                                className={cn(
                                                    'flex cursor-pointer items-start gap-3 rounded-md border px-3 py-2 text-sm transition-colors hover:bg-muted/60',
                                                    checked &&
                                                        'border-primary bg-primary/5',
                                                )}
                                            >
                                                <input
                                                    type="radio"
                                                    name={`q-${question.id}`}
                                                    className="mt-0.5 size-4 accent-primary"
                                                    checked={checked}
                                                    onChange={() =>
                                                        setAnswer(
                                                            question.id,
                                                            String(i),
                                                        )
                                                    }
                                                />
                                                <span>
                                                    <span className="font-medium">
                                                        {letters[i]}.
                                                    </span>{' '}
                                                    {option}
                                                </span>
                                            </label>
                                        );
                                    })}
                                </fieldset>
                            ) : (
                                <Input
                                    aria-label={`Jawaban soal ${index + 1}`}
                                    maxLength={500}
                                    value={answers[question.id] ?? ''}
                                    onChange={(event) =>
                                        setAnswer(
                                            question.id,
                                            event.target.value,
                                        )
                                    }
                                    placeholder="Tulis jawaban singkat"
                                />
                            )}
                        </CardContent>
                    </Card>
                ))}
            </div>

            <Dialog
                open={confirming}
                onOpenChange={(next) => (!next ? setConfirming(false) : null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Kumpulkan jawaban?</DialogTitle>
                        <DialogDescription>
                            {answered < questions.length
                                ? `Masih ada ${questions.length - answered} soal yang belum dijawab. `
                                : ''}
                            Setelah dikumpulkan, jawaban tidak bisa diubah.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setConfirming(false)}
                            disabled={submitting}
                        >
                            Batal
                        </Button>
                        <Button onClick={submit} disabled={submitting}>
                            {submitting ? 'Mengumpulkan…' : 'Kumpulkan'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

KerjakanKuis.layout = {
    breadcrumbs: [
        { title: 'Ruang Belajar', href: '/belajar' },
        { title: 'Kuis', href: '/belajar/kuis' },
    ],
};
