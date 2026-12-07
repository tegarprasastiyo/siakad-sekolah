import { Head, Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { ArrowLeft, PackagePlus, Printer, Trash2 } from 'lucide-react';
import {
    ConditionBadge,
    type Condition,
} from '@/components/facilities/condition-badge';
import { formatDate } from '@/components/finance/format';
import InputError from '@/components/input-error';
import type { LabItemRow } from '@/components/lab/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCan } from '@/hooks/use-can';
import type { SelectOption } from '@/types';

type Unit = {
    id: number;
    code: string;
    condition: Condition;
    received_on: string;
    source: string | null;
    notes: string | null;
};

type Props = {
    item: LabItemRow;
    units: Unit[];
    highlight: string;
    new_unit_ids: number[];
    conditions: SelectOption[];
    today: string;
};

const selectClass =
    'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';
const th = 'px-3 py-2 font-medium';
const td = 'px-3 py-2';

const labelUrl = (itemId: number, ids: number[] = []) =>
    `/lab/alat/${itemId}/label${ids.length > 0 ? `?unit=${ids.join(',')}` : ''}`;

function ReceiveForm({
    item,
    conditions,
    today,
}: {
    item: LabItemRow;
    conditions: SelectOption[];
    today: string;
}) {
    const form = useForm({
        quantity: '1',
        received_on: today,
        condition: 'baik',
        source: '',
        notes: '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(`/lab/alat/${item.id}/terima`, {
            preserveScroll: true,
            onSuccess: () => form.reset('quantity', 'notes'),
        });
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <PackagePlus className="size-5" />
                    Terima Alat
                </CardTitle>
                <CardDescription>
                    Setiap unit yang masuk mendapat kode sendiri untuk label QR.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
                    <div className="grid gap-2">
                        <Label htmlFor="receive-quantity">
                            Jumlah masuk ({item.unit})
                        </Label>
                        <Input
                            id="receive-quantity"
                            type="number"
                            min={1}
                            max={200}
                            required
                            value={form.data.quantity}
                            onChange={(event) =>
                                form.setData('quantity', event.target.value)
                            }
                        />
                        <InputError message={form.errors.quantity} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="receive-date">Tanggal terima</Label>
                        <Input
                            id="receive-date"
                            type="date"
                            max={today}
                            required
                            value={form.data.received_on}
                            onChange={(event) =>
                                form.setData('received_on', event.target.value)
                            }
                        />
                        <InputError message={form.errors.received_on} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="receive-condition">Kondisi</Label>
                        <select
                            id="receive-condition"
                            className={selectClass}
                            value={form.data.condition}
                            onChange={(event) =>
                                form.setData('condition', event.target.value)
                            }
                        >
                            {conditions.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        <InputError message={form.errors.condition} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="receive-source">
                            Sumber / asal barang
                        </Label>
                        <Input
                            id="receive-source"
                            placeholder="Contoh: Dana BOS 2026, hibah"
                            value={form.data.source}
                            onChange={(event) =>
                                form.setData('source', event.target.value)
                            }
                        />
                        <InputError message={form.errors.source} />
                    </div>
                    <div className="grid gap-2 sm:col-span-2">
                        <Label htmlFor="receive-notes">Catatan</Label>
                        <Input
                            id="receive-notes"
                            value={form.data.notes}
                            onChange={(event) =>
                                form.setData('notes', event.target.value)
                            }
                        />
                        <InputError message={form.errors.notes} />
                    </div>
                    <div className="sm:col-span-2">
                        <Button type="submit" disabled={form.processing}>
                            Simpan unit masuk
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}

export default function LabItemPage({
    item,
    units,
    highlight,
    new_unit_ids,
    conditions,
    today,
}: Props) {
    const can = useCan();
    const manage = can('lab_inventory.manage');
    const [selected, setSelected] = useState<number[]>([]);

    const updateUnit = (unit: Unit, condition: string) =>
        router.put(
            `/lab/unit/${unit.id}`,
            { condition, notes: unit.notes ?? '' },
            { preserveScroll: true },
        );

    const removeUnit = (unit: Unit) => {
        if (
            window.confirm(
                `Hapus unit ${unit.code}? Gunakan ini hanya untuk data yang salah input; alat rusak/hilang cukup diubah kondisinya.`,
            )
        ) {
            router.delete(`/lab/unit/${unit.id}`, { preserveScroll: true });
        }
    };

    const toggle = (id: number, next: boolean) =>
        setSelected((current) =>
            next ? [...current, id] : current.filter((value) => value !== id),
        );

    return (
        <>
            <Head title={item.name} />
            <div className="space-y-4 p-4">
                <Button asChild variant="ghost" size="sm">
                    <Link href="/lab/alat">
                        <ArrowLeft className="size-4" />
                        Kembali ke inventaris
                    </Link>
                </Button>

                <Card>
                    <CardHeader>
                        <CardTitle>{item.name}</CardTitle>
                        <CardDescription>
                            {[item.specification, item.lab?.name]
                                .filter(Boolean)
                                .join(' · ')}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">
                            {item.good_count} baik
                        </Badge>
                        <Badge variant="outline">
                            {item.damaged_count} rusak
                        </Badge>
                        <Badge variant="outline">
                            {item.lost_count} hilang
                        </Badge>
                        {item.required_quantity > 0 &&
                            (item.shortage > 0 ? (
                                <Badge variant="destructive">
                                    Kurang {item.shortage} dari standar{' '}
                                    {item.required_quantity}
                                </Badge>
                            ) : (
                                <span className="text-sm text-muted-foreground">
                                    Memenuhi standar {item.required_quantity}{' '}
                                    {item.unit}
                                </span>
                            ))}
                        <div className="ml-auto flex flex-wrap gap-2">
                            {new_unit_ids.length > 0 && (
                                <Button asChild size="sm">
                                    <a
                                        href={labelUrl(item.id, new_unit_ids)}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <Printer className="size-4" />
                                        Cetak label unit baru (
                                        {new_unit_ids.length})
                                    </a>
                                </Button>
                            )}
                            {units.length > 0 && (
                                <Button asChild size="sm" variant="outline">
                                    <a
                                        href={labelUrl(item.id, selected)}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <Printer className="size-4" />
                                        {selected.length > 0
                                            ? `Cetak label terpilih (${selected.length})`
                                            : 'Cetak semua label'}
                                    </a>
                                </Button>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {manage && (
                    <ReceiveForm
                        item={item}
                        conditions={conditions}
                        today={today}
                    />
                )}

                <Card>
                    <CardHeader>
                        <CardTitle>Daftar unit ({units.length})</CardTitle>
                        <CardDescription>
                            Pindai QR di label untuk langsung membuka halaman
                            ini. Ubah kondisi bila alat rusak atau hilang.
                        </CardDescription>
                    </CardHeader>
                    {units.length === 0 ? (
                        <CardContent>
                            <p className="text-sm text-muted-foreground">
                                Belum ada unit. Catat alat yang masuk lewat form
                                Terima Alat.
                            </p>
                        </CardContent>
                    ) : (
                        <div className="overflow-x-auto pb-2">
                            <table className="w-full text-sm">
                                <thead className="border-y bg-muted/40 text-left">
                                    <tr>
                                        <th className={`${th} w-10`}>
                                            <Checkbox
                                                aria-label="Pilih semua unit"
                                                checked={
                                                    selected.length ===
                                                    units.length
                                                }
                                                onCheckedChange={(next) =>
                                                    setSelected(
                                                        next === true
                                                            ? units.map(
                                                                  (unit) =>
                                                                      unit.id,
                                                              )
                                                            : [],
                                                    )
                                                }
                                            />
                                        </th>
                                        <th className={th}>Kode</th>
                                        <th className={`${th} w-44`}>
                                            Kondisi
                                        </th>
                                        <th className={th}>Diterima</th>
                                        <th className={th}>Sumber</th>
                                        {manage && (
                                            <th className={`${th} w-12`}>
                                                <span className="sr-only">
                                                    Aksi
                                                </span>
                                            </th>
                                        )}
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {units.map((unit) => (
                                        <tr
                                            key={unit.id}
                                            className={
                                                unit.code === highlight
                                                    ? 'bg-primary/10'
                                                    : undefined
                                            }
                                        >
                                            <td className={td}>
                                                <Checkbox
                                                    aria-label={`Pilih ${unit.code}`}
                                                    checked={selected.includes(
                                                        unit.id,
                                                    )}
                                                    onCheckedChange={(next) =>
                                                        toggle(
                                                            unit.id,
                                                            next === true,
                                                        )
                                                    }
                                                />
                                            </td>
                                            <td
                                                className={`${td} font-mono text-xs`}
                                            >
                                                {unit.code}
                                            </td>
                                            <td className={td}>
                                                {manage ? (
                                                    <select
                                                        aria-label={`Kondisi ${unit.code}`}
                                                        className={selectClass}
                                                        value={unit.condition}
                                                        onChange={(event) =>
                                                            updateUnit(
                                                                unit,
                                                                event.target
                                                                    .value,
                                                            )
                                                        }
                                                    >
                                                        {conditions.map(
                                                            (option) => (
                                                                <option
                                                                    key={
                                                                        option.value
                                                                    }
                                                                    value={
                                                                        option.value
                                                                    }
                                                                >
                                                                    {
                                                                        option.label
                                                                    }
                                                                </option>
                                                            ),
                                                        )}
                                                    </select>
                                                ) : (
                                                    <ConditionBadge
                                                        condition={
                                                            unit.condition
                                                        }
                                                    />
                                                )}
                                            </td>
                                            <td
                                                className={`${td} whitespace-nowrap`}
                                            >
                                                {formatDate(unit.received_on)}
                                            </td>
                                            <td
                                                className={`${td} text-muted-foreground`}
                                            >
                                                {unit.source ?? '—'}
                                            </td>
                                            {manage && (
                                                <td className={td}>
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        aria-label={`Hapus ${unit.code}`}
                                                        onClick={() =>
                                                            removeUnit(unit)
                                                        }
                                                    >
                                                        <Trash2 className="size-4 text-destructive" />
                                                    </Button>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Card>
            </div>
        </>
    );
}

LabItemPage.layout = {
    breadcrumbs: [
        { title: 'Lab Jurusan', href: '/lab/alat' },
        { title: 'Unit & Label Alat', href: '/lab/alat' },
    ],
};
