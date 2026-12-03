import { useForm } from '@inertiajs/react';
import {
    AlertCircle,
    CheckCircle2,
    Clock,
    Download,
    ExternalLink,
    Search,
    XCircle,
} from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import QrCode from '@/components/pmb/qr-code';
import PublicShell from '@/components/pmb/public-shell';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { downloadQrCode } from '@/lib/qr';
import type { PmbStatus, PmbStatusResult } from '@/types';

type Props = {
    result: PmbStatusResult | null;
    query: { registration_number: string };
    error: string | null;
};

const inputClass =
    'flex h-10 w-full rounded-md border border-[#d9d9d9] bg-white px-3 text-[15px] text-[#171717] shadow-xs transition outline-none focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20';

const statusMeta: Record<
    PmbStatus,
    { label: string; badge: string; icon: ReactNode; note: string }
> = {
    pending: {
        label: 'Menunggu Verifikasi',
        badge: 'bg-amber-100 text-amber-800',
        icon: <Clock className="size-5" />,
        note: 'Berkasmu sudah diterima. Panitia sedang memeriksa kelengkapan dokumen.',
    },
    diterima: {
        label: 'Diterima',
        badge: 'bg-emerald-100 text-emerald-800',
        icon: <CheckCircle2 className="size-5" />,
        note: 'Selamat! Kamu dinyatakan diterima. Silakan hubungi panitia untuk langkah daftar ulang.',
    },
    ditolak: {
        label: 'Tidak Diterima',
        badge: 'bg-red-100 text-red-700',
        icon: <XCircle className="size-5" />,
        note: 'Pendaftaran belum dapat diterima. Silakan baca catatan panitia di bawah.',
    },
};

function formatDate(value: string | null): string {
    if (!value) {
        return '—';
    }

    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(value));
}

