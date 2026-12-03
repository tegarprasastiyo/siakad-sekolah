import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { Play } from 'lucide-react';
import { formatDateTime } from '@/components/quizzes/types';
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

type State =
    | 'belum_dibuka'
    | 'tersedia'
    | 'mengerjakan'
    | 'selesai'
    | 'terlewat';

type QuizItem = {
    id: number;
    title: string;
    subject: string | null;
    teacher: string | null;
    opens_at: string;
    closes_at: string;
    duration_minutes: number;
    questions_count: number;
    state: State;
    score: number | null;
    needs_review: boolean;
};

const stateLabel: Record<State, string> = {
    belum_dibuka: 'Belum dibuka',
    tersedia: 'Tersedia',
    mengerjakan: 'Sedang dikerjakan',
    selesai: 'Selesai',
    terlewat: 'Terlewat',
};

const stateVariant: Record<
    State,
    'default' | 'secondary' | 'destructive' | 'outline'
> = {
    belum_dibuka: 'outline',
    tersedia: 'default',
    mengerjakan: 'default',
    selesai: 'secondary',
    terlewat: 'outline',
};

export default function KuisPage({ quizzes }: { quizzes: QuizItem[] }) {
    const [starting, setStarting] = useState<QuizItem | null>(null);
    const [busy, setBusy] = useState(false);

    return (
        <>
            <Head title="Kuis Saya" />
            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader>
                        <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                            Ruang Belajar
                        </div>
                        <CardTitle className="mt-1 text-xl">
                            Kuis Saya
                        </CardTitle>
                        <CardDescription>
                            Waktu berjalan sejak Anda menekan Mulai dan tidak
                            berhenti walau halaman ditutup. Jawaban tersimpan
                            otomatis.
                        </CardDescription>
                    </CardHeader>
                </Card>

                {quizzes.length === 0 && (
                    <Card>
                        <CardContent className="pt-6 text-sm text-muted-foreground">
                            Belum ada kuis untuk kelas Anda.
                        </CardContent>
                    </Card>
                )}

                {quizzes.map((quiz) => (
                    <Card key={quiz.id}>
                        <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-start sm:justify-between">
                            <div>
                                <CardTitle>{quiz.title}</CardTitle>
                                <CardDescription>
                                    {quiz.subject} · {quiz.teacher}
                                </CardDescription>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    {formatDateTime(quiz.opens_at)} s.d.{' '}
                                    {formatDateTime(quiz.closes_at)} ·{' '}
                                    {quiz.duration_minutes} menit ·{' '}
                                    {quiz.questions_count} soal
                                </p>
                                <div className="mt-2">
                                    <Badge variant={stateVariant[quiz.state]}>
                                        {stateLabel[quiz.state]}
                                    </Badge>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                                {quiz.state === 'selesai' && (
                                    <div className="text-right">
                                        <div className="text-lg font-semibold tabular-nums">
                                            {quiz.score ?? '—'}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {quiz.needs_review
                                                ? 'Menunggu koreksi guru'
                                                : quiz.score === null
                                                  ? 'Skor tidak ditampilkan'
                                                  : 'Nilai'}
                                        </div>
                                    </div>
                                )}
                                {quiz.state === 'tersedia' && (
                                    <Button
                                        size="sm"
                                        onClick={() => setStarting(quiz)}
                                    >
                                        <Play className="size-4" />
                                        Mulai
                                    </Button>
                                )}
                                {quiz.state === 'mengerjakan' && (
                                    <Button size="sm" asChild>
                                        <Link href={`/belajar/kuis/${quiz.id}`}>
                                            Lanjutkan
                                        </Link>
                                    </Button>
                                )}
                            </div>
                        </CardHeader>
                    </Card>
                ))}
            </div>

            <Dialog
                open={starting !== null}
                onOpenChange={(next) => (!next ? setStarting(null) : null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Mulai {starting?.title}?</DialogTitle>
                        <DialogDescription>
                            Anda punya {starting?.duration_minutes} menit sejak
                            sekarang, dan tidak bisa lewat jam tutup. Kuis hanya
                            bisa dikerjakan sekali.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setStarting(null)}
                            disabled={busy}
                        >
                            Batal
                        </Button>
                        <Button
                            disabled={busy}
                            onClick={() =>
                                starting &&
                                router.post(
                                    `/belajar/kuis/${starting.id}/mulai`,
                                    {},
                                    {
                                        onStart: () => setBusy(true),
                                        onFinish: () => setBusy(false),
                                    },
                                )
                            }
                        >
                            {busy ? 'Memulai…' : 'Mulai sekarang'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

KuisPage.layout = {
    breadcrumbs: [
        { title: 'Ruang Belajar', href: '/belajar' },
        { title: 'Kuis', href: '/belajar/kuis' },
    ],
};
