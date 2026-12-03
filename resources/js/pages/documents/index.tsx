import { Head, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { Download, Eye, Pencil, Search, Trash2, Upload } from 'lucide-react';
import { formatDate } from '@/components/finance/format';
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
import { Checkbox } from '@/components/ui/checkbox';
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
import { Textarea } from '@/components/ui/textarea';
import { nextPageUrl, previousPageUrl } from '@/lib/pagination';
import type { Paginated, SelectOption } from '@/types';

type DocumentRow = {
    id: number;
    title: string;
    category: string;
    category_label: string;
    description: string | null;
    audience: 'gtk' | 'semua' | 'peran';
    audience_label: string;
    role_ids: string[];
    original_name: string;
    size: number;
    previewable: boolean;
    uploader: string | null;
    created_at: string | null;
};

type Props = {
    documents: Paginated<DocumentRow>;
    filters: { kategori: string; search: string };
    categories: SelectOption[];
    audiences: SelectOption[];
    roles: SelectOption[];
    can_manage: boolean;
    max_mb: number;
};

const fileSize = (bytes: number) =>
    bytes >= 1024 * 1024
        ? `${(bytes / 1024 / 1024).toLocaleString('id-ID', { maximumFractionDigits: 1 })} MB`
        : `${Math.max(1, Math.round(bytes / 1024))} KB`;

const fieldError = (message: string | undefined) =>
    message ? (
        <p className="text-sm text-red-600 dark:text-red-400">{message}</p>
    ) : null;

const selectClass =
    'h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm shadow-xs';

function DocumentDialog({
    document,
    categories,
    audiences,
    roles,
    maxMb,
    onClose,
}: {
    document: DocumentRow | null;
    categories: SelectOption[];
    audiences: SelectOption[];
    roles: SelectOption[];
    maxMb: number;
    onClose: () => void;
}) {
    const form = useForm<{
        _method?: string;
        title: string;
        category: string;
        description: string;
        audience: string;
        role_ids: string[];
        file: File | null;
    }>({
        ...(document ? { _method: 'put' } : {}),
        title: document?.title ?? '',
        category: document?.category ?? '',
        description: document?.description ?? '',
        audience: document?.audience ?? 'gtk',
        role_ids: document?.role_ids ?? [],
        file: null,
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post(document ? `/dokumen/${document.id}` : '/dokumen', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    const toggleRole = (id: string, checked: boolean) =>
        form.setData(
            'role_ids',
            checked
                ? [...form.data.role_ids, id]
                : form.data.role_ids.filter((item) => item !== id),
        );

    return (
        <Dialog open onOpenChange={(next) => (!next ? onClose() : null)}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>
                        {document ? 'Ubah dokumen' : 'Unggah dokumen'}
                    </DialogTitle>
                    <DialogDescription>
                        PDF, gambar, Word, Excel, atau PowerPoint, paling besar{' '}
                        {maxMb} MB. Berkas disimpan privat dan hanya bisa dibuka
                        oleh audiens yang dipilih.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-2">
                        <Label htmlFor="doc-title">Judul</Label>
                        <Input
                            id="doc-title"
                            maxLength={200}
                            value={form.data.title}
                            onChange={(event) =>
                                form.setData('title', event.target.value)
                            }
                            required
                        />
                        {fieldError(form.errors.title)}
                    </div>
                    <div className="grid gap-2">
                        <Label>Kategori</Label>
                        <FilterSelect
                            value={form.data.category}
                            onChange={(value) =>
                                form.setData('category', value)
                            }
                            options={categories}
                            placeholder="Pilih kategori"
                            className={selectClass}
                        />
                        {fieldError(form.errors.category)}
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="doc-description">Keterangan</Label>
                        <Textarea
                            id="doc-description"
                            rows={2}
                            maxLength={1000}
                            value={form.data.description}
                            onChange={(event) =>
                                form.setData('description', event.target.value)
                            }
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label>Siapa yang bisa melihat</Label>
                        <FilterSelect
                            value={form.data.audience}
                            onChange={(value) =>
                                form.setData('audience', value || 'gtk')
                            }
                            options={audiences}
                            placeholder="Pilih audiens"
                            className={selectClass}
                        />
                        {form.data.audience === 'peran' && (
                            <div className="grid grid-cols-2 gap-2 rounded-md border p-3">
                                {roles.map((role) => {
                                    const id = String(role.value);

                                    return (
                                        <label
                                            key={id}
                                            className="flex items-center gap-2 text-sm"
                                        >
                                            <Checkbox
                                                checked={form.data.role_ids.includes(
                                                    id,
                                                )}
                                                onCheckedChange={(checked) =>
                                                    toggleRole(
                                                        id,
                                                        checked === true,
                                                    )
                                                }
                                            />
                                            {role.label}
                                        </label>
                                    );
                                })}
                            </div>
                        )}
                        {fieldError(form.errors.role_ids)}
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="doc-file">
                            {document ? 'Ganti berkas (opsional)' : 'Berkas'}
                        </Label>
                        <Input
                            id="doc-file"
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                            onChange={(event) =>
                                form.setData(
                                    'file',
                                    event.target.files?.[0] ?? null,
                                )
                            }
                            required={!document}
                        />
                        {document && (
                            <p className="text-xs text-muted-foreground">
                                Saat ini: {document.original_name}
                            </p>
                        )}
                        {fieldError(form.errors.file)}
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
                            {form.processing ? 'Menyimpan…' : 'Simpan'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function DocumentsIndex({
    documents,
    filters,
    categories,
    audiences,
    roles,
    can_manage,
    max_mb,
}: Props) {
    const [search, setSearch] = useState(filters.search);
    const [editing, setEditing] = useState<DocumentRow | 'new' | null>(null);
    const [deleting, setDeleting] = useState<DocumentRow | null>(null);

    const reload = (params: Record<string, string>) =>
        router.get(
            '/dokumen',
            {
                kategori: filters.kategori || undefined,
                search: search || undefined,
                ...params,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );

    useEffect(() => {
        if (search === filters.search) return;
        const timeout = setTimeout(() => reload({ search: search || '' }), 400);

        return () => clearTimeout(timeout);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    const previous = previousPageUrl(documents.links);
    const next = nextPageUrl(documents.links);

    return (
        <>
            <Head title="Pusat Dokumen" />
            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="flex flex-col gap-4 space-y-0 md:flex-row md:items-start md:justify-between">
                        <div>
                            <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                Pusat Dokumen
                            </div>
                            <CardTitle className="mt-1 text-xl">
                                Dokumen sekolah
                            </CardTitle>
                            <CardDescription>
                                Kurikulum, SK, SOP, peraturan, dan dokumen lain
                                yang dibagikan sesuai peran.
                            </CardDescription>
                        </div>
                        {can_manage && (
                            <Button onClick={() => setEditing('new')}>
                                <Upload className="size-4" />
                                Unggah dokumen
                            </Button>
                        )}
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2 sm:flex-row">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                className="pl-8"
                                placeholder="Cari judul dokumen"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                            />
                        </div>
                        <FilterSelect
                            value={filters.kategori}
                            onChange={(value) => reload({ kategori: value })}
                            options={categories}
                            placeholder="Semua kategori"
                        />
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-0">
                        {documents.data.length === 0 ? (
                            <p className="px-6 py-6 text-sm text-muted-foreground">
                                Belum ada dokumen.
                            </p>
                        ) : (
                            <ul className="divide-y">
                                {documents.data.map((item) => (
                                    <li
                                        key={item.id}
                                        className="flex flex-wrap items-start justify-between gap-3 px-6 py-3 text-sm"
                                    >
                                        <div className="min-w-0">
                                            <div className="font-medium">
                                                {item.title}
                                            </div>
                                            {item.description && (
                                                <div className="line-clamp-2 text-muted-foreground">
                                                    {item.description}
                                                </div>
                                            )}
                                            <div className="mt-1 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                                                <Badge variant="secondary">
                                                    {item.category_label}
                                                </Badge>
                                                {can_manage && (
                                                    <Badge variant="outline">
                                                        {item.audience_label}
                                                    </Badge>
                                                )}
                                                <span>
                                                    {fileSize(item.size)} ·{' '}
                                                    {formatDate(
                                                        item.created_at,
                                                    )}
                                                    {item.uploader
                                                        ? ` · ${item.uploader}`
                                                        : ''}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap gap-1">
                                            {item.previewable && (
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    asChild
                                                >
                                                    <a
                                                        href={`/dokumen/${item.id}/lihat`}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                    >
                                                        <Eye className="size-4" />
                                                        Lihat
                                                    </a>
                                                </Button>
                                            )}
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                asChild
                                            >
                                                <a
                                                    href={`/dokumen/${item.id}/unduh`}
                                                >
                                                    <Download className="size-4" />
                                                    Unduh
                                                </a>
                                            </Button>
                                            {can_manage && (
                                                <>
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        className="size-8"
                                                        aria-label="Ubah dokumen"
                                                        onClick={() =>
                                                            setEditing(item)
                                                        }
                                                    >
                                                        <Pencil className="size-4" />
                                                    </Button>
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        className="size-8"
                                                        aria-label="Hapus dokumen"
                                                        onClick={() =>
                                                            setDeleting(item)
                                                        }
                                                    >
                                                        <Trash2 className="size-4" />
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>

                {(previous || next) && (
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span>{documents.total} dokumen</span>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={!previous}
                                onClick={() =>
                                    previous &&
                                    router.get(
                                        previous,
                                        {},
                                        { preserveScroll: true },
                                    )
                                }
                            >
                                Sebelumnya
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={!next}
                                onClick={() =>
                                    next &&
                                    router.get(
                                        next,
                                        {},
                                        { preserveScroll: true },
                                    )
                                }
                            >
                                Berikutnya
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            {editing && (
                <DocumentDialog
                    document={editing === 'new' ? null : editing}
                    categories={categories}
                    audiences={audiences}
                    roles={roles}
                    maxMb={max_mb}
                    onClose={() => setEditing(null)}
                />
            )}

            <Dialog
                open={deleting !== null}
                onOpenChange={(open) => (!open ? setDeleting(null) : null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Hapus dokumen</DialogTitle>
                        <DialogDescription>
                            {deleting?.title} dan berkasnya dihapus permanen.
                            Tindakan ini tidak bisa dibatalkan.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setDeleting(null)}
                        >
                            Batal
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() =>
                                deleting &&
                                router.delete(`/dokumen/${deleting.id}`, {
                                    preserveScroll: true,
                                    onSuccess: () => setDeleting(null),
                                })
                            }
                        >
                            Hapus
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

DocumentsIndex.layout = {
    breadcrumbs: [{ title: 'Pusat Dokumen', href: '/dokumen' }],
};
