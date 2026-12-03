import { Head, useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { SchoolSetting } from '@/types';

export default function SchoolSettingsPage({
    setting,
}: {
    setting: SchoolSetting;
}) {
    const [selectedLetterheadPreview, setSelectedLetterheadPreview] = useState<
        string | null
    >(null);
    const form = useForm({
        school_name: setting.school_name,
        letterhead_name:
            setting.letterhead_name ?? 'SMK SWASTA AS SYIFA KISARAN',
        letterhead_address:
            setting.letterhead_address ??
            'Jln. SKB/Pendidikan No. 1 LK. IV, Kelurahan Kisaran Naga, Kecamatan Kisaran Timur',
        letterhead_legal:
            setting.letterhead_legal ??
            'Akte notaris Lila Meutia, SH Nomor: 09 Tanggal 26 Januari 2007 / Ny Junity Dame Purba, SH,\nSK Nomor: 01 Tanggal 01 September 2010, AHU – 1171.AH.01.04.Tahun 2011',
        npsn: setting.npsn ?? '',
        address: setting.address ?? '',
        city: setting.city ?? '',
        phone: setting.phone ?? '',
        email: setting.email ?? '',
        website: setting.website ?? '',
        headmaster: setting.headmaster ?? '',
    });
    const letterheadUpload = useForm<{ letterhead_image: File | null }>({
        letterhead_image: null,
    });

    useEffect(
        () => () => {
            if (selectedLetterheadPreview)
                URL.revokeObjectURL(selectedLetterheadPreview);
        },
        [selectedLetterheadPreview],
    );

    const update = (event: React.FormEvent) => {
        event.preventDefault();
        form.put('/settings/school', { preserveScroll: true });
    };

    const uploadLetterhead = () => {
        letterheadUpload.post('/settings/school/letterhead', {
            preserveScroll: true,
            onSuccess: () => {
                letterheadUpload.setData('letterhead_image', null);
                setSelectedLetterheadPreview(null);
            },
        });
    };

    const fields: {
        name: keyof typeof form.data;
        label: string;
        type?: string;
    }[] = [
        { name: 'school_name', label: 'Nama Sekolah' },
        { name: 'npsn', label: 'NPSN' },
        { name: 'city', label: 'Kota/Kabupaten' },
        { name: 'phone', label: 'Telepon' },
        { name: 'email', label: 'Email', type: 'email' },
        { name: 'website', label: 'Website' },
        { name: 'headmaster', label: 'Kepala Sekolah' },
    ];

    return (
        <>
            <Head title="Identitas Sekolah" />

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Identitas Sekolah"
                    description="Informasi dasar sekolah yang tampil di seluruh sistem."
                />

                <form onSubmit={update} className="space-y-6">
                    <div className="grid gap-2">
                        <Label htmlFor="school_name">Nama Sekolah</Label>
                        <Input
                            id="school_name"
                            value={form.data.school_name}
                            onChange={(e) =>
                                form.setData('school_name', e.target.value)
                            }
                            required
                        />
                        <InputError
                            className="mt-2"
                            message={form.errors.school_name}
                        />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="address">Alamat</Label>
                        <textarea
                            id="address"
                            rows={3}
                            value={form.data.address}
                            onChange={(e) =>
                                form.setData('address', e.target.value)
                            }
                            className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        />
                        <InputError
                            className="mt-2"
                            message={form.errors.address}
                        />
                    </div>

                    <section className="space-y-4 rounded-lg border p-4">
                        <div>
                            <h3 className="font-medium">Kop surat resmi</h3>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Unggah foto kop yang sudah jadi agar susunan
                                logo, tulisan, dan garis tetap sama saat
                                pratinjau dan dicetak.
                            </p>
                        </div>
                        <div className="space-y-3 rounded-md border bg-muted/20 p-3">
                            <Label htmlFor="letterhead_image">
                                Gambar kop surat (JPG, PNG, WebP; maksimal 5 MB)
                            </Label>
                            {(selectedLetterheadPreview ||
                                setting.letterhead_image_url) && (
                                <div className="rounded border bg-white p-2">
                                    <img
                                        src={
                                            selectedLetterheadPreview ||
                                            setting.letterhead_image_url ||
                                            ''
                                        }
                                        alt="Pratinjau kop surat"
                                        className="mx-auto max-h-32 w-full object-contain"
                                    />
                                </div>
                            )}
                            <Input
                                id="letterhead_image"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={(event) => {
                                    const file =
                                        event.target.files?.[0] ?? null;
                                    letterheadUpload.setData(
                                        'letterhead_image',
                                        file,
                                    );
                                    setSelectedLetterheadPreview(
                                        file ? URL.createObjectURL(file) : null,
                                    );
                                }}
                            />
                            <InputError
                                message={
                                    letterheadUpload.errors.letterhead_image
                                }
                            />
                            <Button
                                type="button"
                                variant="outline"
                                disabled={
                                    !letterheadUpload.data.letterhead_image ||
                                    letterheadUpload.processing
                                }
                                onClick={uploadLetterhead}
                            >
                                {letterheadUpload.processing
                                    ? 'Mengunggah…'
                                    : 'Simpan Gambar Kop'}
                            </Button>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="letterhead_name">
                                Nama sekolah pada kop
                            </Label>
                            <Input
                                id="letterhead_name"
                                value={form.data.letterhead_name}
                                onChange={(event) =>
                                    form.setData(
                                        'letterhead_name',
                                        event.target.value,
                                    )
                                }
                            />
                            <InputError message={form.errors.letterhead_name} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="letterhead_address">
                                Alamat pada kop
                            </Label>
                            <textarea
                                id="letterhead_address"
                                rows={2}
                                value={form.data.letterhead_address}
                                onChange={(event) =>
                                    form.setData(
                                        'letterhead_address',
                                        event.target.value,
                                    )
                                }
                                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                            />
                            <InputError
                                message={form.errors.letterhead_address}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="letterhead_legal">
                                Legalitas sekolah pada kop
                            </Label>
                            <textarea
                                id="letterhead_legal"
                                rows={3}
                                value={form.data.letterhead_legal}
                                onChange={(event) =>
                                    form.setData(
                                        'letterhead_legal',
                                        event.target.value,
                                    )
                                }
                                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                            />
                            <p className="text-xs text-muted-foreground">
                                Pisahkan baris dengan Enter; hasil cetak akan
                                mengikuti susunannya.
                            </p>
                            <InputError
                                message={form.errors.letterhead_legal}
                            />
                        </div>
                    </section>

                    <div className="grid gap-4 sm:grid-cols-2">
                        {fields.slice(1).map((field) => (
                            <div key={field.name} className="grid gap-2">
                                <Label htmlFor={field.name}>
                                    {field.label}
                                </Label>
                                <Input
                                    id={field.name}
                                    type={field.type ?? 'text'}
                                    value={form.data[field.name]}
                                    onChange={(e) =>
                                        form.setData(field.name, e.target.value)
                                    }
                                />
                                <InputError
                                    className="mt-2"
                                    message={form.errors[field.name]}
                                />
                            </div>
                        ))}
                    </div>

                    <div className="flex items-center gap-4">
                        <Button disabled={form.processing}>
                            {form.processing
                                ? 'Menyimpan…'
                                : 'Simpan Perubahan'}
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}

SchoolSettingsPage.layout = {
    breadcrumbs: [{ title: 'Identitas Sekolah', href: '/settings/school' }],
};