export default function PmbStatusPage({ result, query, error }: Props) {
    const form = useForm({
        registration_number: query.registration_number,
        phone: '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post('/pmb/status', { preserveScroll: true });
    };

    const meta = result ? statusMeta[result.status] : null;

    return (
        <PublicShell title="Cek Status Pendaftaran" active="status">
            <section className="bg-[#f6f6f5] py-16 md:py-20">
                <div className="mx-auto w-full max-w-[760px] px-6">
                    <div className="text-center">
                        <p className="text-[11px] font-bold tracking-[0.14em] text-[#303030] uppercase">
                            Cek Status
                        </p>
                        <h1 className="mt-4 font-serif text-[30px] leading-[1.18] font-medium tracking-[-0.03em] text-balance md:text-[42px]">
                            Pantau status pendaftaranmu
                        </h1>
                        <p className="mx-auto mt-4 max-w-[560px] text-[15px] leading-[1.8] text-[#555]">
                            Masukkan nomor pendaftaran dan nomor HP yang kamu
                            gunakan saat mendaftar.
                        </p>
                    </div>

                    <form
                        onSubmit={submit}
                        className="mt-10 space-y-5 rounded-xl border border-[#e5e5e5] bg-white p-6 shadow-[0_18px_45px_rgba(0,0,0,0.05)] md:p-8"
                    >
                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="registration_number"
                                className="text-[13px] font-semibold"
                            >
                                Nomor Pendaftaran
                                <span className="text-red-500"> *</span>
                            </Label>
                            <input
                                id="registration_number"
                                className={inputClass}
                                value={form.data.registration_number}
                                onChange={(e) =>
                                    form.setData(
                                        'registration_number',
                                        e.target.value,
                                    )
                                }
                                placeholder="Contoh: PMB-2026-0001"
                            />
                            {form.errors.registration_number && (
                                <p className="text-[13px] text-red-600">
                                    {form.errors.registration_number}
                                </p>
                            )}
                        </div>

                        <div className="grid gap-1.5">
                            <Label
                                htmlFor="phone"
                                className="text-[13px] font-semibold"
                            >
                                No. HP / WhatsApp
                                <span className="text-red-500"> *</span>
                            </Label>
                            <input
                                id="phone"
                                className={inputClass}
                                value={form.data.phone}
                                onChange={(e) =>
                                    form.setData('phone', e.target.value)
                                }
                                placeholder="08xxxxxxxxxx"
                            />
                            {form.errors.phone && (
                                <p className="text-[13px] text-red-600">
                                    {form.errors.phone}
                                </p>
                            )}
                        </div>

                        <Button
                            type="submit"
                            size="lg"
                            disabled={form.processing}
                            className="w-full"
                        >
                            <Search className="size-4" />
                            {form.processing ? 'Mencari…' : 'Cek Status'}
                        </Button>
                    </form>

                    {error && (
                        <div className="mt-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
                            <AlertCircle className="mt-0.5 size-5 shrink-0" />
                            <p className="text-[14px] leading-[1.7]">{error}</p>
                        </div>
                    )}

                    {result && meta && (
                        <div className="mt-8 overflow-hidden rounded-xl border border-[#e5e5e5] bg-white">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee] p-6">
                                <div>
                                    <p className="text-[11px] tracking-[0.14em] text-[#999] uppercase">
                                        {result.registration_number}
                                    </p>
                                    <p className="mt-1 text-[19px] font-semibold">
                                        {result.name}
                                    </p>
                                    <p className="text-[14px] text-[#666]">
                                        {result.major
                                            ? `${result.major.name} (${result.major.code})`
                                            : 'Jurusan belum ditentukan'}
                                    </p>
                                </div>
                                <span
                                    className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold ${meta.badge}`}
                                >
                                    {meta.icon}
                                    {meta.label}
                                </span>
                            </div>

                            <div className="space-y-4 p-6">
                                <p className="text-[14px] leading-[1.8] text-[#444]">
                                    {meta.note}
                                </p>

                                {result.review_note && (
                                    <div className="rounded-md border border-[#eee] bg-[#fafafa] p-4">
                                        <p className="text-[11px] font-bold tracking-[0.14em] text-[#999] uppercase">
                                            Catatan Panitia
                                        </p>
                                        <p className="mt-2 text-[14px] leading-[1.8] text-[#333]">
                                            {result.review_note}
                                        </p>
                                    </div>
                                )}

                                <dl className="grid gap-4 border-t border-[#eee] pt-4 text-[14px] sm:grid-cols-2">
                                    <div>
                                        <dt className="text-[#999]">
                                            Waktu pendaftaran
                                        </dt>
                                        <dd className="mt-1 font-medium">
                                            {formatDate(result.submitted_at)}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-[#999]">
                                            Waktu verifikasi
                                        </dt>
                                        <dd className="mt-1 font-medium">
                                            {formatDate(result.reviewed_at)}
                                        </dd>
                                    </div>
                                </dl>

                                <div className="flex flex-col items-center gap-3 border-t border-[#eee] pt-5 sm:flex-row sm:items-start">
                                    <div className="shrink-0 border border-[#eee] p-2">
                                        <QrCode
                                            value={result.proof_url}
                                            size={132}
                                        />
                                    </div>
                                    <div className="text-center sm:text-left">
                                        <p className="text-[13px] font-semibold">
                                            Bukti Pendaftaran Online
                                        </p>
                                        <p className="mt-1 text-[13px] leading-[1.7] text-[#666]">
                                            Kode QR ini menjadi bukti bahwa kamu
                                            telah mendaftar online. Panitia
                                            dapat memindainya untuk verifikasi.
                                        </p>
                                        <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    void downloadQrCode(
                                                        result.proof_url,
                                                        `qr-${result.registration_number}.png`,
                                                    )
                                                }
                                            >
                                                <Download className="size-4" />
                                                Unduh QR
                                            </Button>
                                            <Button
                                                asChild
                                                variant="outline"
                                                size="sm"
                                            >
                                                <a
                                                    href={result.proof_url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                >
                                                    <ExternalLink className="size-4" />
                                                    Buka / Cetak Bukti
                                                </a>
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </section>
        </PublicShell>
    );
}
