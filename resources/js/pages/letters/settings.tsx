import { Head, router, useForm } from '@inertiajs/react';
import { ImageUp, Trash2 } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import Letterhead from '@/components/letters/letterhead';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

type Props = {
    setting: {
        headmaster: string | null;
        signature_signer: string | null;
        letter_unit_code: string;
        signature_url: string | null;
        stamp_url: string | null;
        letterhead_name: string | null;
        letterhead_address: string | null;
        letterhead_legal: string | null;
        letterhead_image_url: string | null;
        logo_url: string | null;
        school_name: string;
    };
};

export default function LetterSettingsPage({ setting }: Props) {
    const form = useForm({
        signature_signer: setting.signature_signer ?? '',
        letter_unit_code: setting.letter_unit_code,
        letterhead_name: setting.letterhead_name ?? setting.school_name,
        letterhead_address: setting.letterhead_address ?? '',
        letterhead_legal: setting.letterhead_legal ?? '',
    });
    const kop = useForm<{ letterhead_image: File | null }>({
        letterhead_image: null,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.put('/letters/pengaturan', { preserveScroll: true });
    };

    return (
        <>
            <Head title="TTD, Stempel & Kop Surat" />
            <div className="space-y-6 p-4 md:p-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        TTD, Stempel & Kop Surat
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Atur kop surat, identitas pada nomor surat, serta gambar
                        tanda tangan dan stempel digital.
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Identitas surat</CardTitle>
                        <CardDescription>
                            Dipakai pada nomor surat otomatis dan pemilik TTD
                            digital.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form
                            onSubmit={submit}
                            className="grid gap-4 sm:grid-cols-2"
                        >
                            <div className="grid gap-2">
                                <Label htmlFor="unit-code">
                                    Identitas sekolah pada nomor surat
                                </Label>
                                <Input
                                    id="unit-code"
                                    value={form.data.letter_unit_code}
                                    onChange={(e) =>
                                        form.setData(
                                            'letter_unit_code',
                                            e.target.value,
                                        )
                                    }
                                    maxLength={80}
                                    required
                                />
                                <p className="text-xs text-muted-foreground">
                                    Contoh nomor: 007 / 400.3.5.02 /{' '}
                                    {form.data.letter_unit_code || '…'} / XII /
                                    2026
                                </p>
                                <InputError
                                    message={form.errors.letter_unit_code}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="signer">
                                    Pemilik TTD digital
                                </Label>
                                <Input
                                    id="signer"
                                    value={form.data.signature_signer}
                                    onChange={(e) =>
                                        form.setData(
                                            'signature_signer',
                                            e.target.value,
                                        )
                                    }
                                    placeholder={
                                        setting.headmaster ??
                                        'Nama kepala sekolah'
                                    }
                                    maxLength={255}
                                />
                                <p className="text-xs text-muted-foreground">
                                    TTD digital hanya bisa dibubuhkan pada surat
                                    yang penandatangannya bernama persis seperti
                                    ini.
                                </p>
                                <InputError
                                    message={form.errors.signature_signer}
                                />
                            </div>
                            <div className="grid gap-2 sm:col-span-2">
                                <Label htmlFor="kop-name">
                                    Nama pada kop (kop teks)
                                </Label>
                                <Input
                                    id="kop-name"
                                    value={form.data.letterhead_name}
                                    onChange={(e) =>
                                        form.setData(
                                            'letterhead_name',
                                            e.target.value,
                                        )
                                    }
                                    maxLength={255}
                                />
                            </div>
                            <div className="grid gap-2 sm:col-span-2">
                                <Label htmlFor="kop-address">
                                    Alamat pada kop
                                </Label>
                                <Input
                                    id="kop-address"
                                    value={form.data.letterhead_address}
                                    onChange={(e) =>
                                        form.setData(
                                            'letterhead_address',
                                            e.target.value,
                                        )
                                    }
                                    maxLength={500}
                                />
                            </div>
                            <div className="grid gap-2 sm:col-span-2">
                                <Label htmlFor="kop-legal">
                                    Akta / izin pendirian
                                </Label>
                                <Textarea
                                    id="kop-legal"
                                    rows={2}
                                    value={form.data.letterhead_legal}
                                    onChange={(e) =>
                                        form.setData(
                                            'letterhead_legal',
                                            e.target.value,
                                        )
                                    }
                                    maxLength={2000}
                                />
                            </div>
                            <div className="sm:col-span-2">
                                <Button disabled={form.processing}>
                                    Simpan
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Kop surat</CardTitle>
                        <CardDescription>
                            Pratinjau kop. Bila gambar kop diunggah, gambar itu
                            dipakai menggantikan kop teks.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="overflow-x-auto rounded-md border bg-white p-4 text-black">
                            <div className="min-w-[560px]">
                                <Letterhead
                                    logo={setting.logo_url}
                                    name={form.data.letterhead_name}
                                    address={form.data.letterhead_address}
                                    legal={form.data.letterhead_legal}
                                    image={setting.letterhead_image_url}
                                />
                            </div>
                        </div>
                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                kop.post('/letters/pengaturan/kop', {
                                    forceFormData: true,
                                    preserveScroll: true,
                                    onSuccess: () => kop.reset(),
                                });
                            }}
                            className="flex flex-wrap items-start gap-2"
                        >
                            <div className="min-w-0 flex-1">
                                <Input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    aria-label="Berkas gambar kop surat"
                                    onChange={(e) =>
                                        kop.setData(
                                            'letterhead_image',
                                            e.target.files?.[0] ?? null,
                                        )
                                    }
                                />
                                <InputError
                                    message={kop.errors.letterhead_image}
                                />
                            </div>
                            <Button
                                disabled={
                                    !kop.data.letterhead_image || kop.processing
                                }
                            >
                                <ImageUp className="size-4" />
                                Unggah gambar kop
                            </Button>
                            {setting.letterhead_image_url && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => {
                                        if (
                                            window.confirm(
                                                'Hapus gambar kop dan kembali memakai kop teks?',
                                            )
                                        ) {
                                            router.delete(
                                                '/letters/pengaturan/kop',
                                                { preserveScroll: true },
                                            );
                                        }
                                    }}
                                >
                                    <Trash2 className="size-4" />
                                    Pakai kop teks
                                </Button>
                            )}
                        </form>
                    </CardContent>
                </Card>

                <div className="grid gap-6 lg:grid-cols-2">
                    <ImageCard
                        kind="ttd"
                        title="Tanda tangan digital"
                        description="Unggah hasil pindai tanda tangan bertinta hitam/biru dengan latar transparan (PNG)."
                        url={setting.signature_url}
                    />
                    <ImageCard
                        kind="stempel"
                        title="Stempel digital"
                        description="Unggah stempel sekolah berlatar transparan (PNG). Stempel ditempel menimpa sisi kiri tanda tangan."
                        url={setting.stamp_url}
                    />
                </div>

                <p className="text-xs text-muted-foreground">
                    Mengganti atau menonaktifkan gambar hanya berlaku untuk
                    surat baru. Surat yang sudah dibuat tetap memakai gambar
                    saat surat itu dibuat. Setiap surat bertanda tangan digital
                    tercatat di log aktivitas dan bisa dicek keasliannya lewat
                    QR verifikasi.
                </p>
            </div>
        </>
    );
}

