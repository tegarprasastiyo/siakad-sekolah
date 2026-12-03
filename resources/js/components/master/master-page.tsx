import { FormEvent, ReactNode, useEffect, useMemo, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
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
import { cn } from '@/lib/utils';
import { nextPageUrl, previousPageUrl } from '@/lib/pagination';
import type { FieldConfig, Paginated } from '@/types';

type Column<T> = {
    header: string;
    cell: (row: T) => ReactNode;
    className?: string;
};

type Permissions = {
    create?: boolean;
    update?: boolean;
    delete?: boolean;
};

type Props<T> = {
    title: string;
    description?: string;
    resource: string;
    rows: Paginated<T>;
    columns: Column<T>[];
    fields: FieldConfig[];
    can?: Permissions;
    searchPlaceholder?: string;
    searchValue?: string;
    hideSearch?: boolean;
    createLabel?: string;
    editLabel?: string;
    buildValues?: (row: T | null) => Record<string, unknown>;
    deleteLabel?: (row: T) => string;
    extraRowActions?: (row: T) => ReactNode;
    headerExtra?: ReactNode;
    filterBar?: ReactNode;
    emptyText?: string;
};

type Values = Record<string, string | string[]>;

function defaultValues<T>(fields: FieldConfig[], row: T | null): Values {
    const values: Values = {};

    for (const field of fields) {
        const source = row as Record<string, unknown> | null;
        const current = source ? source[field.name] : undefined;

        if (field.type === 'multiselect') {
            values[field.name] = Array.isArray(current)
                ? current.map((item) => String(item))
                : [];
            continue;
        }

        if (current === undefined || current === null) {
            values[field.name] =
                field.defaultValue !== undefined
                    ? String(field.defaultValue)
                    : '';
        } else if (
            typeof current === 'string' ||
            typeof current === 'number' ||
            typeof current === 'boolean'
        ) {
            values[field.name] = String(current);
        } else {
            values[field.name] = '';
        }
    }

    return values;
}

function toStringValues(values: Record<string, unknown>): Values {
    const result: Values = {};

    for (const [key, value] of Object.entries(values)) {
        if (Array.isArray(value)) {
            result[key] = value.map((item) => String(item));
        } else if (value === undefined || value === null) {
            result[key] = '';
        } else if (typeof value === 'string') {
            result[key] = value;
        } else if (typeof value === 'number' || typeof value === 'boolean') {
            result[key] = String(value);
        } else {
            result[key] = JSON.stringify(value) ?? '';
        }
    }

    return result;
}

function FormDialog({
    open,
    onClose,
    title,
    fields,
    values,
    action,
    method,
}: {
    open: boolean;
    onClose: () => void;
    title: string;
    fields: FieldConfig[];
    values: Values;
    action: string;
    method: 'post' | 'put';
}) {
    const form = useForm<Values>(values);

    useEffect(() => {
        if (open) {
            form.setData(values);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    const submit = (event: FormEvent) => {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => onClose(),
        };

        if (method === 'post') {
            form.post(action, options);
        } else {
            form.put(action, options);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(next) => (!next ? onClose() : null)}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>
                        Lengkapi data berikut, lalu simpan.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={submit} className="space-y-4">
                    {fields.map((field) => {
                        if (field.type === 'hidden') {
                            return (
                                <input
                                    key={field.name}
                                    type="hidden"
                                    name={field.name}
                                    value={
                                        (form.data[field.name] as string) ?? ''
                                    }
                                />
                            );
                        }

                        return (
                            <div key={field.name} className="grid gap-2">
                                <Label htmlFor={field.name}>
                                    {field.label}
                                    {field.required && (
                                        <span className="text-red-500"> *</span>
                                    )}
                                </Label>

                                {field.type === 'textarea' ? (
                                    <textarea
                                        id={field.name}
                                        name={field.name}
                                        value={
                                            (form.data[field.name] as string) ??
                                            ''
                                        }
                                        onChange={(e) =>
                                            form.setData(
                                                field.name,
                                                e.target.value,
                                            )
                                        }
                                        rows={3}
                                        placeholder={field.placeholder}
                                        className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                    />
                                ) : field.type === 'select' ? (
                                    <select
                                        id={field.name}
                                        name={field.name}
                                        value={
                                            (form.data[field.name] as string) ??
                                            ''
                                        }
                                        onChange={(e) =>
                                            form.setData(
                                                field.name,
                                                e.target.value,
                                            )
                                        }
                                        className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                    >
                                        <option value="">— Pilih —</option>
                                        {field.options?.map((option) => (
                                            <option
                                                key={option.value}
                                                value={option.value}
                                            >
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                ) : field.type === 'multiselect' ? (
                                    <div className="flex max-h-48 flex-col gap-2 overflow-y-auto rounded-md border border-input p-3">
                                        {field.options?.length ? (
                                            field.options.map((option) => {
                                                const selected = (
                                                    (form.data[
                                                        field.name
                                                    ] as string[]) ?? []
                                                ).map(String);
                                                const value = String(
                                                    option.value,
                                                );

                                                return (
                                                    <label
                                                        key={value}
                                                        className="flex cursor-pointer items-center gap-2 text-sm"
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={selected.includes(
                                                                value,
                                                            )}
                                                            onChange={(e) => {
                                                                const next =
                                                                    selected.filter(
                                                                        (
                                                                            item,
                                                                        ) =>
                                                                            item !==
                                                                            value,
                                                                    );
                                                                if (
                                                                    e.target
                                                                        .checked
                                                                ) {
                                                                    next.push(
                                                                        value,
                                                                    );
                                                                }
                                                                form.setData(
                                                                    field.name,
                                                                    next,
                                                                );
                                                            }}
                                                        />
                                                        {option.label}
                                                    </label>
                                                );
                                            })
                                        ) : (
                                            <p className="text-xs text-muted-foreground">
                                                Tidak ada pilihan.
                                            </p>
                                        )}
                                    </div>
                                ) : (
                                    <Input
                                        id={field.name}
                                        name={field.name}
                                        type={field.type ?? 'text'}
                                        value={
                                            (form.data[field.name] as string) ??
                                            ''
                                        }
                                        onChange={(e) =>
                                            form.setData(
                                                field.name,
                                                e.target.value,
                                            )
                                        }
                                        placeholder={field.placeholder}
                                        required={field.required}
                                    />
                                )}

                                {field.help && (
                                    <p className="text-xs text-muted-foreground">
                                        {field.help}
                                    </p>
                                )}
                                {form.errors[field.name] && (
                                    <p className="text-sm text-red-600 dark:text-red-400">
                                        {form.errors[field.name]}
                                    </p>
                                )}
                            </div>
                        );
                    })}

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

function DeleteDialog<T>({
    row,
    onClose,
    action,
    label,
}: {
    row: T | null;
    onClose: () => void;
    action: string;
    label: string;
}) {
    const [processing, setProcessing] = useState(false);

    const confirm = () => {
        setProcessing(true);
        router.delete(action, {
            preserveScroll: true,
            onFinish: () => {
                setProcessing(false);
                onClose();
            },
        });
    };

    return (
        <Dialog
            open={row !== null}
            onOpenChange={(next) => (!next ? onClose() : null)}
        >
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Hapus data?</DialogTitle>
                    <DialogDescription>
                        {label} akan dihapus permanen. Tindakan ini tidak dapat
                        dibatalkan.
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={processing}
                    >
                        Batal
                    </Button>
                    <Button
                        variant="destructive"
                        onClick={confirm}
                        disabled={processing}
                    >
                        {processing ? 'Menghapus…' : 'Hapus'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default function MasterPage<T extends { id: number }>({
    title,
    description,
    resource,
    rows,
    columns,
    fields,
    can = {},
    searchPlaceholder = 'Cari…',
    searchValue = '',
    hideSearch = false,
    createLabel,
    editLabel,
    buildValues,
    deleteLabel,
    extraRowActions,
    headerExtra,
    filterBar,
    emptyText = 'Belum ada data.',
}: Props<T>) {
    const [search, setSearch] = useState(searchValue);
    const [editing, setEditing] = useState<T | null>(null);
    const [creating, setCreating] = useState(false);
    const [deleting, setDeleting] = useState<T | null>(null);

    useEffect(() => {
        setSearch(searchValue);
    }, [searchValue]);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);

        if (params.get('create') === '1' && can.create) {
            setCreating(true);
            window.history.replaceState({}, '', window.location.pathname);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (search === searchValue) {
            return;
        }

        const timeout = setTimeout(() => {
            router.get(
                resource,
                { search: search || undefined },
                { preserveState: true, preserveScroll: true, replace: true },
            );
        }, 400);

        return () => clearTimeout(timeout);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search]);

    const createValues = useMemo(() => defaultValues(fields, null), [fields]);

    const editValues = useMemo(
        () =>
            editing
                ? toStringValues(
                      buildValues
                          ? buildValues(editing)
                          : defaultValues(fields, editing),
                  )
                : {},
        [editing, fields, buildValues],
    );

    return (
        <>
            <Head title={title} />

            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="flex flex-row items-start justify-between space-y-0">
                        <div>
                            <CardTitle>{title}</CardTitle>
                            {description && (
                                <CardDescription>{description}</CardDescription>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            {headerExtra}
                            {can.create && (
                                <Button
                                    size="sm"
                                    onClick={() => setCreating(true)}
                                >
                                    <Plus className="size-4" />
                                    {createLabel ?? 'Tambah'}
                                </Button>
                            )}
                        </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                        <div className="flex flex-wrap items-center gap-3">
                            {!hideSearch && (
                                <div className="relative max-w-sm flex-1">
                                    <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        value={search}
                                        onChange={(e) =>
                                            setSearch(e.target.value)
                                        }
                                        placeholder={searchPlaceholder}
                                        className="pl-8"
                                    />
                                </div>
                            )}
                            {filterBar}
                        </div>

                        <div className="overflow-x-auto rounded-md border">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/50 text-left">
                                    <tr>
                                        {columns.map((column) => (
                                            <th
                                                key={column.header}
                                                className={cn(
                                                    'px-3 py-2 font-medium whitespace-nowrap',
                                                    column.className,
                                                )}
                                            >
                                                {column.header}
                                            </th>
                                        ))}
                                        {(can.update ||
                                            can.delete ||
                                            extraRowActions) && (
                                            <th className="px-3 py-2 text-right font-medium whitespace-nowrap">
                                                Aksi
                                            </th>
                                        )}
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={columns.length + 1}
                                                className="px-3 py-8 text-center text-muted-foreground"
                                            >
                                                {emptyText}
                                            </td>
                                        </tr>
                                    ) : (
                                        rows.data.map((row) => (
                                            <tr
                                                key={row.id}
                                                className="border-t hover:bg-muted/30"
                                            >
                                                {columns.map(
                                                    (column, index) => (
                                                        <td
                                                            key={column.header}
                                                            className={cn(
                                                                'px-3 py-2 align-middle',
                                                                index === 0 &&
                                                                    'font-medium',
                                                                column.className,
                                                            )}
                                                        >
                                                            {column.cell(row)}
                                                        </td>
                                                    ),
                                                )}
                                                {(can.update ||
                                                    can.delete ||
                                                    extraRowActions) && (
                                                    <td className="px-3 py-2 text-right whitespace-nowrap">
                                                        <div className="inline-flex items-center gap-1">
                                                            {extraRowActions?.(
                                                                row,
                                                            )}
                                                            {can.update && (
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    className="size-8"
                                                                    onClick={() =>
                                                                        setEditing(
                                                                            row,
                                                                        )
                                                                    }
                                                                    title={
                                                                        editLabel ??
                                                                        'Ubah'
                                                                    }
                                                                >
                                                                    <Pencil className="size-4" />
                                                                </Button>
                                                            )}
                                                            {can.delete && (
                                                                <Button
                                                                    variant="ghost"
                                                                    size="icon"
                                                                    className="size-8 text-red-600 hover:text-red-700"
                                                                    onClick={() =>
                                                                        setDeleting(
                                                                            row,
                                                                        )
                                                                    }
                                                                    title="Hapus"
                                                                >
                                                                    <Trash2 className="size-4" />
                                                                </Button>
                                                            )}
                                                        </div>
                                                    </td>
                                                )}
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                            <span>
                                {rows.total > 0
                                    ? `Menampilkan ${rows.from}–${rows.to} dari ${rows.total} data`
                                    : '0 data'}
                            </span>
                            <div className="flex items-center gap-1">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={rows.current_page <= 1}
                                    onClick={() => {
                                        const url = previousPageUrl(rows.links);
                                        if (url) {
                                            router.get(
                                                url,
                                                {},
                                                {
                                                    preserveState: true,
                                                    preserveScroll: true,
                                                },
                                            );
                                        }
                                    }}
                                >
                                    Sebelumnya
                                </Button>
                                <span className="px-2">
                                    Halaman {rows.current_page} /{' '}
                                    {rows.last_page}
                                </span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={
                                        rows.current_page >= rows.last_page
                                    }
                                    onClick={() => {
                                        const url = nextPageUrl(rows.links);
                                        if (url) {
                                            router.get(
                                                url,
                                                {},
                                                {
                                                    preserveState: true,
                                                    preserveScroll: true,
                                                },
                                            );
                                        }
                                    }}
                                >
                                    Berikutnya
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {can.create && (
                <FormDialog
                    key="create"
                    open={creating}
                    onClose={() => setCreating(false)}
                    title={createLabel ?? `Tambah ${title}`}
                    fields={fields}
                    values={createValues}
                    action={resource}
                    method="post"
                />
            )}

            {can.update && editing && (
                <FormDialog
                    key={`edit-${editing.id}`}
                    open
                    onClose={() => setEditing(null)}
                    title={editLabel ?? `Ubah ${title}`}
                    fields={fields}
                    values={editValues}
                    action={`${resource}/${editing.id}`}
                    method="put"
                />
            )}

            {can.delete && deleting && (
                <DeleteDialog
                    row={deleting}
                    onClose={() => setDeleting(null)}
                    action={`${resource}/${deleting.id}`}
                    label={
                        deleteLabel
                            ? deleteLabel(deleting)
                            : `Data #${deleting.id}`
                    }
                />
            )}
        </>
    );
}
