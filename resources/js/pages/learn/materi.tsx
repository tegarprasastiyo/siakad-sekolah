import { Head, router } from '@inertiajs/react';
import { CalendarDays, FileText, LibraryBig, Paperclip } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import type { LearnMaterial, Paginated } from '@/types';

type Props = {
    mode: 'student' | 'teacher' | 'all';
    materials: Paginated<LearnMaterial>;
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

function Pagination({ paginator }: { paginator: Paginated<unknown> }) {
    if (paginator.last_page <= 1) {
        return null;
    }

    const go = (page: number) =>
        router.get(
            '/belajar/materi',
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

function MaterialCard({ material }: { material: LearnMaterial }) {
    return (
        <Card className="flex flex-col">
            <CardHeader>
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <CardTitle className="text-base">
                            {material.title}
                        </CardTitle>
                        <CardDescription>
                            {material.subject?.name ?? '—'}
                            {material.school_class?.name
                                ? ` · ${material.school_class.name}`
                                : ''}
                        </CardDescription>
                    </div>
                    {material.subject?.code && (
                        <Badge variant="secondary">
                            {material.subject.code}
                        </Badge>
                    )}
                </div>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-3 text-sm">
                {material.content && (
                    <p className="line-clamp-4 text-muted-foreground">
                        {material.content}
                    </p>
                )}

                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    {material.teacher?.name && (
                        <span>{material.teacher.name}</span>
                    )}
                    {material.published_at && (
                        <span className="inline-flex items-center gap-1">
                            <CalendarDays className="size-3.5" />
                            {formatDate(material.published_at)}
                        </span>
                    )}
                </div>

                {material.file_path && (
                    <a
                        href={material.file_path}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 hover:underline dark:text-sky-400"
                    >
                        <Paperclip className="size-3.5" />
                        Buka lampiran
                    </a>
                )}
            </CardContent>
        </Card>
    );
}

export default function MateriPage({ mode, materials }: Props) {
    return (
        <>
            <Head title="Materi Belajar" />
            <div className="flex flex-col gap-4 p-4">
                <div>
                    <h1 className="flex items-center gap-2 text-xl font-bold">
                        <LibraryBig className="size-5" />
                        Materi Belajar
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        {mode === 'teacher'
                            ? 'Materi yang Anda unggah.'
                            : 'Materi pembelajaran terbaru untuk Anda.'}
                    </p>
                </div>

                {materials.data.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center gap-2 py-12 text-center text-sm text-muted-foreground">
                            <FileText className="size-6" />
                            Belum ada materi.
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {materials.data.map((material) => (
                            <MaterialCard
                                key={material.id}
                                material={material}
                            />
                        ))}
                    </div>
                )}

                <Pagination paginator={materials} />
            </div>
        </>
    );
}

MateriPage.layout = {
    breadcrumbs: [
        { title: 'Ruang Belajar', href: '/belajar' },
        { title: 'Materi Belajar', href: '/belajar/materi' },
    ],
};
