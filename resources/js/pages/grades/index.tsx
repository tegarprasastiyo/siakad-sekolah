import { router } from '@inertiajs/react';
import { useState } from 'react';
import { Save } from 'lucide-react';
import FilterSelect from '@/components/master/filter-select';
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
import { Label } from '@/components/ui/label';
import type {
    ChildOption,
    ClassOption,
    GradeRow,
    MyGrade,
    SubjectOption,
} from '@/types';

type Filters = {
    class_id: number;
    subject_id: number;
    academic_year_id: number;
    type: string;
    label: string;
};

type Props = {
    mode: 'entry' | 'mine' | 'children';
    classes?: ClassOption[];
    subjects?: SubjectOption[];
    academicYears?: { id: number; label: string; is_active?: boolean }[];
    typeOptions?: { value: string; label: string }[];
    filters?: Filters;
    rows?: GradeRow[];
    can?: { create: boolean };
    myGrades?: MyGrade[];
    childOptions?: ChildOption[];
    selectedChildId?: number;
};

export default function GradesPage({ mode, ...props }: Props) {
    if (mode === 'mine') {
        return <GradesTable grades={props.myGrades ?? []} title="Nilai Saya" />;
    }

    if (mode === 'children') {
        return (
            <ChildrenView
                childOptions={props.childOptions ?? []}
                selectedChildId={props.selectedChildId}
                grades={props.myGrades ?? []}
            />
        );
    }

    return (
        <EntryView
            classes={props.classes ?? []}
            subjects={props.subjects ?? []}
            academicYears={props.academicYears ?? []}
            typeOptions={props.typeOptions ?? []}
            filters={
                props.filters ?? {
                    class_id: 0,
                    subject_id: 0,
                    academic_year_id: 0,
                    type: 'tugas',
                    label: '',
                }
            }
            rows={props.rows ?? []}
            can={props.can ?? { create: false }}
        />
    );
}

