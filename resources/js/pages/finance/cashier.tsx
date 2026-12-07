import { Head, Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { ArrowLeft, HandCoins, Printer, Search } from 'lucide-react';
import { formatDate, rupiah, today } from '@/components/finance/format';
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

type Result = {
    id: number;
    name: string;
    nis: string;
    class_name: string | null;
    status: string;
    outstanding: number;
};

type OpenInvoice = {
    id: number;
    number: string;
    title: string;
    due_date: string;
    overdue: boolean;
    remaining: number;
    pending: number;
};

type Props = {
    search: string;
    results: Result[];
    student: {
        id: number;
        name: string;
        nis: string;
        class_name: string | null;
        status: string;
    } | null;
    invoices: OpenInvoice[];
    history: {
        id: number;
        number: string;
        title: string | null;
        amount: number;
        method: string;
        paid_on: string;
    }[];
};

const selectClass =
    'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

const th = 'px-3 py-2 font-medium';
const td = 'px-3 py-2';

function PaymentForm({
    student,
    invoices,
}: {
    student: NonNullable<Props['student']>;
    invoices: OpenInvoice[];
}) {
    const [amounts, setAmounts] = useState<Record<number, string>>({});
    const [checked, setChecked] = useState<number[]>([]);
    const form = useForm({
        method: 'tunai',
        paid_on: today(),
        payer_note: '',
    });

    const items = invoices
        .filter((invoice) => checked.includes(invoice.id))
        .map((invoice) => ({
            invoice_id: invoice.id,
            amount: Number(amounts[invoice.id] ?? invoice.remaining) || 0,
        }));
    const total = items.reduce((sum, item) => sum + item.amount, 0);
    const errors = form.errors as Record<string, string | undefined>;

    const toggle = (invoice: OpenInvoice, next: boolean) =>
        setChecked((current) =>
            next
                ? [...current, invoice.id]
                : current.filter((id) => id !== invoice.id),
        );

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.transform((data) => ({ ...data, items }));
        form.post(`/keuangan/kasir/${student.id}`);
    };

    if (invoices.length === 0) {
        return (
            <p className="px-6 pb-6 text-sm text-muted-foreground">
                Tidak ada tagihan yang belum lunas.
            </p>
        );
    }

    return (
        <form onSubmit={submit}>
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead className="border-y bg-muted/40 text-left">
                        <tr>
                            <th className={`${th} w-10`}>
                                <Checkbox
                                    aria-label="Pilih semua tagihan"
                                    checked={checked.length === invoices.length}
                                    onCheckedChange={(next) =>
                                        setChecked(
                                            next === true
                                                ? invoices.map(
                                                      (invoice) => invoice.id,
                                                  )
                                                : [],
                                        )
                                    }
                                />
                            </th>
                            <th className={th}>Tagihan</th>
                            <th className={th}>Jatuh tempo</th>
                            <th className={`${th} text-right`}>Sisa</th>
                            <th className={`${th} w-44`}>Dibayar (Rp)</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {invoices.map((invoice, index) => {
                            const isChecked = checked.includes(invoice.id);
                            const itemIndex = items.findIndex(
                                (item) => item.invoice_id === invoice.id,
                            );
                            const error =
                                itemIndex >= 0
                                    ? errors[`items.${itemIndex}.amount`]
                                    : undefined;

                            return (
                                <tr key={invoice.id}>
                                    <td className={td}>
                                        <Checkbox
                                            aria-label={`Pilih ${invoice.title}`}
                                            checked={isChecked}
                                            onCheckedChange={(next) =>
                                                toggle(invoice, next === true)
                                            }
                                        />
                                    </td>
                                    <td className={td}>
                                        <div className="font-medium">
                                            {invoice.title}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {invoice.number}
                                            {invoice.pending > 0 &&
                                                ` · ${rupiah(invoice.pending)} menunggu verifikasi`}
                                        </div>
                                    </td>
                                    <td
                                        className={`${td} whitespace-nowrap ${invoice.overdue ? 'font-medium text-red-600 dark:text-red-400' : ''}`}
                                    >
                                        {formatDate(invoice.due_date)}
                                    </td>
                                    <td
                                        className={`${td} text-right tabular-nums`}
                                    >
                                        {rupiah(invoice.remaining)}
                                    </td>
                                    <td className={td}>
                                        <Input
                                            id={`amount-${index}`}
                                            type="number"
                                            min={1}
                                            max={invoice.remaining}
                                            disabled={!isChecked}
                                            value={
                                                amounts[invoice.id] ??
                                                String(invoice.remaining)
                                            }
                                            onChange={(event) =>
                                                setAmounts((current) => ({
                                                    ...current,
                                                    [invoice.id]:
                                                        event.target.value,
                                                }))
                                            }
                                            aria-label={`Jumlah dibayar untuk ${invoice.title}`}
                                        />
                                        {error && (
                                            <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                                                {error}
                                            </p>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <div className="grid gap-4 border-t px-6 pt-4 sm:grid-cols-3">
                <div className="grid gap-2">
                    <Label htmlFor="method">Metode</Label>
                    <select
                        id="method"
                        value={form.data.method}
                        onChange={(event) =>
                            form.setData('method', event.target.value)
                        }
                        className={selectClass}
                    >
                        <option value="tunai">Tunai</option>
                        <option value="transfer">Transfer (sudah dicek)</option>
                    </select>
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="paid_on">Tanggal bayar</Label>
                    <Input
                        id="paid_on"
                        type="date"
                        max={today()}
                        value={form.data.paid_on}
                        onChange={(event) =>
                            form.setData('paid_on', event.target.value)
                        }
                        required
                    />
                    {errors.paid_on && (
                        <p className="text-sm text-red-600 dark:text-red-400">
                            {errors.paid_on}
                        </p>
                    )}
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="payer_note">Catatan</Label>
                    <Input
                        id="payer_note"
                        value={form.data.payer_note}
                        onChange={(event) =>
                            form.setData('payer_note', event.target.value)
                        }
                        placeholder="Contoh: dibayar oleh ibu"
                    />
                </div>
            </div>

            {errors.items && (
                <p className="px-6 pt-3 text-sm text-red-600 dark:text-red-400">
                    {errors.items}
                </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                <div>
                    <div className="text-xs text-muted-foreground">
                        Total dibayar ({items.length} tagihan)
                    </div>
                    <div className="text-xl font-semibold tabular-nums">
                        {rupiah(total)}
                    </div>
                </div>
                <Button
                    type="submit"
                    disabled={
                        form.processing || items.length === 0 || total <= 0
                    }
                >
                    <HandCoins className="size-4" />
                    {form.processing ? 'Menyimpan…' : 'Simpan & cetak kwitansi'}
                </Button>
            </div>
        </form>
    );
}

export default function Cashier({
    search,
    results,
    student,
    invoices,
    history,
}: Props) {
    const [term, setTerm] = useState(search);

    const find = (event: FormEvent) => {
        event.preventDefault();
        router.get(
            '/keuangan/kasir',
            { cari: term.trim() || undefined },
            { preserveState: true, replace: true },
        );
    };

    return (
        <>
            <Head title="Kasir & Kwitansi" />

            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="flex flex-col gap-4 space-y-0 md:flex-row md:items-end md:justify-between">
                        <div>
                            <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                Keuangan
                            </div>
                            <CardTitle className="mt-1 text-xl">
                                Kasir & Kwitansi
                            </CardTitle>
                            <CardDescription>
                                Cari siswa, pilih tagihan yang dibayar, lalu
                                cetak satu kwitansi untuk semuanya.
                            </CardDescription>
                        </div>
                        {student ? (
                            <Button variant="outline" asChild>
                                <Link href="/keuangan/kasir">
                                    <ArrowLeft className="size-4" />
                                    Cari siswa lain
                                </Link>
                            </Button>
                        ) : (
                            <form onSubmit={find} className="flex gap-2">
                                <Input
                                    value={term}
                                    onChange={(event) =>
                                        setTerm(event.target.value)
                                    }
                                    placeholder="Nama, NIS, atau NISN…"
                                    className="w-64"
                                    aria-label="Cari siswa"
                                    autoFocus
                                />
                                <Button type="submit">
                                    <Search className="size-4" />
                                    Cari
                                </Button>
                            </form>
                        )}
                    </CardHeader>
                </Card>

                {!student && search !== '' && (
                    <Card>
                        <CardContent className="p-0">
                            {results.length === 0 ? (
                                <p className="p-6 text-sm text-muted-foreground">
                                    Tidak ada siswa yang cocok dengan “{search}
                                    ”.
                                </p>
                            ) : (
                                <ul className="divide-y">
                                    {results.map((result) => (
                                        <li key={result.id}>
                                            <Link
                                                href={`/keuangan/kasir?siswa=${result.id}`}
                                                className="flex flex-wrap items-center justify-between gap-2 px-6 py-3 hover:bg-muted/50"
                                            >
                                                <div>
                                                    <div className="font-medium">
                                                        {result.name}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {result.class_name ??
                                                            'Tanpa kelas'}{' '}
                                                        · {result.nis}
                                                        {result.status !==
                                                            'aktif' &&
                                                            ` · ${result.status}`}
                                                    </div>
                                                </div>
                                                {result.outstanding > 0 ? (
                                                    <span className="text-sm font-medium tabular-nums">
                                                        Sisa{' '}
                                                        {rupiah(
                                                            result.outstanding,
                                                        )}
                                                    </span>
                                                ) : (
                                                    <Badge variant="secondary">
                                                        Tidak ada tagihan
                                                    </Badge>
                                                )}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </CardContent>
                    </Card>
                )}

                {student && (
                    <>
                        <Card>
                            <CardHeader>
                                <CardTitle>{student.name}</CardTitle>
                                <CardDescription>
                                    {student.class_name ?? 'Tanpa kelas'} · NIS{' '}
                                    {student.nis}
                                    {student.status !== 'aktif' &&
                                        ` · ${student.status}`}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-0">
                                <PaymentForm
                                    key={student.id}
                                    student={student}
                                    invoices={invoices}
                                />
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Kwitansi terakhir</CardTitle>
                                <CardDescription>
                                    10 pembayaran terakhir yang sudah diterima.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-0">
                                {history.length === 0 ? (
                                    <p className="px-6 pb-6 text-sm text-muted-foreground">
                                        Belum ada pembayaran.
                                    </p>
                                ) : (
                                    <ul className="divide-y border-t">
                                        {history.map((payment) => (
                                            <li
                                                key={payment.id}
                                                className="flex flex-wrap items-center justify-between gap-2 px-6 py-2 text-sm"
                                            >
                                                <div>
                                                    <div className="font-medium">
                                                        {payment.title ?? '—'}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground capitalize">
                                                        {payment.number} ·{' '}
                                                        {payment.method} ·{' '}
                                                        {formatDate(
                                                            payment.paid_on,
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span className="tabular-nums">
                                                        {rupiah(payment.amount)}
                                                    </span>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        asChild
                                                    >
                                                        <Link
                                                            href={`/kwitansi/${payment.id}`}
                                                        >
                                                            <Printer className="size-4" />
                                                            Kwitansi
                                                        </Link>
                                                    </Button>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </CardContent>
                        </Card>
                    </>
                )}
            </div>
        </>
    );
}

Cashier.layout = {
    breadcrumbs: [
        { title: 'Keuangan', href: '/keuangan/tagihan' },
        { title: 'Kasir & Kwitansi', href: '/keuangan/kasir' },
    ],
};
