export const rupiah = (value: number) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value);

export const formatDate = (value: string | null | undefined) =>
    value
        ? new Date(value).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
          })
        : '—';

export const today = () => new Date().toISOString().slice(0, 10);

export type InvoiceStatus = 'belum' | 'sebagian' | 'lunas' | 'batal';

export const invoiceStatusVariant: Record<
    InvoiceStatus,
    'outline' | 'secondary' | 'default' | 'destructive'
> = {
    belum: 'outline',
    sebagian: 'secondary',
    lunas: 'default',
    batal: 'destructive',
};

export type PaymentRow = {
    id: number;
    amount: number;
    method: 'tunai' | 'transfer' | 'online';
    paid_on: string;
    status: 'menunggu' | 'diterima' | 'ditolak';
    status_label: string;
    receipt_number: string | null;
    payer_note: string | null;
    rejection_reason: string | null;
    submitted_by: string | null;
    verified_by: string | null;
    verified_at: string | null;
    created_at: string | null;
    proof_url: string | null;
    receipt_url: string | null;
};

export const paymentStatusVariant: Record<
    PaymentRow['status'],
    'outline' | 'default' | 'destructive'
> = {
    menunggu: 'outline',
    diterima: 'default',
    ditolak: 'destructive',
};
