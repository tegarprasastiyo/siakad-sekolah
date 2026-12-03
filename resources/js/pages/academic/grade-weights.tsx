import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Pencil } from 'lucide-react';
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
import { useCan } from '@/hooks/use-can';

type Component = 'harian' | 'tugas' | 'uts' | 'uas' | 'praktek';

type SubjectRow = {
    id: number;
    code: string;
    name: string;
    configured: boolean;
    weights: Record<Component, number>;
    kkm: number;
};

type Props = {
    subjects: SubjectRow[];
    activeYear: string | null;
    canOverride: boolean;
};

const components: { key: Component; label: string }[] = [
    { key: 'harian', label: 'Ulangan harian' },
    { key: 'tugas', label: 'Tugas' },
    { key: 'uts', label: 'PTS' },
    { key: 'uas', label: 'PAS' },
    { key: 'praktek', label: 'Praktik' },
];

function WeightDialog({
    subject,
    onClose,
}: {
    subject: SubjectRow;
    onClose: () => void;
}) {
    const form = useForm({
        harian: String(subject.weights.harian),
        tugas: String(subject.weights.tugas),
        uts: String(subject.weights.uts),
        uas: String(subject.weights.uas),
        praktek: String(subject.weights.praktek),
        kkm: String(subject.kkm),
    });

    const total = components.reduce(
        (sum, item) => sum + (Number(form.data[item.key]) || 0),
        0,
    );

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.put(`/bobot-nilai/${subject.id}`, {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    return (
        <Dialog open onOpenChange={(next) => (!next ? onClose() : null)}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Bobot nilai {subject.name}</DialogTitle>
                    <DialogDescription>
                        Persentase tiap jenis nilai; jumlahnya harus 100%.
                        Komponen tanpa nilai tidak dihitung dan bobotnya dibagi
                        ke komponen lain.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {components.map((item) => (
                            <div key={item.key} className="grid gap-2">
                                <Label htmlFor={item.key}>
                                    {item.label} (%)
                                </Label>
                                <Input
                                    id={item.key}
                                    type="number"
                                    min={0}
                                    max={100}
                                    value={form.data[item.key]}
                                    onChange={(e) =>
                                        form.setData(item.key, e.target.value)
                                    }
                                    required
                                />
                            </div>
                        ))}
                        <div className="grid gap-2">
                            <Label htmlFor="kkm">KKM</Label>
                            <Input
                                id="kkm"
                                type="number"
                                min={0}
                                max={100}
                                value={form.data.kkm}
                                onChange={(e) =>
                                    form.setData('kkm', e.target.value)
                                }
                                required
                            />
                        </div>
                    </div>
                    <p
                        className={
                            total === 100
                                ? 'text-sm text-muted-foreground'
                                : 'text-sm text-red-600 dark:text-red-400'
                        }
                    >
                        Jumlah bobot: {total}%
                    </p>
                    {(form.errors.harian || form.errors.kkm) && (
                        <p className="text-sm text-red-600 dark:text-red-400">
                            {form.errors.harian ?? form.errors.kkm}
                        </p>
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
                        <Button
                            type="submit"
                            disabled={form.processing || total !== 100}
                        >
                            {form.processing ? 'Menyimpan…' : 'Simpan'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function GradeWeightsPage({
    subjects,
    activeYear,
    canOverride,
}: Props) {
    const can = useCan();
    const [editing, setEditing] = useState<SubjectRow | null>(null);
    const canEdit = (row: SubjectRow) =>
        can('grade_weights.update') && (!row.configured || canOverride);

    return (
        <>
            <Head title="Bobot Nilai & KKM" />

            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader>
                        <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                            Rapor{activeYear ? ` · ${activeYear}` : ''}
                        </div>
                        <CardTitle className="mt-1 text-xl">
                            Bobot Nilai & KKM
                        </CardTitle>
                        <CardDescription>
                            Ditetapkan sekali per mapel per semester oleh guru
                            pengampu; perubahan setelahnya oleh Waka Kurikulum.
                            Mapel yang belum diatur memakai bobot bawaan.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto rounded-md border">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/50 text-left">
                                    <tr>
                                        <th className="px-3 py-2 font-medium">
                                            Mata pelajaran
                                        </th>
                                        {components.map((item) => (
                                            <th
                                                key={item.key}
                                                className="px-3 py-2 text-center font-medium"
                                            >
                                                {item.label}
                                            </th>
                                        ))}
                                        <th className="px-3 py-2 text-center font-medium">
                                            KKM
                                        </th>
                                        <th className="px-3 py-2 font-medium">
                                            Status
                                        </th>
                                        <th className="w-12 px-3 py-2" />
                                    </tr>
                                </thead>
                                <tbody>
                                    {subjects.length === 0 && (
                                        <tr className="border-t">
                                            <td
                                                colSpan={9}
                                                className="px-3 py-6 text-center text-muted-foreground"
                                            >
                                                Belum ada mata pelajaran yang
                                                Anda ampu.
                                            </td>
                                        </tr>
                                    )}
                                    {subjects.map((row) => (
                                        <tr
                                            key={row.id}
                                            className="border-t hover:bg-muted/30"
                                        >
                                            <td className="px-3 py-2">
                                                <div className="font-medium">
                                                    {row.name}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {row.code}
                                                </div>
                                            </td>
                                            {components.map((item) => (
                                                <td
                                                    key={item.key}
                                                    className="px-3 py-2 text-center tabular-nums"
                                                >
                                                    {row.weights[item.key]}%
                                                </td>
                                            ))}
                                            <td className="px-3 py-2 text-center tabular-nums">
                                                {row.kkm}
                                            </td>
                                            <td className="px-3 py-2">
                                                {row.configured ? (
                                                    <Badge variant="secondary">
                                                        Ditetapkan
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="outline">
                                                        Bawaan
                                                    </Badge>
                                                )}
                                            </td>
                                            <td className="px-3 py-2 text-right">
                                                {canEdit(row) && (
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        onClick={() =>
                                                            setEditing(row)
                                                        }
                                                        aria-label={`Atur bobot ${row.name}`}
                                                    >
                                                        <Pencil className="size-4" />
                                                    </Button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {editing && (
                <WeightDialog
                    subject={editing}
                    onClose={() => setEditing(null)}
                />
            )}
        </>
    );
}

GradeWeightsPage.layout = {
    breadcrumbs: [{ title: 'Bobot Nilai & KKM', href: '/bobot-nilai' }],
};
