import { Head, Link, useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { ArrowLeft, Ban, FileText, Percent, Plus } from 'lucide-react';
import {
    formatDate,
    invoiceStatusVariant,
    paymentStatusVariant,
    rupiah,
    today,
} from '@/components/finance/format';
import type { InvoiceStatus, PaymentRow } from '@/components/finance/format';
import PaymentReview from '@/components/finance/payment-review';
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
import { useCan } from '@/hooks/use-can';

type Invoice = {
    id: number;
    number: string;
    title: string;
    fee_type: string | null;
    student: { id: number; name: string; nis: string } | null;
    class_name: string | null;
    amount: number;
    discount: number;
    discount_reason: string | null;
    paid: number;
    remaining: number;
    due_date: string;
    status: InvoiceStatus;
    status_label: string;
    overdue: boolean;
    pending_count: number;
    cancelled_reason: string | null;
};

type Props = {
    invoice: Invoice;
    payments: PaymentRow[];
};

type DialogKind = 'pay' | 'edit' | 'cancel' | null;

const fieldError = (message: string | undefined) =>
    message ? (
        <p className="text-sm text-red-600 dark:text-red-400">{message}</p>
    ) : null;

function Footer({
    processing,
    onClose,
    submitLabel,
    destructive,
}: {
    processing: boolean;
    onClose: () => void;
    submitLabel: string;
    destructive?: boolean;
}) {
    return (
        <DialogFooter className="pt-2">
            <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={processing}
            >
                Batal
            </Button>
            <Button
                type="submit"
                variant={destructive ? 'destructive' : 'default'}
                disabled={processing}
            >
                {processing ? 'Menyimpan…' : submitLabel}
            </Button>
        </DialogFooter>
    );
}

function PayDialog({
    invoice,
    onClose,
}: {
    invoice: Invoice;
    onClose: () => void;
}) {
    const form = useForm({
        amount: String(invoice.remaining),
        method: 'tunai',
        paid_on: today(),
        payer_note: '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(`/keuangan/tagihan/${invoice.id}/pembayaran`, {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    return (
        <Dialog open onOpenChange={(next) => (!next ? onClose() : null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Catat pembayaran</DialogTitle>
                    <DialogDescription>
                        Untuk uang yang sudah diterima bendahara. Sisa tagihan{' '}
                        {rupiah(invoice.remaining)}.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="amount">Jumlah (Rp)</Label>
                            <Input
                                id="amount"
                                type="number"
                                min={1}
                                max={invoice.remaining}
                                value={form.data.amount}
                                onChange={(event) =>
                                    form.setData('amount', event.target.value)
                                }
                                required
                            />
                            {fieldError(form.errors.amount)}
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
                            {fieldError(form.errors.paid_on)}
                        </div>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="method">Metode</Label>
                        <select
                            id="method"
                            value={form.data.method}
                            onChange={(event) =>
                                form.setData('method', event.target.value)
                            }
                            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        >
                            <option value="tunai">Tunai</option>
                            <option value="transfer">
                                Transfer (sudah dicek di rekening)
                            </option>
                        </select>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="payer_note">Keterangan</Label>
                        <Input
                            id="payer_note"
                            value={form.data.payer_note}
                            onChange={(event) =>
                                form.setData('payer_note', event.target.value)
                            }
                            placeholder="Contoh: dibayar oleh ibu siswa"
                        />
                    </div>
                    <Footer
                        processing={form.processing}
                        onClose={onClose}
                        submitLabel="Simpan"
                    />
                </form>
            </DialogContent>
        </Dialog>
    );
}

function EditDialog({
    invoice,
    onClose,
}: {
    invoice: Invoice;
    onClose: () => void;
}) {
    const form = useForm({
        discount: String(invoice.discount),
        discount_reason: invoice.discount_reason ?? '',
        due_date: invoice.due_date,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.put(`/keuangan/tagihan/${invoice.id}`, {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    return (
        <Dialog open onOpenChange={(next) => (!next ? onClose() : null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Potongan & jatuh tempo</DialogTitle>
                    <DialogDescription>
                        Nominal {rupiah(invoice.amount)}, sudah dibayar{' '}
                        {rupiah(invoice.paid)}. Potongan tidak boleh melebihi
                        sisa yang belum dibayar.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="discount">Potongan (Rp)</Label>
                            <Input
                                id="discount"
                                type="number"
                                min={0}
                                value={form.data.discount}
                                onChange={(event) =>
                                    form.setData('discount', event.target.value)
                                }
                                required
                            />
                            {fieldError(form.errors.discount)}
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="due_date">Jatuh tempo</Label>
                            <Input
                                id="due_date"
                                type="date"
                                value={form.data.due_date}
                                onChange={(event) =>
                                    form.setData('due_date', event.target.value)
                                }
                                required
                            />
                            {fieldError(form.errors.due_date)}
                        </div>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="discount_reason">Alasan potongan</Label>
                        <Input
                            id="discount_reason"
                            value={form.data.discount_reason}
                            onChange={(event) =>
                                form.setData(
                                    'discount_reason',
                                    event.target.value,
                                )
                            }
                            placeholder="Contoh: beasiswa prestasi, saudara kandung"
                        />
                        {fieldError(form.errors.discount_reason)}
                    </div>
                    <Footer
                        processing={form.processing}
                        onClose={onClose}
                        submitLabel="Simpan"
                    />
                </form>
            </DialogContent>
        </Dialog>
    );
}

function CancelDialog({
    invoice,
    onClose,
}: {
    invoice: Invoice;
    onClose: () => void;
}) {
    const form = useForm({ reason: '' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(`/keuangan/tagihan/${invoice.id}/batalkan`, {
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    return (
        <Dialog open onOpenChange={(next) => (!next ? onClose() : null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Batalkan tagihan</DialogTitle>
                    <DialogDescription>
                        Tagihan {invoice.number} tidak lagi ditagihkan, tetapi
                        tetap tersimpan untuk riwayat.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-2">
                        <Label htmlFor="cancel-reason">Alasan</Label>
                        <Textarea
                            id="cancel-reason"
                            rows={3}
                            value={form.data.reason}
                            onChange={(event) =>
                                form.setData('reason', event.target.value)
                            }
                            placeholder="Contoh: siswa pindah sekolah"
                            required
                        />
                        {fieldError(form.errors.reason)}
                    </div>
                    <Footer
                        processing={form.processing}
                        onClose={onClose}
                        submitLabel="Batalkan tagihan"
                        destructive
                    />
                </form>
            </DialogContent>
        </Dialog>
    );
}

function Amount({
    label,
    value,
    hint,
}: {
    label: string;
    value: string;
    hint?: string | null;
}) {
    return (
        <div>
            <div className="text-xs text-muted-foreground">{label}</div>
            <div className="text-lg font-semibold tabular-nums">{value}</div>
            {hint && (
                <div className="text-xs text-muted-foreground">{hint}</div>
            )}
        </div>
    );
}

export default function InvoiceShow({ invoice, payments }: Props) {
    const can = useCan();
    const { errors } = usePage<{ errors: Record<string, string> }>().props;
    const [dialog, setDialog] = useState<DialogKind>(null);
    const open = invoice.status === 'belum' || invoice.status === 'sebagian';
    const cancellable =
        open &&
        !payments.some(
            (payment) =>
                payment.status === 'diterima' || payment.status === 'menunggu',
        );

    return (
        <>
            <Head title={`Tagihan ${invoice.number}`} />

            <div className="flex flex-col gap-4 p-4">
                <div>
                    <Button variant="ghost" size="sm" asChild>
                        <Link href="/keuangan/tagihan">
                            <ArrowLeft className="size-4" />
                            Kembali ke daftar tagihan
                        </Link>
                    </Button>
                </div>

                <Card>
                    <CardHeader className="flex flex-col gap-4 space-y-0 md:flex-row md:items-start md:justify-between">
                        <div>
                            <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                {invoice.number}
                            </div>
                            <CardTitle className="mt-1 text-xl">
                                {invoice.title}
                            </CardTitle>
                            <CardDescription>
                                {invoice.student?.name ?? '—'} · NIS{' '}
                                {invoice.student?.nis ?? '—'} ·{' '}
                                {invoice.class_name ?? 'Tanpa kelas'}
                            </CardDescription>
                            <div className="mt-2 flex flex-wrap gap-1">
                                <Badge
                                    variant={
                                        invoiceStatusVariant[invoice.status]
                                    }
                                >
                                    {invoice.status_label}
                                </Badge>
                                {invoice.overdue && (
                                    <Badge variant="destructive">
                                        Lewat jatuh tempo
                                    </Badge>
                                )}
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {open && can('payments.create') && (
                                <Button
                                    size="sm"
                                    onClick={() => setDialog('pay')}
                                >
                                    <Plus className="size-4" />
                                    Catat Pembayaran
                                </Button>
                            )}
                            {invoice.status !== 'batal' &&
                                can('invoices.update') && (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => setDialog('edit')}
                                    >
                                        <Percent className="size-4" />
                                        Potongan & Jatuh Tempo
                                    </Button>
                                )}
                            {cancellable && can('invoices.update') && (
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setDialog('cancel')}
                                >
                                    <Ban className="size-4" />
                                    Batalkan
                                </Button>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                        <Amount
                            label="Nominal"
                            value={rupiah(invoice.amount)}
                        />
                        <Amount
                            label="Potongan"
                            value={rupiah(invoice.discount)}
                            hint={invoice.discount_reason}
                        />
                        <Amount
                            label="Sudah dibayar"
                            value={rupiah(invoice.paid)}
                        />
                        <Amount
                            label="Sisa"
                            value={rupiah(invoice.remaining)}
                        />
                        <Amount
                            label="Jatuh tempo"
                            value={formatDate(invoice.due_date)}
                        />
                        {invoice.cancelled_reason && (
                            <p className="text-sm text-muted-foreground sm:col-span-2 lg:col-span-5">
                                Dibatalkan: {invoice.cancelled_reason}
                            </p>
                        )}
                        {errors.payment && (
                            <p className="text-sm text-red-600 sm:col-span-2 lg:col-span-5 dark:text-red-400">
                                {errors.payment}
                            </p>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Riwayat pembayaran</CardTitle>
                        <CardDescription>
                            Bukti transfer dari orang tua masuk dengan status
                            menunggu sampai diverifikasi.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                        {payments.length === 0 ? (
                            <p className="px-6 pb-6 text-sm text-muted-foreground">
                                Belum ada pembayaran.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead className="border-y bg-muted/40 text-left">
                                        <tr>
                                            <th className="px-3 py-2 font-medium">
                                                Tanggal
                                            </th>
                                            <th className="px-3 py-2 font-medium">
                                                Jumlah
                                            </th>
                                            <th className="px-3 py-2 font-medium">
                                                Metode
                                            </th>
                                            <th className="px-3 py-2 font-medium">
                                                Status
                                            </th>
                                            <th className="px-3 py-2 text-right font-medium">
                                                Aksi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {payments.map((payment) => (
                                            <tr
                                                key={payment.id}
                                                className="align-top"
                                            >
                                                <td className="px-3 py-2 whitespace-nowrap">
                                                    {formatDate(
                                                        payment.paid_on,
                                                    )}
                                                    <div className="text-xs text-muted-foreground">
                                                        {payment.submitted_by ??
                                                            '—'}
                                                    </div>
                                                </td>
                                                <td className="px-3 py-2 tabular-nums">
                                                    {rupiah(payment.amount)}
                                                    {payment.payer_note && (
                                                        <div className="text-xs text-muted-foreground">
                                                            {payment.payer_note}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-3 py-2 capitalize">
                                                    {payment.method}
                                                </td>
                                                <td className="px-3 py-2">
                                                    <Badge
                                                        variant={
                                                            paymentStatusVariant[
                                                                payment.status
                                                            ]
                                                        }
                                                    >
                                                        {payment.status_label}
                                                    </Badge>
                                                    {payment.receipt_number && (
                                                        <div className="mt-1 text-xs text-muted-foreground">
                                                            {
                                                                payment.receipt_number
                                                            }
                                                        </div>
                                                    )}
                                                    {payment.rejection_reason && (
                                                        <div className="mt-1 text-xs text-muted-foreground">
                                                            {
                                                                payment.rejection_reason
                                                            }
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-3 py-2">
                                                    <div className="flex flex-col items-end gap-1">
                                                        <div className="flex gap-1">
                                                            {payment.proof_url && (
                                                                <Button
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    asChild
                                                                >
                                                                    <a
                                                                        href={
                                                                            payment.proof_url
                                                                        }
                                                                        target="_blank"
                                                                        rel="noreferrer"
                                                                    >
                                                                        <FileText className="size-4" />
                                                                        Bukti
                                                                    </a>
                                                                </Button>
                                                            )}
                                                            {payment.receipt_url && (
                                                                <Button
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    asChild
                                                                >
                                                                    <Link
                                                                        href={
                                                                            payment.receipt_url
                                                                        }
                                                                    >
                                                                        Kwitansi
                                                                    </Link>
                                                                </Button>
                                                            )}
                                                        </div>
                                                        {payment.status ===
                                                            'menunggu' &&
                                                            can(
                                                                'payments.verify',
                                                            ) && (
                                                                <PaymentReview
                                                                    paymentId={
                                                                        payment.id
                                                                    }
                                                                    amount={
                                                                        payment.amount
                                                                    }
                                                                />
                                                            )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {dialog === 'pay' && (
                <PayDialog invoice={invoice} onClose={() => setDialog(null)} />
            )}
            {dialog === 'edit' && (
                <EditDialog invoice={invoice} onClose={() => setDialog(null)} />
            )}
            {dialog === 'cancel' && (
                <CancelDialog
                    invoice={invoice}
                    onClose={() => setDialog(null)}
                />
            )}
        </>
    );
}

InvoiceShow.layout = {
    breadcrumbs: [
        { title: 'Keuangan', href: '/keuangan/tagihan' },
        { title: 'Detail Tagihan', href: '#' },
    ],
};
