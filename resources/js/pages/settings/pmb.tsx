import { Head, useForm } from '@inertiajs/react';
import { ExternalLink, ImagePlus, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getMajorCardPhoto } from '@/lib/pmb-major-photo';

type Setting = {
    pmb_open_date: string | null;
    pmb_close_date: string | null;
    pmb_quota: number | null;
    pmb_fee: number | null;
    pmb_requirements: string[] | null;
    pmb_contact_name: string | null;
    pmb_contact_phone: string | null;
    pmb_contact_email: string | null;
};

type MajorPhotoSetting = {
    id: number;
    code: string;
    name: string;
    pmb_image_url: string | null;
};

export default function PmbSettingsPage({
    setting,
    brochureUrl,
    majors,
}: {
    setting: Setting;
    brochureUrl: string | null;
    majors: MajorPhotoSetting[];
}) {
    const form = useForm({
        pmb_open_date: setting.pmb_open_date ?? '',
        pmb_close_date: setting.pmb_close_date ?? '',
        pmb_quota: setting.pmb_quota === null ? '' : String(setting.pmb_quota),
        pmb_fee: setting.pmb_fee === null ? '' : String(setting.pmb_fee),
        pmb_requirements_text: (setting.pmb_requirements ?? []).join('\n'),
        pmb_contact_name: setting.pmb_contact_name ?? '',
        pmb_contact_phone: setting.pmb_contact_phone ?? '',
        pmb_contact_email: setting.pmb_contact_email ?? '',
    });
    const brochureForm = useForm<{ brochure: File | null }>({ brochure: null });
    const [brochureInputKey, setBrochureInputKey] = useState(0);

    const update = (event: React.FormEvent) => {
        event.preventDefault();
        form.transform((data) => ({
            ...data,
            pmb_quota: data.pmb_quota === '' ? null : Number(data.pmb_quota),
            pmb_fee: data.pmb_fee === '' ? null : Number(data.pmb_fee),
        }));
        form.put('/settings/pmb', { preserveScroll: true });
    };

    const uploadBrochure = (event: React.FormEvent) => {
        event.preventDefault();
        brochureForm.post('/settings/pmb/brochure', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                brochureForm.reset();
                setBrochureInputKey((key) => key + 1);
            },
        });
    };

    return (
        <>
            <Head title="Informasi PMB" />
            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Informasi PMB"
                    description="Atur jadwal dan informasi penerimaan yang tampil di halaman pendaftaran dan brosur."
                />
                <form onSubmit={update} className="space-y-6">
                    <section className="space-y-4 rounded-lg border bg-card p-4 sm:p-6">
                        <div>
                            <h2 className="font-semibold">Jadwal dan biaya</h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Kosongkan tanggal agar pendaftaran tidak
                                dibatasi tanggal.
                            </p>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field
                                label="Tanggal mulai"
                                id="pmb_open_date"
                                error={form.errors.pmb_open_date}
                            >
                                <Input
                                    id="pmb_open_date"
                                    type="date"
                                    value={form.data.pmb_open_date}
                                    onChange={(event) =>
                                        form.setData(
                                            'pmb_open_date',
                                            event.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <Field
                                label="Tanggal penutupan"
                                id="pmb_close_date"
                                error={form.errors.pmb_close_date}
                            >
                                <Input
                                    id="pmb_close_date"
                                    type="date"
                                    value={form.data.pmb_close_date}
                                    onChange={(event) =>
                                        form.setData(
                                            'pmb_close_date',
                                            event.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <Field
                                label="Kuota siswa"
                                id="pmb_quota"
                                error={form.errors.pmb_quota}
                            >
                                <Input
                                    id="pmb_quota"
                                    type="number"
                                    min="0"
                                    inputMode="numeric"
                                    placeholder="Contoh: 120"
                                    value={form.data.pmb_quota}
                                    onChange={(event) =>
                                        form.setData(
                                            'pmb_quota',
                                            event.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <Field
                                label="Biaya pendaftaran (rupiah)"
                                id="pmb_fee"
                                error={form.errors.pmb_fee}
                            >
                                <Input
                                    id="pmb_fee"
                                    type="number"
                                    min="0"
                                    inputMode="numeric"
                                    placeholder="Kosongkan jika gratis"
                                    value={form.data.pmb_fee}
                                    onChange={(event) =>
                                        form.setData(
                                            'pmb_fee',
                                            event.target.value,
                                        )
                                    }
                                />
                            </Field>
                        </div>
                    </section>

                    <section className="space-y-4 rounded-lg border bg-card p-4 sm:p-6">
                        <div>
                            <h2 className="font-semibold">
                                Persyaratan dokumen
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Tulis satu persyaratan per baris. Formulir akan
                                tetap meminta dokumen wajib yang divalidasi
                                sistem.
                            </p>
                        </div>
                        <Field
                            label="Daftar persyaratan"
                            id="pmb_requirements_text"
                            error={form.errors.pmb_requirements_text}
                        >
                            <textarea
                                id="pmb_requirements_text"
                                rows={6}
                                value={form.data.pmb_requirements_text}
                                onChange={(event) =>
                                    form.setData(
                                        'pmb_requirements_text',
                                        event.target.value,
                                    )
                                }
                                placeholder={
                                    'Kartu Keluarga\nAkta kelahiran\nRapor terakhir'
                                }
                                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                            />
                        </Field>
                    </section>

                    <section className="space-y-4 rounded-lg border bg-card p-4 sm:p-6">
                        <div>
                            <h2 className="font-semibold">Kontak panitia</h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Kontak ini tampil pada halaman PMB dan brosur.
                            </p>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field
                                label="Nama kontak"
                                id="pmb_contact_name"
                                error={form.errors.pmb_contact_name}
                            >
                                <Input
                                    id="pmb_contact_name"
                                    value={form.data.pmb_contact_name}
                                    onChange={(event) =>
                                        form.setData(
                                            'pmb_contact_name',
                                            event.target.value,
                                        )
                                    }
                                    placeholder="Panitia PMB"
                                />
                            </Field>
                            <Field
                                label="Telepon / WhatsApp"
                                id="pmb_contact_phone"
                                error={form.errors.pmb_contact_phone}
                            >
                                <Input
                                    id="pmb_contact_phone"
                                    type="tel"
                                    inputMode="tel"
                                    value={form.data.pmb_contact_phone}
                                    onChange={(event) =>
                                        form.setData(
                                            'pmb_contact_phone',
                                            event.target.value,
                                        )
                                    }
                                />
                            </Field>
                            <Field
                                label="Email panitia"
                                id="pmb_contact_email"
                                error={form.errors.pmb_contact_email}
                            >
                                <Input
                                    id="pmb_contact_email"
                                    type="email"
                                    inputMode="email"
                                    value={form.data.pmb_contact_email}
                                    onChange={(event) =>
                                        form.setData(
                                            'pmb_contact_email',
                                            event.target.value,
                                        )
                                    }
                                />
                            </Field>
                        </div>
                    </section>

                    <Button
                        disabled={form.processing}
                        className="w-full sm:w-auto"
                    >
                        {form.processing
                            ? 'Menyimpan…'
                            : 'Simpan informasi PMB'}
                    </Button>
                </form>

                <section className="space-y-4 rounded-lg border bg-card p-4 sm:p-6">
                    <div>
                        <h2 className="font-semibold">Foto kartu jurusan</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Pilih foto latar untuk setiap kartu di halaman PMB.
                            Foto langsung dipakai setelah berhasil diunggah.
                            JPG, PNG, atau WebP, maksimal 5 MB.
                        </p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {majors.map((major) => (
                            <MajorPhotoCard key={major.id} major={major} />
                        ))}
                        {majors.length === 0 && (
                            <p className="text-sm text-muted-foreground">
                                Belum ada data jurusan untuk diatur.
                            </p>
                        )}
                    </div>
                </section>

                <section className="space-y-4 rounded-lg border bg-card p-4 sm:p-6">
                    <div>
                        <h2 className="font-semibold">Brosur siap cetak</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Unggah file final. Halaman publik /pmb/brosur akan
                            menampilkan file ini langsung, tanpa menyusun ulang
                            isi brosur.
                        </p>
                    </div>

                    {brochureUrl && (
                        <a
                            href={brochureUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline"
                        >
                            <ExternalLink className="size-4" />
                            Lihat file brosur saat ini
                        </a>
                    )}

                    <form
                        onSubmit={uploadBrochure}
                        className="grid gap-3 sm:max-w-xl"
                    >
                        <Field
                            label="File brosur (PDF, JPG, PNG, atau WebP; maksimal 20 MB)"
                            id="brochure"
                            error={brochureForm.errors.brochure}
                        >
                            <Input
                                key={brochureInputKey}
                                id="brochure"
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png,.webp"
                                onChange={(event) =>
                                    brochureForm.setData(
                                        'brochure',
                                        event.target.files?.[0] ?? null,
                                    )
                                }
                            />
                        </Field>
                        {brochureForm.data.brochure && (
                            <p className="text-sm text-muted-foreground">
                                File terpilih: {brochureForm.data.brochure.name}
                            </p>
                        )}
                        <Button
                            type="submit"
                            disabled={
                                brochureForm.processing ||
                                brochureForm.data.brochure === null
                            }
                            className="w-full sm:w-fit"
                        >
                            <Upload className="size-4" />
                            {brochureForm.processing
                                ? 'Mengunggah…'
                                : brochureUrl
                                  ? 'Ganti file brosur'
                                  : 'Unggah file brosur'}
                        </Button>
                    </form>
                </section>
            </div>
        </>
    );
}

function MajorPhotoCard({ major }: { major: MajorPhotoSetting }) {
    const form = useForm<{ major_id: number; photo: File | null }>({
        major_id: major.id,
        photo: null,
    });
    const [inputKey, setInputKey] = useState(0);
    const [previewUrl, setPreviewUrl] = useState<string | null>(() =>
        getMajorCardPhoto(major),
    );

    useEffect(() => {
        if (!form.data.photo) {
            setPreviewUrl(getMajorCardPhoto(major));
            return;
        }

        const localUrl = URL.createObjectURL(form.data.photo);
        setPreviewUrl(localUrl);

        return () => URL.revokeObjectURL(localUrl);
    }, [form.data.photo, major]);

    const upload = (event: React.FormEvent) => {
        event.preventDefault();
        form.post('/settings/pmb/major-photo', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                form.reset('photo');
                setInputKey((key) => key + 1);
            },
        });
    };

    const inputId = `major-photo-${major.id}`;

    return (
        <article className="flex min-w-0 flex-col overflow-hidden rounded-lg border bg-background">
            <div className="relative aspect-[16/9] overflow-hidden bg-muted">
                {previewUrl ? (
                    <img
                        src={previewUrl}
                        alt={`Pratinjau kartu jurusan ${major.name}`}
                        className="size-full object-cover"
                    />
                ) : (
                    <div className="flex size-full items-center justify-center text-muted-foreground">
                        <ImagePlus className="size-8" />
                    </div>
                )}
                {form.data.photo && (
                    <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-1 text-[11px] font-medium text-white">
                        Pratinjau foto baru
                    </span>
                )}
            </div>
            <form onSubmit={upload} className="grid content-start gap-3 p-4">
                <div>
                    <h3 className="font-semibold">{major.name}</h3>
                    <p className="text-xs text-muted-foreground">
                        {major.code} ·{' '}
                        {major.pmb_image_url
                            ? 'Foto khusus sedang digunakan'
                            : 'Foto bawaan sedang digunakan'}
                    </p>
                </div>
                <Field
                    label="Pilih foto (maks. 5 MB)"
                    id={inputId}
                    error={form.errors.photo}
                >
                    <Input
                        key={inputKey}
                        id={inputId}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={form.processing}
                        onChange={(event) =>
                            form.setData(
                                'photo',
                                event.target.files?.[0] ?? null,
                            )
                        }
                    />
                </Field>
                {form.data.photo && (
                    <p className="truncate text-xs text-muted-foreground">
                        Dipilih: {form.data.photo.name}
                    </p>
                )}
                <Button
                    type="submit"
                    disabled={form.processing || form.data.photo === null}
                    className="w-full sm:w-fit"
                >
                    <Upload className="size-4" />
                    {form.processing
                        ? 'Mengunggah…'
                        : major.pmb_image_url
                          ? 'Simpan foto kartu'
                          : 'Gunakan foto ini'}
                </Button>
            </form>
        </article>
    );
}

function Field({
    label,
    id,
    error,
    children,
}: {
    label: string;
    id: string;
    error?: string;
    children: React.ReactNode;
}) {
    return (
        <div className="grid min-w-0 gap-2">
            <Label htmlFor={id}>{label}</Label>
            {children}
            <InputError message={error} />
        </div>
    );
}

PmbSettingsPage.layout = {
    breadcrumbs: [{ title: 'Informasi PMB', href: '/settings/pmb' }],
};