function ImageCard({
    kind,
    title,
    description,
    url,
}: {
    kind: 'ttd' | 'stempel';
    title: string;
    description: string;
    url: string | null;
}) {
    const form = useForm<{ image: File | null }>({ image: null });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(`/letters/pengaturan/${kind}`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    };

    const remove = () => {
        if (
            window.confirm(
                `Nonaktifkan ${title.toLocaleLowerCase('id-ID')} untuk surat baru?`,
            )
        ) {
            router.delete(`/letters/pengaturan/${kind}`, {
                preserveScroll: true,
            });
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex h-40 items-center justify-center rounded-md border border-dashed bg-white">
                    {url ? (
                        <img
                            src={url}
                            alt={title}
                            className="max-h-36 max-w-full object-contain"
                        />
                    ) : (
                        <span className="text-sm text-slate-500">
                            Belum ada gambar
                        </span>
                    )}
                </div>
                <form
                    onSubmit={submit}
                    className="flex flex-wrap items-start gap-2"
                >
                    <div className="min-w-0 flex-1">
                        <Input
                            type="file"
                            accept="image/png,image/webp"
                            aria-label={`Berkas ${title}`}
                            onChange={(e) =>
                                form.setData(
                                    'image',
                                    e.target.files?.[0] ?? null,
                                )
                            }
                        />
                        <InputError message={form.errors.image} />
                    </div>
                    <Button disabled={!form.data.image || form.processing}>
                        <ImageUp className="size-4" />
                        Unggah
                    </Button>
                    {url && (
                        <Button
                            type="button"
                            variant="outline"
                            onClick={remove}
                        >
                            <Trash2 className="size-4" />
                            Nonaktifkan
                        </Button>
                    )}
                </form>
            </CardContent>
        </Card>
    );
}

LetterSettingsPage.layout = {
    breadcrumbs: [
        { title: 'Surat Masuk & Keluar', href: '/letters' },
        { title: 'TTD, Stempel & Kop', href: '/letters/pengaturan' },
    ],
};
