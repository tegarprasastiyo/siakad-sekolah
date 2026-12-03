import { Head, Link, router } from '@inertiajs/react';
import {
    Check,
    ImageOff,
    Images,
    Loader2,
    Sparkles,
    Trash2,
    Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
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
import type { SchoolSetting } from '@/types';

type SlotGroup = {
    title: string;
    description: string;
    slots: SlotDef[];
};

type SlotDef = {
    key: string;
    label: string;
    hint: string;
};

const GROUPS: SlotGroup[] = [
    {
        title: 'Hero Slider',
        description:
            'Gambar besar di bagian atas beranda yang berganti otomatis setiap 6 detik. Isi 2 atau lebih slide untuk muncul titik navigasi.',
        slots: [
            {
                key: 'hero_slide_1',
                label: 'Slide 1',
                hint: 'Muncul pertama saat halaman dibuka.',
            },
            {
                key: 'hero_slide_2',
                label: 'Slide 2',
                hint: 'Ganti otomatis dari Slide 1.',
            },
            {
                key: 'hero_slide_3',
                label: 'Slide 3',
                hint: 'Opsional.',
            },
            {
                key: 'hero_slide_4',
                label: 'Slide 4',
                hint: 'Opsional.',
            },
        ],
    },
    {
        title: 'Seksi & Cerita',
        description:
            'Gambar samping pada seksi Akademik, Profil, Alumni, dan Kemitraan industri.',
        slots: [
            {
                key: 'akademik',
                label: 'Akademik',
                hint: 'Gambar samping seksi Akademik.',
            },
            {
                key: 'profil',
                label: 'Profil sekolah',
                hint: 'Gambar samping seksi Profil sekolah.',
            },
            {
                key: 'kegiatan',
                label: 'Kegiatan',
                hint: 'Gambar samping seksi Kegiatan sekolah.',
            },
            {
                key: 'alumni',
                label: 'Alumni & dunia kerja',
                hint: 'Gambar samping seksi Alumni.',
            },
            {
                key: 'industri',
                label: 'Kemitraan industri',
                hint: 'Gambar samping seksi Kemitraan industri.',
            },
        ],
    },
    {
        title: 'Sistem Terpadu',
        description: 'Kartu bergambar pada seksi Sistem informasi terpadu.',
        slots: [
            {
                key: 'sistem_1',
                label: 'Sistem — Akademik',
                hint: 'Kartu pertama (Akademik).',
            },
            {
                key: 'sistem_2',
                label: 'Sistem — Presensi & Jurnal',
                hint: 'Kartu kedua (Presensi & Jurnal).',
            },
            {
                key: 'sistem_3',
                label: 'Sistem — Komunikasi',
                hint: 'Kartu ketiga (Komunikasi).',
            },
        ],
    },
    {
        title: 'Berita',
        description:
            'Dipakai untuk kartu contoh saat belum ada berita terbit. Sampul berita terbit dikelola dari menu Berita.',
        slots: [
            {
                key: 'berita_1',
                label: 'Berita 1',
                hint: 'Kartu berita pertama.',
            },
            {
                key: 'berita_2',
                label: 'Berita 2',
                hint: 'Kartu berita kedua.',
            },
            {
                key: 'berita_3',
                label: 'Berita 3',
                hint: 'Kartu berita ketiga.',
            },
        ],
    },
];

const ENDPOINT = '/settings/website-media';

const maxMbFor = (key: string) => (key.startsWith('hero_slide_') ? 10 : 3);

export default function WebsiteMediaPage({
    setting,
}: {
    setting: SchoolSetting;
}) {
    const urls = setting.landing_media_urls ?? {};
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [busy, setBusy] = useState<Record<string, boolean>>({});
    const [previews, setPreviews] = useState<Record<string, string>>({});
    const [activeGroup, setActiveGroup] = useState('Semua');
    const previewsRef = useRef(previews);

    previewsRef.current = previews;

    useEffect(() => {
        return () => {
            Object.values(previewsRef.current).forEach((url) =>
                URL.revokeObjectURL(url),
            );
        };
    }, []);

    const activeErrors = Object.values(errors).filter(Boolean);

    const allSlots = GROUPS.flatMap((group) =>
        group.slots.map((slot) => ({ ...slot, group: group.title })),
    );
    const uploadedSlots = allSlots
        .map((slot) => ({
            ...slot,
            url: previews[slot.key] ?? urls[slot.key] ?? null,
        }))
        .filter((slot) => !!slot.url);
    const savedCount = allSlots.filter((slot) => !!urls[slot.key]).length;
    const visibleGroups =
        activeGroup === 'Semua'
            ? GROUPS
            : GROUPS.filter((group) => group.title === activeGroup);

    const postSlot = (key: string, formData: FormData) => {
        setBusy((prev) => ({ ...prev, [key]: true }));
        router.post(ENDPOINT, formData, {
            forceFormData: true,
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                setPreviews((prev) => {
                    if (prev[key]) {
                        URL.revokeObjectURL(prev[key]);
                    }
                    const next = { ...prev };
                    delete next[key];
                    return next;
                });
                setErrors((prev) => ({ ...prev, [key]: '' }));
            },
            onError: (errs) => {
                setPreviews((prev) => {
                    if (prev[key]) {
                        URL.revokeObjectURL(prev[key]);
                    }
                    const next = { ...prev };
                    delete next[key];
                    return next;
                });
                setErrors((prev) => ({
                    ...prev,
                    [key]:
                        errs[key] ??
                        errs['remove_' + key] ??
                        'Gagal menyimpan gambar. Coba lagi.',
                }));
            },
            onFinish: () => {
                setBusy((prev) => ({ ...prev, [key]: false }));
            },
        });
    };

    const pickFile = (slot: SlotDef, file: File | null) => {
        if (!file) {
            return;
        }

        const previewUrl = URL.createObjectURL(file);
        setPreviews((prev) => {
            if (prev[slot.key]) {
                URL.revokeObjectURL(prev[slot.key]);
            }
            return { ...prev, [slot.key]: previewUrl };
        });
        setErrors((prev) => ({ ...prev, [slot.key]: '' }));

        const formData = new FormData();
        formData.append('_method', 'PUT');
        formData.append(slot.key, file);
        formData.append('remove_' + slot.key, '0');
        postSlot(slot.key, formData);
    };

    const removeImage = (slot: SlotDef) => {
        setErrors((prev) => ({ ...prev, [slot.key]: '' }));

        const formData = new FormData();
        formData.append('_method', 'PUT');
        formData.append('remove_' + slot.key, '1');
        postSlot(slot.key, formData);
    };

    return (
        <>
            <Head title="Media Website" />

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="Media Website"
                    description="Kelola gambar pada landing page sekolah. Pilih foto dan perubahan langsung tersimpan otomatis, lalu tampil di beranda setelah di-refresh."
                />

                <div className="rounded-md border border-emerald-500/40 bg-emerald-500/5 p-4 text-sm text-emerald-700">
                    <p className="font-semibold">Tersimpan otomatis</p>
                    <p className="mt-1">
                        Begitu kamu memilih foto, sistem langsung mengunggahnya.
                        Tidak perlu klik tombol Simpan. Setelah muncul di sini,
                        buka beranda dan tekan{' '}
                        <span className="font-medium">Ctrl+F5</span>.
                    </p>
                </div>

                <div className="rounded-md border border-primary/25 bg-primary/5 p-4 text-sm text-foreground">
                    <p className="font-semibold">
                        Pilih foto yang bercerita tentang sekolah
                    </p>
                    <p className="mt-1 text-muted-foreground">
                        Untuk slide utama, gunakan foto kegiatan, praktik,
                        fasilitas, atau suasana belajar dengan format lanskap
                        (sekitar 16:9) dan lebar minimal 1600 px. Hindari
                        memakai logo sebagai foto hero agar gambar tetap tajam
                        dan calon murid melihat suasana sekolah.
                    </p>
                </div>

                <section className="overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/10 via-background to-emerald-500/10 p-5 sm:p-7">
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <div className="mb-3 inline-flex items-center gap-2 rounded-full border bg-background/80 px-3 py-1 text-xs font-semibold text-primary">
                                <Sparkles className="size-3.5" />
                                Tampilan beranda sekolah
                            </div>
                            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                                Ceritakan sekolah lewat gambar
                            </h2>
                            <p className="mt-1 max-w-xl text-sm text-muted-foreground">
                                Atur foto yang muncul di setiap bagian beranda.
                                Perubahan tersimpan otomatis.
                            </p>
                        </div>
                        <div className="min-w-48 rounded-xl border bg-background/80 p-4">
                            <div className="flex items-center justify-between text-sm">
                                <span className="font-medium">Kelengkapan</span>
                                <span className="font-bold text-primary">
                                    {savedCount}/{allSlots.length}
                                </span>
                            </div>
                            <div
                                className="mt-3 h-2 overflow-hidden rounded-full bg-muted"
                                role="progressbar"
                                aria-label="Kelengkapan media website"
                                aria-valuemin={0}
                                aria-valuemax={allSlots.length}
                                aria-valuenow={savedCount}
                            >
                                <div
                                    className="h-full rounded-full bg-primary transition-[width] duration-500 motion-reduce:transition-none"
                                    style={{
                                        width: `${(savedCount / allSlots.length) * 100}%`,
                                    }}
                                />
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground">
                                {savedCount === allSlots.length
                                    ? 'Semua slot gambar sudah terisi.'
                                    : `${allSlots.length - savedCount} slot masih menggunakan gambar default.`}
                            </p>
                        </div>
                    </div>
                    <div className="mt-5 flex flex-wrap gap-2">
                        <div className="inline-flex items-center gap-1.5 rounded-lg border bg-background/70 px-3 py-2 text-xs font-medium text-muted-foreground">
                            <Images className="size-4" />
                            {uploadedSlots.length} gambar aktif termasuk preview
                        </div>
                        {Object.values(busy).some(Boolean) && (
                            <div className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-medium text-primary">
                                <Loader2 className="size-3.5 animate-spin" />
                                Menyimpan perubahan…
                            </div>
                        )}
                    </div>
                </section>

                {activeErrors.length > 0 && (
                    <div className="rounded-md border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
                        <p className="font-semibold">
                            Ada gambar yang gagal diunggah:
                        </p>
                        <ul className="mt-2 list-inside list-disc space-y-1">
                            {activeErrors.map((error, index) => (
                                <li key={index}>{error}</li>
                            ))}
                        </ul>
                    </div>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle>Logo &amp; Foto Hero</CardTitle>
                        <CardDescription>
                            Logo dan foto utama diurus di halaman Tampilan
                            Website. Jika belum ada slide hero yang terisi,
                            sistem memakai Foto Hero sebagai gambar tunggal.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button variant="outline" asChild>
                            <Link href="/settings/website">
                                Buka Tampilan Website
                            </Link>
                        </Button>
                    </CardContent>
                </Card>

                <div className="sticky top-2 z-10 -mx-1 flex gap-2 overflow-x-auto rounded-xl border bg-background/95 p-2 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/80">
                    {['Semua', ...GROUPS.map((group) => group.title)].map(
                        (name) => {
                            const count =
                                name === 'Semua'
                                    ? allSlots.length
                                    : (GROUPS.find(
                                          (group) => group.title === name,
                                      )?.slots.length ?? 0);
                            const selected = activeGroup === name;
                            return (
                                <button
                                    key={name}
                                    type="button"
                                    aria-pressed={selected}
                                    onClick={() => setActiveGroup(name)}
                                    className={`shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${selected ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                                >
                                    {name}
                                    <span
                                        className={`ml-2 rounded-full px-1.5 py-0.5 text-[10px] ${selected ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-muted'}`}
                                    >
                                        {count}
                                    </span>
                                </button>
                            );
                        },
                    )}
                </div>

                {visibleGroups.map((group) => (
                    <Card key={group.title}>
                        <CardHeader className="pb-4">
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <CardTitle>{group.title}</CardTitle>
                                    <CardDescription>
                                        {group.description}
                                    </CardDescription>
                                </div>
                                <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                                    {
                                        group.slots.filter(
                                            (slot) => !!urls[slot.key],
                                        ).length
                                    }
                                    /{group.slots.length} terisi
                                </span>
                            </div>
                        </CardHeader>
                        <CardContent className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                            {group.slots.map((slot) => {
                                const isBusy = !!busy[slot.key];
                                const preview = previews[slot.key];
                                const currentUrl = preview ?? urls[slot.key];
                                const hasImage = !!urls[slot.key] || !!preview;

                                return (
                                    <article
                                        key={slot.key}
                                        className="group overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md"
                                    >
                                        <div className="relative aspect-[16/10] overflow-hidden bg-muted/50">
                                            {currentUrl ? (
                                                <img
                                                    src={currentUrl}
                                                    alt={slot.label}
                                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
                                                />
                                            ) : (
                                                <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
                                                    <ImageOff className="size-7 opacity-50" />
                                                    <span className="text-xs">
                                                        Slot masih kosong
                                                    </span>
                                                </div>
                                            )}
                                            <span
                                                className={`absolute top-3 left-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm backdrop-blur ${urls[slot.key] ? 'bg-emerald-600/90 text-white' : 'bg-background/90 text-muted-foreground'}`}
                                            >
                                                {urls[slot.key] ? (
                                                    <>
                                                        <Check className="size-3" />{' '}
                                                        Aktif
                                                    </>
                                                ) : (
                                                    'Default'
                                                )}
                                            </span>
                                            {isBusy && (
                                                <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/55 text-sm font-medium text-white">
                                                    <Loader2 className="size-4 animate-spin" />
                                                    Menyimpan…
                                                </div>
                                            )}
                                        </div>
                                        <div className="space-y-3 p-4">
                                            <div>
                                                <Label
                                                    htmlFor={`${slot.key}-upload`}
                                                    className="text-sm font-semibold"
                                                >
                                                    {slot.label}
                                                </Label>
                                                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                                    {slot.hint}
                                                </p>
                                            </div>
                                            <p className="text-[11px] text-muted-foreground">
                                                JPEG, PNG, WebP · Maks{' '}
                                                {maxMbFor(slot.key)} MB
                                            </p>
                                            <div className="flex items-center gap-2">
                                                <Label
                                                    htmlFor={`${slot.key}-upload`}
                                                    className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 has-[:disabled]:pointer-events-none has-[:disabled]:opacity-50"
                                                >
                                                    <Upload className="size-4" />
                                                    {currentUrl
                                                        ? 'Ganti foto'
                                                        : 'Pilih foto'}
                                                </Label>
                                                <Input
                                                    id={`${slot.key}-upload`}
                                                    className="sr-only"
                                                    type="file"
                                                    accept="image/png,image/jpeg,image/webp"
                                                    disabled={isBusy}
                                                    onChange={(event) => {
                                                        pickFile(
                                                            slot,
                                                            event.target
                                                                .files?.[0] ??
                                                                null,
                                                        );
                                                        event.target.value = '';
                                                    }}
                                                />
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    title="Hapus gambar"
                                                    aria-label={`Hapus ${slot.label}`}
                                                    onClick={() =>
                                                        removeImage(slot)
                                                    }
                                                    disabled={
                                                        !hasImage || isBusy
                                                    }
                                                    className="text-destructive hover:text-destructive"
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            </div>
                                            {errors[slot.key] && (
                                                <InputError
                                                    message={errors[slot.key]}
                                                />
                                            )}
                                        </div>
                                    </article>
                                );
                            })}
                        </CardContent>
                    </Card>
                ))}
            </div>
        </>
    );
}

WebsiteMediaPage.layout = {
    breadcrumbs: [{ title: 'Media Website', href: '/settings/website-media' }],
};