function EntryView({
    classes,
    subjects,
    academicYears,
    typeOptions,
    filters,
    rows,
    can,
}: {
    classes: ClassOption[];
    subjects: SubjectOption[];
    academicYears: { id: number; label: string; is_active?: boolean }[];
    typeOptions: { value: string; label: string }[];
    filters: Filters;
    rows: GradeRow[];
    can: { create: boolean };
}) {
    const [scores, setScores] = useState<Record<number, string>>(() =>
        Object.fromEntries(
            rows.map((row) => [
                row.student_id,
                row.score === null || row.score === undefined
                    ? ''
                    : String(row.score),
            ]),
        ),
    );
    const [label, setLabel] = useState(filters.label);
    const [saving, setSaving] = useState(false);

    const applyFilters = (patch: Partial<Filters>) => {
        const next = { ...filters, ...patch };
        router.get(
            '/grades',
            {
                class_id: next.class_id || undefined,
                subject_id: next.subject_id || undefined,
                academic_year_id: next.academic_year_id || undefined,
                type: next.type || undefined,
                label: next.label || undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const save = () => {
        setSaving(true);
        router.post(
            '/grades',
            {
                class_id: filters.class_id,
                subject_id: filters.subject_id,
                academic_year_id: filters.academic_year_id,
                type: filters.type,
                label: filters.label,
                records: rows.map((row) => ({
                    student_id: row.student_id,
                    score:
                        scores[row.student_id] === ''
                            ? null
                            : scores[row.student_id],
                })),
            },
            { preserveScroll: true, onFinish: () => setSaving(false) },
        );
    };

    return (
        <div className="flex flex-col gap-4 p-4">
            <Card>
                <CardHeader>
                    <CardTitle>Input Nilai</CardTitle>
                    <CardDescription>
                        Pilih kelas, mata pelajaran, jenis, dan asesmen.
                        Kosongkan skor untuk menghapus nilai.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex flex-wrap items-end gap-3">
                        <div className="space-y-1.5">
                            <Label>Kelas</Label>
                            <FilterSelect
                                value={String(filters.class_id)}
                                onChange={(value) =>
                                    applyFilters({ class_id: Number(value) })
                                }
                                options={classes.map((item) => ({
                                    value: item.id,
                                    label: item.label,
                                }))}
                                placeholder="Pilih kelas"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Mata Pelajaran</Label>
                            <FilterSelect
                                value={String(filters.subject_id)}
                                onChange={(value) =>
                                    applyFilters({ subject_id: Number(value) })
                                }
                                options={subjects.map((item) => ({
                                    value: item.id,
                                    label: item.label,
                                }))}
                                placeholder="Pilih mapel"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Tahun Ajaran</Label>
                            <FilterSelect
                                value={String(filters.academic_year_id)}
                                onChange={(value) =>
                                    applyFilters({
                                        academic_year_id: Number(value),
                                    })
                                }
                                options={academicYears.map((item) => ({
                                    value: item.id,
                                    label: item.label,
                                }))}
                                placeholder="Pilih tahun ajaran"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Jenis</Label>
                            <FilterSelect
                                value={filters.type}
                                onChange={(value) =>
                                    applyFilters({ type: value })
                                }
                                options={typeOptions}
                                placeholder="Pilih jenis"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label>Nama Asesmen</Label>
                            <div className="flex gap-2">
                                <Input
                                    value={label}
                                    onChange={(event) =>
                                        setLabel(event.target.value)
                                    }
                                    placeholder="Contoh: Tugas 1"
                                    className="h-9 w-40"
                                />
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-9"
                                    onClick={() => applyFilters({ label })}
                                >
                                    Terapkan
                                </Button>
                            </div>
                        </div>
                    </div>

                    <div className="overflow-x-auto rounded-md border">
                        <table className="w-full min-w-[560px] text-sm">
                            <thead className="bg-muted/50 text-left">
                                <tr>
                                    <th className="px-3 py-2 font-medium">
                                        NIS
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Nama
                                    </th>
                                    <th className="w-32 px-3 py-2 font-medium">
                                        Skor
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={3}
                                            className="px-3 py-8 text-center text-muted-foreground"
                                        >
                                            Tidak ada siswa pada kelas ini.
                                        </td>
                                    </tr>
                                ) : (
                                    rows.map((row) => (
                                        <tr
                                            key={row.student_id}
                                            className="border-t"
                                        >
                                            <td className="px-3 py-2">
                                                {row.nis}
                                            </td>
                                            <td className="px-3 py-2 font-medium">
                                                {row.name}
                                            </td>
                                            <td className="px-3 py-2">
                                                <Input
                                                    type="number"
                                                    min={0}
                                                    max={1000}
                                                    step={0.5}
                                                    disabled={!can.create}
                                                    value={
                                                        scores[
                                                            row.student_id
                                                        ] ?? ''
                                                    }
                                                    onChange={(event) =>
                                                        setScores((prev) => ({
                                                            ...prev,
                                                            [row.student_id]:
                                                                event.target
                                                                    .value,
                                                        }))
                                                    }
                                                    className="h-8"
                                                    placeholder="—"
                                                />
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {can.create && rows.length > 0 && (
                        <Button size="sm" onClick={save} disabled={saving}>
                            <Save className="size-4" />
                            {saving ? 'Menyimpan…' : 'Simpan Nilai'}
                        </Button>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

function GradesTable({ grades, title }: { grades: MyGrade[]; title: string }) {
    return (
        <div className="flex flex-col gap-4 p-4">
            <Card>
                <CardHeader>
                    <CardTitle>{title}</CardTitle>
                    <CardDescription>
                        Riwayat nilai per mata pelajaran.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto rounded-md border">
                        <table className="w-full min-w-[560px] text-sm">
                            <thead className="bg-muted/50 text-left">
                                <tr>
                                    <th className="px-3 py-2 font-medium">
                                        Mata Pelajaran
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Jenis
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Asesmen
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Tahun Ajaran
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Skor
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {grades.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="px-3 py-8 text-center text-muted-foreground"
                                        >
                                            Belum ada nilai.
                                        </td>
                                    </tr>
                                ) : (
                                    grades.map((grade) => (
                                        <tr key={grade.id} className="border-t">
                                            <td className="px-3 py-2 font-medium">
                                                {grade.subject ?? '—'}
                                            </td>
                                            <td className="px-3 py-2 uppercase">
                                                {grade.type}
                                            </td>
                                            <td className="px-3 py-2">
                                                {grade.label || '—'}
                                            </td>
                                            <td className="px-3 py-2 text-muted-foreground">
                                                {grade.academic_year ?? '—'}
                                            </td>
                                            <td className="px-3 py-2">
                                                <Badge>
                                                    {String(grade.score)}
                                                </Badge>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

function ChildrenView({
    childOptions,
    selectedChildId,
    grades,
}: {
    childOptions: ChildOption[];
    selectedChildId?: number;
    grades: MyGrade[];
}) {
    return (
        <div className="flex flex-col gap-4 p-4">
            <Card>
                <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <CardTitle>Nilai Anak</CardTitle>
                            <CardDescription>
                                Pilih anak untuk melihat nilainya.
                            </CardDescription>
                        </div>
                        <FilterSelect
                            value={String(selectedChildId ?? '')}
                            onChange={(value) =>
                                router.get(
                                    '/grades',
                                    { student_id: value || undefined },
                                    {
                                        preserveState: true,
                                        preserveScroll: true,
                                        replace: true,
                                    },
                                )
                            }
                            options={childOptions.map((child) => ({
                                value: child.id,
                                label: `${child.name} (${child.nis})`,
                            }))}
                            placeholder="Pilih anak"
                        />
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto rounded-md border">
                        <table className="w-full min-w-[560px] text-sm">
                            <thead className="bg-muted/50 text-left">
                                <tr>
                                    <th className="px-3 py-2 font-medium">
                                        Mata Pelajaran
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Jenis
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Asesmen
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Tahun Ajaran
                                    </th>
                                    <th className="px-3 py-2 font-medium">
                                        Skor
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {grades.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="px-3 py-8 text-center text-muted-foreground"
                                        >
                                            Belum ada nilai.
                                        </td>
                                    </tr>
                                ) : (
                                    grades.map((grade) => (
                                        <tr key={grade.id} className="border-t">
                                            <td className="px-3 py-2 font-medium">
                                                {grade.subject ?? '—'}
                                            </td>
                                            <td className="px-3 py-2 uppercase">
                                                {grade.type}
                                            </td>
                                            <td className="px-3 py-2">
                                                {grade.label || '—'}
                                            </td>
                                            <td className="px-3 py-2 text-muted-foreground">
                                                {grade.academic_year ?? '—'}
                                            </td>
                                            <td className="px-3 py-2">
                                                <Badge>
                                                    {String(grade.score)}
                                                </Badge>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

GradesPage.layout = {
    breadcrumbs: [{ title: 'Nilai', href: '/grades' }],
};
