import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import FilterSelect from '@/components/master/filter-select';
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
import type { SelectOption } from '@/types';

type Props = {
    classes: SelectOption[];
    source: { id: number; name: string } | null;
    students: { id: number; name: string; nis: string }[];
};

export default function PromotionsPage(props: Props) {
    // Form disusun ulang tiap ganti kelas asal agar daftar centang ikut baru.
    return <PromotionForm key={props.source?.id ?? 0} {...props} />;
}

function PromotionForm({ classes, source, students }: Props) {
    const [confirming, setConfirming] = useState(false);
    const form = useForm({
        source_class_id: source?.id ?? 0,
        target: '',
        student_ids: students.map((student) => student.id),
    });

    const targetOptions: SelectOption[] = [
        { value: 'lulus', label: 'Lulus (keluar dari kelas)' },
        ...classes.filter((option) => option.value !== source?.id),
    ];
    const targetLabel =
        targetOptions.find(
            (option) => String(option.value) === form.data.target,
        )?.label ?? '';

    const toggle = (id: number) =>
        form.setData(
            'student_ids',
            form.data.student_ids.includes(id)
                ? form.data.student_ids.filter((item) => item !== id)
                : [...form.data.student_ids, id],
        );

    const allChecked =
        students.length > 0 && form.data.student_ids.length === students.length;

    const submit = () =>
        form.post('/kenaikan-kelas', {
            preserveScroll: true,
            onFinish: () => setConfirming(false),
        });

    return (
        <>
            <Head title="Kenaikan Kelas & Kelulusan" />

            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader>
                        <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                            Akhir tahun ajaran
                        </div>
                        <CardTitle className="mt-1 text-xl">
                            Kenaikan Kelas & Kelulusan
                        </CardTitle>
                        <CardDescription>
                            Pindahkan siswa aktif ke kelas tingkat berikutnya
                            atau tandai lulus. Rapor lama tetap menyimpan kelas
                            asal sebagai riwayat.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-end gap-3">
                        <div className="grid gap-1">
                            <Label className="text-xs">Kelas asal</Label>
                            <FilterSelect
                                value={source ? String(source.id) : ''}
                                onChange={(value) =>
                                    router.get(
                                        '/kenaikan-kelas',
                                        { asal: value || undefined },
                                        { replace: true },
                                    )
                                }
                                options={classes}
                                placeholder="Pilih kelas asal"
                            />
                        </div>
                        {source && (
                            <div className="grid gap-1">
                                <Label className="text-xs">Tujuan</Label>
                                <FilterSelect
                                    value={form.data.target}
                                    onChange={(value) =>
                                        form.setData('target', value)
                                    }
                                    options={targetOptions}
                                    placeholder="Pilih kelas tujuan"
                                />
                            </div>
                        )}
                        {source && (
                            <Button
                                disabled={
                                    form.processing ||
                                    !form.data.target ||
                                    form.data.student_ids.length === 0
                                }
                                onClick={() => setConfirming(true)}
                            >
                                <ArrowRightLeft className="size-4" />
                                Proses {form.data.student_ids.length} siswa
                            </Button>
                        )}
                    </CardContent>
                    {(form.errors.target || form.errors.student_ids) && (
                        <CardContent className="pt-0">
                            <p className="text-sm text-red-600 dark:text-red-400">
                                {form.errors.target ?? form.errors.student_ids}
                            </p>
                        </CardContent>
                    )}
                </Card>

                {source && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Siswa aktif {source.name}</CardTitle>
                            <CardDescription>
                                Hilangkan centang siswa yang tinggal kelas.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                            {students.length === 0 ? (
                                <p className="px-6 pb-6 text-sm text-muted-foreground">
                                    Tidak ada siswa aktif di kelas ini.
                                </p>
                            ) : (
                                <ul className="divide-y">
                                    <li className="flex items-center gap-3 px-6 py-2 text-sm">
                                        <input
                                            id="all"
                                            type="checkbox"
                                            checked={allChecked}
                                            onChange={() =>
                                                form.setData(
                                                    'student_ids',
                                                    allChecked
                                                        ? []
                                                        : students.map(
                                                              (student) =>
                                                                  student.id,
                                                          ),
                                                )
                                            }
                                            className="size-4"
                                        />
                                        <Label htmlFor="all">Pilih semua</Label>
                                    </li>
                                    {students.map((student) => (
                                        <li
                                            key={student.id}
                                            className="flex items-center gap-3 px-6 py-2 text-sm"
                                        >
                                            <input
                                                id={`student-${student.id}`}
                                                type="checkbox"
                                                checked={form.data.student_ids.includes(
                                                    student.id,
                                                )}
                                                onChange={() =>
                                                    toggle(student.id)
                                                }
                                                className="size-4"
                                            />
                                            <Label
                                                htmlFor={`student-${student.id}`}
                                                className="font-normal"
                                            >
                                                {student.name}
                                                <span className="ml-2 text-xs text-muted-foreground">
                                                    {student.nis}
                                                </span>
                                            </Label>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </CardContent>
                    </Card>
                )}
            </div>

            <Dialog
                open={confirming}
                onOpenChange={(next) => (!next ? setConfirming(false) : null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Proses kenaikan kelas</DialogTitle>
                        <DialogDescription>
                            {form.data.student_ids.length} siswa {source?.name}{' '}
                            →{' '}
                            {form.data.target === 'lulus'
                                ? 'diluluskan'
                                : targetLabel}
                            . Pastikan rapor semester ini sudah final.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setConfirming(false)}
                            disabled={form.processing}
                        >
                            Batal
                        </Button>
                        <Button onClick={submit} disabled={form.processing}>
                            {form.processing ? 'Memproses…' : 'Proses'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

PromotionsPage.layout = {
    breadcrumbs: [{ title: 'Kenaikan Kelas', href: '/kenaikan-kelas' }],
};
