import { Head, Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { CreditCard, Upload } from 'lucide-react';
import {
    formatDate,
    invoiceStatusVariant,
    paymentStatusVariant,
    rupiah,
    today,
} from '@/components/finance/format';
import type { InvoiceStatus, PaymentRow } from '@/components/finance/format';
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

type Child = { id: number; name: string; class_name: string | null };

type Invoice = {
    id: number;
    number: string;
    title: string;
    amount: number;
    discount: number;
    paid: number;
    remaining: number;
    pending: number;
    due_date: string;
    status: InvoiceStatus;
    status_label: string;
    overdue: boolean;
    payments: PaymentRow[];
    online: { amount: number; expires_at: string } | null;
};

type Props = {
    children: Child[];
    child: Child | null;
    online_enabled: boolean;
    outstanding: number;
    invoices: Invoice[];
};

const fieldError = (message: string | undefined) =>
    message ? (
        <p className="text-sm text-red-600 dark:text-red-400">{message}</p>
    ) : null;

function UploadDialog({
    invoice,
    onClose,
}: {
    invoice: Invoice;
    onClose: () => void;
}) {
    const payable = Math.max(0, invoice.remaining - invoice.pending);
    const form = useForm<{
        amount: string;
        paid_on: string;
        proof: File | null;
        payer_note: string;
    }>({
        amount: String(payable),
        paid_on: today(),
        proof: null,
        payer_note: '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(`/anak-saya/tagihan/${invoice.id}/bayar`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    return (
        <Dialog open onOpenChange={(next) => (!next ? onClose() : null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Kirim bukti transfer</DialogTitle>
                    <DialogDescription>
                        {invoice.title}. Sisa yang bisa dibayar{' '}
                        {rupiah(payable)}. Bendahara memeriksa bukti sebelum
                        tagihan berkurang.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="amount">
                                Jumlah ditransfer (Rp)
                            </Label>
                            <Input
                                id="amount"
                                type="number"
                                min={1}
                                max={payable}
                                value={form.data.amount}
                                onChange={(event) =>
                                    form.setData('amount', event.target.value)
                                }
                                required
                            />
                            {fieldError(form.errors.amount)}
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="paid_on">Tanggal transfer</Label>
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
                        <Label htmlFor="proof">Bukti transfer</Label>
                        <Input
                            id="proof"
                            type="file"
                            accept="image/jpeg,image/png,application/pdf"
                            onChange={(event) =>
                                form.setData(
                                    'proof',
                                    event.target.files?.[0] ?? null,
                                )
                            }
                            required
                        />
                        <p className="text-xs text-muted-foreground">
                            Foto atau PDF, paling besar 4 MB.
                        </p>
                        {fieldError(form.errors.proof)}
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="payer_note">
                            Catatan untuk bendahara
                        </Label>
                        <Input
                            id="payer_note"
                            value={form.data.payer_note}
                            onChange={(event) =>
                                form.setData('payer_note', event.target.value)
                            }
                            placeholder="Contoh: transfer dari rekening a.n. ayah"
                        />
                    </div>
                    <DialogFooter className="pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={form.processing}
                        >
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'Mengirim…' : 'Kirim'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function ParentInvoices({
    children,
    child,
    online_enabled,
    outstanding,
    invoices,
}: Props) {
    const [paying, setPaying] = useState<Invoice | null>(null);
    const [payingOnline, setPayingOnline] = useState<number | null>(null);
    const [onlineError, setOnlineError] = useState<{
        id: number;
        message: string;
    } | null>(null);

    const payOnline = (invoice: Invoice) =>
        router.post(
            `/anak-saya/tagihan/${invoice.id}/bayar-online`,
            {},
            {
                preserveScroll: true,
                onStart: () => {
                    setPayingOnline(invoice.id);
                    setOnlineError(null);
                },
                onFinish: () => setPayingOnline(null),
                onError: (errors) =>
                    setOnlineError({
                        id: invoice.id,
                        message:
                            errors.invoice ??
                            'Pembayaran online belum bisa dibuat.',
                    }),
            },
        );

    return (
        <>
            <Head title="Tagihan Anak" />

            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="flex flex-col gap-4 space-y-0 md:flex-row md:items-start md:justify-between">
                        <div>
                            <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                Tagihan Anak
                            </div>
                            <CardTitle className="mt-1 text-xl">
                                {child ? child.name : 'Belum ada anak tertaut'}
                            </CardTitle>
                            <CardDescription>
                                {child
                                    ? `${child.class_name ?? 'Tanpa kelas'} · Sisa tagihan ${rupiah(outstanding)}`
                                    : 'Hubungi operator sekolah untuk menautkan akun ke data anak.'}
                            </CardDescription>
                        </div>
                        {children.length > 1 && child && (
                            <FilterSelect
                                value={String(child.id)}
                                onChange={(value) =>
                                    router.get('/anak-saya/tagihan', {
                                        anak: value || undefined,
                                    })
                                }
                                options={children.map((item) => ({
                                    value: String(item.id),
                                    label: item.name,
                                }))}
                                placeholder="Pilih anak"
                            />
                        )}
                    </CardHeader>
                </Card>

                {child && invoices.length === 0 && (
                    <Card>
                        <CardContent className="pt-6 text-sm text-muted-foreground">
                            Tidak ada tagihan.
                        </CardContent>
                    </Card>
                )}

                {invoices.map((invoice) => {
                    const payable = invoice.remaining - invoice.pending;

                    return (
                        <Card key={invoice.id}>
                            <CardHeader className="flex flex-col gap-3 space-y-0 sm:flex-row sm:items-start sm:justify-between">
                                <div>
                                    <CardTitle>{invoice.title}</CardTitle>
                                    <CardDescription>
                                        {invoice.number} · Jatuh tempo{' '}
                                        <span
                                            className={
                                                invoice.overdue
                                                    ? 'font-medium text-red-600 dark:text-red-400'
                                                    : undefined
                                            }
                                        >
                                            {formatDate(invoice.due_date)}
                                        </span>
                                    </CardDescription>
                                    <div className="mt-2 flex flex-wrap gap-1">
                                        <Badge
                                            variant={
                                                invoiceStatusVariant[
                                                    invoice.status
                                                ]
                                            }
                                        >
                                            {invoice.status_label}
                                        </Badge>
                                        {invoice.pending > 0 && (
                                            <Badge variant="secondary">
                                                {rupiah(invoice.pending)}{' '}
                                                menunggu verifikasi
                                            </Badge>
                                        )}
                                        {invoice.online && (
                                            <Badge variant="outline">
                                                Bayar online{' '}
                                                {rupiah(invoice.online.amount)}{' '}
                                                sebelum{' '}
                                                {new Date(
                                                    invoice.online.expires_at.replace(
                                                        ' ',
                                                        'T',
                                                    ),
                                                ).toLocaleString('id-ID', {
                                                    day: 'numeric',
                                                    month: 'short',
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                            </Badge>
                                        )}
                                    </div>
                                    {onlineError?.id === invoice.id && (
                                        <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                                            {onlineError.message}
                                        </p>
                                    )}
                                </div>
                                <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                                    <div className="text-right">
                                        <div className="text-lg font-semibold tabular-nums">
                                            {rupiah(invoice.remaining)}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            sisa dari{' '}
                                            {rupiah(
                                                invoice.amount -
                                                    invoice.discount,
                                            )}
                                        </div>
                                    </div>
                                    {payable > 0 && (
                                        <div className="flex flex-wrap gap-2 sm:justify-end">
                                            {online_enabled && (
                                                <Button
                                                    size="sm"
                                                    disabled={
                                                        payingOnline ===
                                                        invoice.id
                                                    }
                                                    onClick={() =>
                                                        payOnline(invoice)
                                                    }
                                                >
                                                    <CreditCard className="size-4" />
                                                    {payingOnline === invoice.id
                                                        ? 'Membuka…'
                                                        : invoice.online
                                                          ? 'Lanjutkan bayar online'
                                                          : 'Bayar online'}
                                                </Button>
                                            )}
                                            <Button
                                                size="sm"
                                                variant={
                                                    online_enabled
                                                        ? 'outline'
                                                        : 'default'
                                                }
                                                onClick={() =>
                                                    setPaying(invoice)
                                                }
                                            >
                                                <Upload className="size-4" />
                                                Kirim bukti transfer
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </CardHeader>
                            {invoice.payments.length > 0 && (
                                <CardContent className="p-0">
                                    <ul className="divide-y border-t">
                                        {invoice.payments.map((payment) => (
                                            <li
                                                key={payment.id}
                                                className="flex flex-wrap items-center justify-between gap-2 px-6 py-2 text-sm"
                                            >
                                                <div>
                                                    <span className="tabular-nums">
                                                        {rupiah(payment.amount)}
                                                    </span>{' '}
                                                    <span className="text-muted-foreground capitalize">
                                                        · {payment.method} ·{' '}
                                                        {formatDate(
                                                            payment.paid_on,
                                                        )}
                                                    </span>
                                                    {payment.rejection_reason && (
                                                        <div className="text-xs text-red-600 dark:text-red-400">
                                                            Ditolak:{' '}
                                                            {
                                                                payment.rejection_reason
                                                            }
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Badge
                                                        variant={
                                                            paymentStatusVariant[
                                                                payment.status
                                                            ]
                                                        }
                                                    >
                                                        {payment.status_label}
                                                    </Badge>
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
                                            </li>
                                        ))}
                                    </ul>
                                </CardContent>
                            )}
                        </Card>
                    );
                })}
            </div>

            {paying && (
                <UploadDialog
                    invoice={paying}
                    onClose={() => setPaying(null)}
                />
            )}
        </>
    );
}

ParentInvoices.layout = {
    breadcrumbs: [
        { title: 'Anak Saya', href: '/anak-saya' },
        { title: 'Tagihan Anak', href: '/anak-saya/tagihan' },
    ],
};
