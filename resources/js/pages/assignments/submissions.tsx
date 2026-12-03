import { Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { ArrowLeft, Save } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { SubmissionRow } from '@/types';

type Props = {
    assignment: {
        id: number;
        title: string;
        due_date: string | null;
        max_score: number;
        subject: { name: string; code: string } | null;
        school_class: { name: string } | null;
    };
    rows: SubmissionRow[];
    can: { grade: boolean };
};

export default function SubmissionsPage({ assignment, rows, can }: Props) {
    const [values, setValues] = useState<
        Record<number, { score: string; feedback: string }>
    >(() =>
        Object.fromEntries(
            rows
                .filter((row) => row.submission)
                .map((row) => [
                    row.student_id,
                    {
                        score:
                            row.submission?.score !== null &&
                            row.submission?.score !== undefined
                                ? String(row.submission?.score)
                                : '',
                        feedback: row.submission?.feedback ?? '',
                    },
                ]),
        ),
    );
    const [savingId, setSavingId] = useState<number | null>(null);

    const save = (row: SubmissionRow) => {
        if (!row.submission) {
            return;
        }

        setSavingId(row.student_id);
        router.put(
            `/submissions/${row.submission.id}`,
            {
                score: values[row.student_id]?.score ?? '',
                feedback: values[row.student_id]?.feedback ?? '',
            },
            {
                preserveScroll: true,
                onFinish: () => setSavingId(null),
            },
        );
    };

    const submitted = rows.filter((row) => row.submission).length;

    return (
        <div className="flex flex-col gap-4 p-4">
            <Card>
                <CardHeader>
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <CardTitle>
                                Pengumpulan — {assignment.title}
                            </CardTitle>
                            <CardDescription>
                                {assignment.subject?.name ?? '—'} ·{' '}
                                {assignment.school_class?.name ?? '—'}
                                {assignment.due_date
                                    ? ` · Tenggat ${assignment.due_date}`
                                    : ''}{' '}
                                · Skor maks {assignment.max_score}
                            </CardDescription>
                        </div>
                        <Button variant="outline" size="sm" asChild>
                            <Link href="/assignments">
                                <ArrowLeft className="size-4" />
                                Kembali
                            </Link>
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex gap-2 text-sm">
                        <Badge>{submitted} terkumpul</Badge>
                        <Badge variant="secondary">
                            {rows.length - submitted} belum
                        </Badge>
                    </div>

                    <div className="overflow-x-auto rounded-md border">
                        <table className="w-full text-sm">
                            <thead className="bg-muted/50 text-left">
                                <tr>
                                    <th className="px-3 py-2 font-medium">
                                        NIS
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Nama
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Waktu Kirim
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Jawaban
                                    </th>
                                    <th className="w-24 px-3 py-2 font-medium">
                                        Skor
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Umpan Balik
                                    </th>
                                    <th className="px-3 py-2 font-medium" />
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((row) => (
                                    <tr
                                        key={row.student_id}
                                        className="border-t align-top"
                                    >
                                        <td className="px-3 py-2 whitespace-nowrap">
                                            {row.nis}
                                        </td>
                                        <td className="px-3 py-2 font-medium">
                                            {row.name}
                                        </td>
                                        <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">
                                            {row.submission?.submitted_at
                                                ? new Date(
                                                      row.submission
                                                          .submitted_at,
                                                  ).toLocaleString('id-ID', {
                                                      dateStyle: 'medium',
                                                      timeStyle: 'short',
                                                  })
                                                : '—'}
                                        </td>
                                        <td className="max-w-xs px-3 py-2">
                                            {row.submission ? (
                                                <span className="line-clamp-3 whitespace-pre-wrap">
                                                    {row.submission.content ??
                                                        '—'}
                                                </span>
                                            ) : (
                                                <Badge variant="outline">
                                                    Belum
                                                </Badge>
                                            )}
                                        </td>
                                        <td className="px-3 py-2">
                                            <Input
                                                type="number"
                                                min={0}
                                                max={assignment.max_score}
                                                disabled={
                                                    !row.submission ||
                                                    !can.grade
                                                }
                                                value={
                                                    values[row.student_id]
                                                        ?.score ?? ''
                                                }
                                                onChange={(event) =>
                                                    setValues((prev) => ({
                                                        ...prev,
                                                        [row.student_id]: {
                                                            ...prev[
                                                                row.student_id
                                                            ],
                                                            score: event.target
                                                                .value,
                                                        },
                                                    }))
                                                }
                                                className="h-8"
                                            />
                                        </td>
                                        <td className="px-3 py-2">
                                            <Textarea
                                                rows={2}
                                                disabled={
                                                    !row.submission ||
                                                    !can.grade
                                                }
                                                value={
                                                    values[row.student_id]
                                                        ?.feedback ?? ''
                                                }
                                                onChange={(event) =>
                                                    setValues((prev) => ({
                                                        ...prev,
                                                        [row.student_id]: {
                                                            ...prev[
                                                                row.student_id
                                                            ],
                                                            feedback:
                                                                event.target
                                                                    .value,
                                                        },
                                                    }))
                                                }
                                                placeholder="Opsional"
                                                className="text-xs"
                                            />
                                        </td>
                                        <td className="px-3 py-2 text-right">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                disabled={
                                                    !row.submission ||
                                                    !can.grade ||
                                                    savingId === row.student_id
                                                }
                                                onClick={() => save(row)}
                                            >
                                                <Save className="size-4" />
                                                {savingId === row.student_id
                                                    ? '…'
                                                    : 'Simpan'}
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

SubmissionsPage.layout = {
    breadcrumbs: [
        { title: 'Tugas', href: '/assignments' },
        { title: 'Pengumpulan', href: '/assignments' },
    ],
};
