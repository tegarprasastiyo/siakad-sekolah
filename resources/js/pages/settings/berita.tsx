import { Head, router } from '@inertiajs/react';
import {
    ArrowLeft,
    CalendarDays,
    Eye,
    Loader2,
    Plus,
    Search,
    Trash2,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import NewsCoverPlaceholder from '@/components/news-cover-placeholder';
import RichTextEditor from '@/components/rich-text-editor';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { News } from '@/types';

type Props = {
    news: News[];
    categories: string[];
    can: { create: boolean; update: boolean; delete: boolean };
};

const ENDPOINT = '/settings/berita';

type FormState = {
    title: string;
    slug: string;
    category: string;
    excerpt: string;
    body: string;
    is_published: boolean;
    published_at: string;
};

const emptyForm: FormState = {
    title: '',
    slug: '',
    category: '',
    excerpt: '',
    body: '',
    is_published: false,
    published_at: '',
};

const stripHtml = (html: string): string =>
    html
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

const countWords = (html: string): number => {
    const text = stripHtml(html);

    return text === '' ? 0 : text.split(' ').length;
};

export default function BeritaPage({ news, categories, can }: Props) {
    const [editing, setEditing] = useState<News | 'new' | null>(null);
    const [form, setForm] = useState<FormState>(emptyForm);
    const [cover, setCover] = useState<File | null>(null);
    const [coverUrl, setCoverUrl] = useState<string | null>(null);
    const [removeCover, setRemoveCover] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [busy, setBusy] = useState(false);
    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState('');
    const previewRef = useRef<string | null>(null);

    const rows = useMemo(() => {
        const keyword = query.trim().toLowerCase();

        return news.filter((row) => {
            const matchesQuery =
                keyword === '' ||
                row.title.toLowerCase().includes(keyword) ||
                (row.category ?? '').toLowerCase().includes(keyword);
            const matchesFilter = filter === '' || row.category === filter;

            return matchesQuery && matchesFilter;
        });
    }, [news, query, filter]);

    const words = countWords(form.body);
    const readingTime = Math.max(1, Math.ceil(words / 200));

    const setField = <K extends keyof FormState>(key: K, value: FormState[K]) =>
        setForm((prev) => ({ ...prev, [key]: value }));

    const releasePreview = () => {
        if (previewRef.current) {
            URL.revokeObjectURL(previewRef.current);
            previewRef.current = null;
        }
    };

    const openCreate = () => {
        releasePreview();
        setForm(emptyForm);
        setCover(null);
        setCoverUrl(null);
        setRemoveCover(false);
        setErrors({});
        setEditing('new');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const openEdit = (row: News) => {
        releasePreview();
        setForm({
            title: row.title,
            slug: row.slug,
            category: row.category ?? '',
            excerpt: row.excerpt ?? '',
            body: row.body ?? '',
            is_published: row.is_published,
            published_at: row.published_at ?? '',
        });
        setCover(null);
        setCoverUrl(row.cover_url);
        setRemoveCover(false);
        setErrors({});
        setEditing(row);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const closeEditor = () => {
        releasePreview();
        setCover(null);
        setErrors({});
        setEditing(null);
    };

    const pickCover = (file: File | null) => {
        releasePreview();

        if (!file) {
            setCover(null);
            return;
        }

        const url = URL.createObjectURL(file);
        previewRef.current = url;
        setCover(file);
        setCoverUrl(url);
        setRemoveCover(false);
    };

    const save = () => {
        if (editing === null) {
            return;
        }

        const isCreate = editing === 'new';
        const target = isCreate ? ENDPOINT : `${ENDPOINT}/${editing.slug}`;
        const payload = {
            ...form,
            category: form.category.trim() === '' ? null : form.category.trim(),
            excerpt: form.excerpt.trim() === '' ? null : form.excerpt.trim(),
            published_at: form.published_at === '' ? null : form.published_at,
            slug: form.slug.trim() === '' ? null : form.slug.trim(),
            is_published: form.is_published,
            remove_cover: removeCover ? '1' : '0',
            ...(cover ? { cover } : {}),
            ...(isCreate ? {} : { _method: 'PUT' }),
        };

        setBusy(true);
        setErrors({});

        router.post(target, payload, {
            forceFormData: true,
            preserveScroll: true,
            preserveState: true,
            onSuccess: () => {
                releasePreview();
                setCover(null);
                setEditing(null);
            },
            onError: (errs) => setErrors(errs),
            onFinish: () => setBusy(false),
        });
    };

    const destroy = (row: News) => {
        if (!window.confirm(`Hapus berita "${row.title}"?`)) {
            return;
        }

        setBusy(true);
        router.delete(`${ENDPOINT}/${row.slug}`, {
            preserveScroll: true,
            onFinish: () => setBusy(false),
        });
    };

    return (
        <>
            <Head title={editing === null ? 'Berita' : 'Tulis Berita'} />

            <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-1">
                        <Heading
                            variant="small"
                            title={
                                editing === 'new'
                                    ? 'Berita Baru'
                                    : editing
                                      ? 'Ubah Berita'
                                      : 'Berita'
                            }
                            description="Kelola berita yang tampil di halaman beranda dan halaman /berita publik."
                        />
                    </div>

                    {editing === null ? (
                        <div className="flex flex-wrap items-center gap-2">
                            {can.create && (
                                <Button onClick={openCreate}>
                                    <Plus className="size-4" />
                                    Tulis Berita
                                </Button>
                            )}
                        </div>
                    ) : (
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={closeEditor}
                        >
                            <ArrowLeft className="size-4" />
                            Kembali ke daftar
                        </Button>
                    )}
                </div>

                {editing !== null ? (
                    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
                        <div className="min-w-0 space-y-5">
                            <div className="space-y-2">
                                <Label htmlFor="news-title">Judul berita</Label>
                                <Input
                                    id="news-title"
                                    value={form.title}
                                    placeholder="Judul yang menarik dan jelas"
                                    className="h-auto border-0 bg-transparent px-0 py-1 text-2xl font-semibold tracking-tight shadow-none focus-visible:ring-0 md:text-3xl"
                                    onChange={(event) =>
                                        setField('title', event.target.value)
                                    }
                                />
                                <InputError message={errors.title} />
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <Label htmlFor="news-slug">Slug URL</Label>
                                    <Input
                                        id="news-slug"
                                        value={form.slug}
                                        placeholder="otomatis-dari-judul"
                                        onChange={(event) =>
                                            setField('slug', event.target.value)
                                        }
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        {`/berita/${stripHtml(form.slug) || 'slug-otomatis'}`}
                                    </p>
                                    <InputError message={errors.slug} />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="news-category">
                                        Kategori
                                    </Label>
                                    <Input
                                        id="news-category"
                                        list="news-category-list"
                                        value={form.category}
                                        placeholder="Kegiatan, Prestasi, Pengumuman…"
                                        onChange={(event) =>
                                            setField(
                                                'category',
                                                event.target.value,
                                            )
                                        }
                                    />
                                    <datalist id="news-category-list">
                                        {categories.map((item) => (
                                            <option key={item} value={item} />
                                        ))}
                                    </datalist>
                                    <InputError message={errors.category} />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="news-excerpt">
                                    Ringkasan singkat
                                </Label>
                                <Textarea
                                    id="news-excerpt"
                                    rows={3}
                                    value={form.excerpt}
                                    placeholder="Dipakai sebagai deskripsi pada kartu berita dan hasil pencarian."
                                    onChange={(event) =>
                                        setField('excerpt', event.target.value)
                                    }
                                />
                                <p className="text-xs text-muted-foreground">
                                    {form.excerpt.length} / 500 karakter
                                </p>
                                <InputError message={errors.excerpt} />
                            </div>

                            <div className="space-y-2">
                                <Label>Isi berita</Label>
                                <RichTextEditor
                                    value={form.body}
                                    placeholder="Mulai menulis cerita, kegiatan, atau pengumuman sekolah…"
                                    onChange={(html) => setField('body', html)}
                                />
                                <div className="flex flex-wrap gap-x-4 text-xs text-muted-foreground">
                                    <span>{words} kata</span>
                                    <span>± {readingTime} menit baca</span>
                                </div>
                                <InputError message={errors.body} />
                            </div>
                        </div>

                        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">
                                        Sampul berita
                                    </CardTitle>
                                    <CardDescription>
                                        JPEG, PNG, atau WebP — maksimal 4 MB.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <div className="relative aspect-video w-full overflow-hidden rounded-md border bg-muted/30">
                                        {coverUrl && !removeCover ? (
                                            <img
                                                src={coverUrl}
                                                alt="Pratinjau sampul"
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                                                Belum ada sampul
                                            </div>
                                        )}
                                    </div>

                                    <Input
                                        id="news-cover"
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        onChange={(event) => {
                                            pickCover(
                                                event.target.files?.[0] ?? null,
                                            );
                                            event.target.value = '';
                                        }}
                                    />

                                    {coverUrl && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                releasePreview();
                                                setCover(null);
                                                setCoverUrl(null);
                                                setRemoveCover(true);
                                            }}
                                            className="inline-flex items-center gap-1 text-xs font-medium text-destructive hover:underline"
                                        >
                                            <Trash2 className="size-3.5" />
                                            Hapus sampul
                                        </button>
                                    )}
                                    <InputError message={errors.cover} />
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">
                                        Terbitkan
                                    </CardTitle>
                                    <CardDescription>
                                        Berita draft hanya terlihat oleh admin.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="flex items-start gap-2">
                                        <Checkbox
                                            id="news-published"
                                            checked={form.is_published}
                                            onCheckedChange={(checked) =>
                                                setField(
                                                    'is_published',
                                                    checked === true,
                                                )
                                            }
                                        />
                                        <Label
                                            htmlFor="news-published"
                                            className="leading-snug font-normal"
                                        >
                                            Terbitkan di situs
                                            <span className="block text-xs text-muted-foreground">
                                                {form.is_published
                                                    ? 'Tampil untuk semua pengunjung.'
                                                    : 'Masih berupa draf.'}
                                            </span>
                                        </Label>
                                    </div>

                                    <div className="space-y-2">
                                        <Label
                                            htmlFor="news-published-at"
                                            className="flex items-center gap-1.5"
                                        >
                                            <CalendarDays className="size-3.5" />
                                            Tanggal terbit
                                        </Label>
                                        <Input
                                            id="news-published-at"
                                            type="date"
                                            value={form.published_at}
                                            onChange={(event) =>
                                                setField(
                                                    'published_at',
                                                    event.target.value,
                                                )
                                            }
                                        />
                                        <p className="text-xs text-muted-foreground">
                                            Kosongkan untuk memakai hari ini
                                            saat diterbitkan.
                                        </p>
                                        <InputError
                                            message={errors.published_at}
                                        />
                                    </div>

                                    <div className="space-y-2 border-t pt-3 text-xs text-muted-foreground">
                                        <p>
                                            Penulis:{' '}
                                            <span className="font-medium text-foreground">
                                                {editing !== 'new' &&
                                                editing !== null
                                                    ? (editing.author?.name ??
                                                      'Anda')
                                                    : 'Anda'}
                                            </span>
                                        </p>
                                        <p>
                                            Diperbarui:{' '}
                                            {editing !== 'new' &&
                                            editing !== null
                                                ? (editing.created_at ?? '—')
                                                : '—'}
                                        </p>
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <Button
                                            type="button"
                                            onClick={save}
                                            disabled={
                                                busy ||
                                                (editing === 'new' &&
                                                    !can.create) ||
                                                (editing !== 'new' &&
                                                    !can.update)
                                            }
                                        >
                                            {busy && (
                                                <Loader2 className="size-4 animate-spin" />
                                            )}
                                            Simpan berita
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={closeEditor}
                                            disabled={busy}
                                        >
                                            Batal
                                        </Button>
                                        {editing !== 'new' &&
                                            can.delete &&
                                            editing !== null && (
                                                <Button
                                                    type="button"
                                                    variant="destructive"
                                                    onClick={() => {
                                                        destroy(editing);
                                                        setEditing(null);
                                                    }}
                                                    disabled={busy}
                                                >
                                                    <Trash2 className="size-4" />
                                                    Hapus berita
                                                </Button>
                                            )}
                                    </div>
                                </CardContent>
                            </Card>
                        </aside>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative min-w-56 flex-1">
                                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={query}
                                    placeholder="Cari judul atau kategori…"
                                    className="pl-8"
                                    onChange={(event) =>
                                        setQuery(event.target.value)
                                    }
                                />
                            </div>
                            <select
                                value={filter}
                                onChange={(event) =>
                                    setFilter(event.target.value)
                                }
                                className="h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                            >
                                <option value="">Semua kategori</option>
                                {categories.map((item) => (
                                    <option key={item} value={item}>
                                        {item}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {rows.length === 0 ? (
                            <Card>
                                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                                    {news.length === 0
                                        ? 'Belum ada berita. Klik "Tulis Berita" untuk membuat yang pertama.'
                                        : 'Tidak ada berita yang cocok dengan pencarian.'}
                                </CardContent>
                            </Card>
                        ) : (
                            <div className="space-y-3">
                                {rows.map((row) => (
                                    <div
                                        key={row.id}
                                        className="flex flex-col gap-4 rounded-lg border bg-card p-4 sm:flex-row sm:items-center"
                                    >
                                        <div className="h-20 w-full shrink-0 overflow-hidden rounded-md border bg-muted/30 sm:w-32">
                                            {row.cover_url ? (
                                                <img
                                                    src={row.cover_url}
                                                    alt=""
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <NewsCoverPlaceholder dense />
                                            )}
                                        </div>

                                        <div className="min-w-0 flex-1 space-y-1.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="truncate font-medium">
                                                    {row.title}
                                                </h3>
                                                <Badge
                                                    variant={
                                                        row.is_published
                                                            ? 'default'
                                                            : 'outline'
                                                    }
                                                >
                                                    {row.is_published
                                                        ? 'Terbit'
                                                        : 'Draf'}
                                                </Badge>
                                                {row.category && (
                                                    <Badge variant="secondary">
                                                        {row.category}
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="line-clamp-1 text-sm text-muted-foreground">
                                                {row.excerpt ??
                                                    stripHtml(row.body ?? '') ??
                                                    ''}
                                            </p>
                                            <div className="flex flex-wrap gap-x-4 text-xs text-muted-foreground">
                                                <span>
                                                    {row.published_at ??
                                                        row.created_at ??
                                                        '—'}
                                                </span>
                                                <span>
                                                    {row.reading_time} menit
                                                    baca
                                                </span>
                                                <span>/{row.slug}</span>
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                asChild
                                            >
                                                <a
                                                    href={
                                                        row.is_public
                                                            ? row.url
                                                            : `/settings/berita/${row.slug}/preview`
                                                    }
                                                    target="_blank"
                                                    rel="noreferrer"
                                                >
                                                    <Eye className="size-3.5" />
                                                    {row.is_public
                                                        ? 'Lihat'
                                                        : 'Pratinjau'}
                                                </a>
                                            </Button>
                                            {can.update && (
                                                <Button
                                                    type="button"
                                                    variant="secondary"
                                                    size="sm"
                                                    onClick={() =>
                                                        openEdit(row)
                                                    }
                                                >
                                                    Ubah
                                                </Button>
                                            )}
                                            {can.delete && (
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-destructive"
                                                    onClick={() => destroy(row)}
                                                    disabled={busy}
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}

BeritaPage.layout = {
    breadcrumbs: [{ title: 'Berita', href: '/settings/berita' }],
};
