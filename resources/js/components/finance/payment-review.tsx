import { router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { rupiah } from '@/components/finance/format';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

/** Tombol terima/tolak untuk bukti transfer yang menunggu verifikasi. */
export default function PaymentReview({
    paymentId,
    amount,
}: {
    paymentId: number;
    amount: number;
}) {
    const [rejecting, setRejecting] = useState(false);
    const [accepting, setAccepting] = useState(false);
    const form = useForm({ reason: '' });

    const accept = () =>
        router.post(
            `/keuangan/pembayaran/${paymentId}/terima`,
            {},
            {
                preserveScroll: true,
                onStart: () => setAccepting(true),
                onFinish: () => setAccepting(false),
            },
        );

    const reject = (event: FormEvent) => {
        event.preventDefault();
        form.post(`/keuangan/pembayaran/${paymentId}/tolak`, {
            preserveScroll: true,
            onSuccess: () => setRejecting(false),
        });
    };

    return (
        <>
            <div className="flex justify-end gap-1">
                <Button size="sm" onClick={accept} disabled={accepting}>
                    <Check className="size-4" />
                    {accepting ? 'Menyimpan…' : 'Terima'}
                </Button>
                <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setRejecting(true)}
                >
                    <X className="size-4" />
                    Tolak
                </Button>
            </div>

            <Dialog
                open={rejecting}
                onOpenChange={(next) => (!next ? setRejecting(false) : null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Tolak bukti transfer</DialogTitle>
                        <DialogDescription>
                            Bukti transfer {rupiah(amount)} ditolak dan orang
                            tua diberi tahu alasannya agar bisa mengunggah
                            ulang.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={reject} className="space-y-4">
                        <div className="grid gap-2">
                            <Label htmlFor={`reason-${paymentId}`}>
                                Alasan
                            </Label>
                            <Textarea
                                id={`reason-${paymentId}`}
                                rows={3}
                                value={form.data.reason}
                                onChange={(event) =>
                                    form.setData('reason', event.target.value)
                                }
                                placeholder="Contoh: nominal pada bukti tidak sesuai"
                                required
                            />
                            {form.errors.reason && (
                                <p className="text-sm text-red-600 dark:text-red-400">
                                    {form.errors.reason}
                                </p>
                            )}
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setRejecting(false)}
                                disabled={form.processing}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                variant="destructive"
                                disabled={form.processing}
                            >
                                {form.processing ? 'Menyimpan…' : 'Tolak'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}
