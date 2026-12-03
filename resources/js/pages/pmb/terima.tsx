import { Link } from '@inertiajs/react';
import {
    ArrowRight,
    Check,
    Copy,
    Download,
    ExternalLink,
    PartyPopper,
    Search,
} from 'lucide-react';
import QrCode from '@/components/pmb/qr-code';
import PublicShell from '@/components/pmb/public-shell';
import { Button } from '@/components/ui/button';
import { useClipboard } from '@/hooks/use-clipboard';
import { downloadQrCode } from '@/lib/qr';

type Props = {
    application: {
        registration_number: string;
        name: string;
        major: { id: number; code: string; name: string } | null;
    };
    proof_url: string;
};

export default function PmbSuccess({ application, proof_url }: Props) {
    const [copiedValue, copy] = useClipboard();
    const copied = copiedValue === application.registration_number;

    const shareText = encodeURIComponent(
        `Saya sudah mendaftar PMB dengan nomor ${application.registration_number} atas nama ${application.name}. Cek status: `,
    );

    return (
        <PublicShell title="Pendaftaran Berhasil">
            <section className="bg-[#f6f6f5] py-16 md:py-24">
                <div className="mx-auto w-full max-w-[720px] px-6">
                    <div className="rounded-xl border border-[#e5e5e5] bg-white p-8 text-center shadow-[0_18px_45px_rgba(0,0,0,0.05)] md:p-12">
                        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <PartyPopper className="size-7" />
                        </span>
                        <h1 className="mt-6 font-serif text-[28px] leading-[1.2] font-medium tracking-[-0.03em] md:text-[36px]">
                            Pendaftaran berhasil dikirim!
                        </h1>
                        <p className="mx-auto mt-4 max-w-[480px] text-[15px] leading-[1.8] text-[#555]">
                            Terima kasih, <strong>{application.name}</strong>.
                            Simpan nomor pendaftaran berikut untuk memantau
                            status verifikasi.
                        </p>

                        <div className="mt-8 rounded-lg border border-dashed border-primary/40 bg-primary/5 p-6">
                            <p className="text-[11px] font-bold tracking-[0.16em] text-[#666] uppercase">
                                Nomor Pendaftaran
                            </p>
                            <p className="mt-2 font-serif text-[30px] font-medium tracking-[0.02em] text-primary md:text-[38px]">
                                {application.registration_number}
                            </p>
                            {application.major && (
                                <p className="mt-2 text-[14px] text-[#555]">
                                    Jurusan: {application.major.name} (
                                    {application.major.code})
                                </p>
                            )}

                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="mt-4"
                                onClick={() =>
                                    void copy(application.registration_number)
                                }
                            >
                                {copied ? (
                                    <Check className="size-4" />
                                ) : (
                                    <Copy className="size-4" />
                                )}
                                {copied ? 'Tersalin' : 'Salin nomor'}
                            </Button>
                        </div>

                        <div className="mt-6 flex flex-col items-center gap-3 rounded-lg border border-[#eee] bg-[#fafafa] p-5">
                            <p className="text-[11px] font-bold tracking-[0.16em] text-[#666] uppercase">
                                Bukti Pendaftaran (Kode QR)
                            </p>
                            <QrCode value={proof_url} size={172} />
                            <p className="max-w-[380px] text-[12.5px] leading-[1.7] text-[#777]">
                                Tunjukkan atau pindai kode ini sebagai bukti
                                telah mendaftar online.
                            </p>
                            <div className="flex flex-wrap justify-center gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        void downloadQrCode(
                                            proof_url,
                                            `qr-${application.registration_number}.png`,
                                        )
                                    }
                                >
                                    <Download className="size-4" />
                                    Unduh QR
                                </Button>
                                <Button asChild variant="outline" size="sm">
                                    <a
                                        href={proof_url}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <ExternalLink className="size-4" />
                                        Buka / Cetak Bukti
                                    </a>
                                </Button>
                            </div>
                        </div>

                        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                            <Button asChild size="lg">
                                <Link href="/pmb/status">
                                    <Search className="size-4" />
                                    Cek Status Pendaftaran
                                </Link>
                            </Button>
                            <Button asChild size="lg" variant="outline">
                                <a
                                    href={`https://wa.me/?text=${shareText}`}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    Bagikan via WhatsApp
                                </a>
                            </Button>
                        </div>

                        <p className="mt-8 text-[13px] leading-[1.8] text-[#888]">
                            Panitia PMB akan memverifikasi berkasmu. Status
                            dapat berubah menjadi Diterima atau Tidak Diterima —
                            cek berkala memakai nomor pendaftaran dan nomor HP
                            yang kamu isikan.
                        </p>
                    </div>

                    <div className="mt-8 text-center">
                        <Link
                            href="/pmb"
                            className="inline-flex items-center gap-2 text-[14px] font-semibold text-primary transition hover:gap-3"
                        >
                            Kembali ke halaman PMB
                            <ArrowRight className="size-4" />
                        </Link>
                    </div>
                </div>
            </section>
        </PublicShell>
    );
}
