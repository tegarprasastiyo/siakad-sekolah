import { FormEvent, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    Check,
    ChevronDown,
    CircleHelp,
    FilePlus2,
    Pencil,
    Save,
    Trash2,
} from 'lucide-react';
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
import { useCan } from '@/hooks/use-can';
import type { SelectOption } from '@/types';

type Template = {
    id: number;
    code: string;
    classification_code: string | null;
    name: string;
    description: string | null;
    subject_template: string;
    body_template: string;
    is_active: boolean;
    is_system: boolean;
    usage_count: number;
};
type Draft = {
    classification_code: string;
    name: string;
    description: string;
    subject_template: string;
    body_template: string;
    is_active: boolean;
};
type Form = ReturnType<typeof useForm<Draft>>;
const empty: Draft = {
    classification_code: '',
    name: '',
    description: '',
    subject_template: '',
    body_template: '',
    is_active: true,
};
const groups = [
    {
        title: 'Data siswa dan wali (terisi otomatis)',
        tokens: [
            ['nama_siswa', 'Nama siswa'],
            ['nis', 'NIS'],
            ['nisn', 'NISN'],
            ['jenis_kelamin', 'Jenis kelamin'],
            ['tempat_lahir', 'Tempat lahir'],
            ['tanggal_lahir', 'Tanggal lahir'],
            ['kelas', 'Kelas'],
            ['program_keahlian', 'Program keahlian'],
            ['alamat_siswa', 'Alamat siswa'],
            ['nama_wali', 'Nama orang tua/wali'],
            ['alamat_wali', 'Alamat wali'],
        ],
    },
    {
        title: 'Data sekolah (terisi otomatis)',
        tokens: [
            ['nama_sekolah', 'Nama sekolah'],
            ['tahun_pelajaran', 'Tahun pelajaran'],
        ],
    },
    {
        title: 'Data yang diisi saat membuat surat',
        tokens: [
            ['keperluan', 'Keperluan'],
            ['hari_tanggal', 'Hari/tanggal'],
            ['waktu', 'Waktu'],
            ['tempat', 'Tempat'],
            ['nama_petugas', 'Nama petugas'],
            ['jabatan_petugas', 'Jabatan petugas'],
            ['uraian_tugas', 'Uraian tugas'],
        ],
    },
] as const;

function TemplateEditor({
    form,
    onSubmit,
    saveLabel,
    codes,
}: {
    codes: SelectOption[];
    form: Form;
    onSubmit: (event: FormEvent) => void;
    saveLabel: string;
}) {
    const appendToken = (token: string) =>
        form.setData(
            'body_template',
            `${form.data.body_template}${form.data.body_template ? ' ' : ''}{{${token}}}`,
        );
    return (
        <form onSubmit={onSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                    <Label htmlFor="template-name">
                        Nama format <span className="text-destructive">*</span>
                    </Label>
                    <Input
                        id="template-name"
                        value={form.data.name}
                        onChange={(e) => form.setData('name', e.target.value)}
                        placeholder="Contoh: Surat Izin Kegiatan"
                        required
                    />
                    <p className="text-xs text-muted-foreground">
                        Nama ini akan dipilih saat membuat surat.
                    </p>
                    {form.errors.name && (
                        <p className="text-xs text-destructive">
                            {form.errors.name}
                        </p>
                    )}
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="template-description">Keterangan</Label>
                    <Input
                        id="template-description"
                        value={form.data.description}
                        onChange={(e) =>
                            form.setData('description', e.target.value)
                        }
                        placeholder="Contoh: Untuk izin mengikuti lomba"
                    />
                    <p className="text-xs text-muted-foreground">
                        Bantu pengguna mengenali kapan format ini digunakan.
                    </p>
                </div>
                <div className="grid gap-2 sm:col-span-2">
                    <Label htmlFor="template-code">Kode surat bawaan</Label>
                    <select
                        id="template-code"
                        className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                        value={form.data.classification_code}
                        onChange={(e) =>
                            form.setData('classification_code', e.target.value)
                        }
                    >
                        <option value="">— Pilih saat membuat surat —</option>
                        {codes.map((code) => (
                            <option key={code.value} value={code.value}>
                                {code.label}
                            </option>
                        ))}
                    </select>
                    <p className="text-xs text-muted-foreground">
                        Dipakai otomatis pada nomor surat, misalnya 007 /{' '}
                        {form.data.classification_code || '400.3.5.02'} / SMK AS
                        SYIFA / XII / 2026.
                    </p>
                </div>
            </div>
            <div className="grid gap-2">
                <Label htmlFor="template-subject">
                    Judul atau perihal surat{' '}
                    <span className="text-destructive">*</span>
                </Label>
                <Input
                    id="template-subject"
                    value={form.data.subject_template}
                    onChange={(e) =>
                        form.setData('subject_template', e.target.value)
                    }
                    placeholder="Contoh: Surat Izin Kegiatan — {{nama_siswa}}"
                    required
                />
                {form.errors.subject_template && (
                    <p className="text-xs text-destructive">
                        {form.errors.subject_template}
                    </p>
                )}
            </div>
            <div className="grid gap-2">
                <Label htmlFor="template-body">
                    Isi surat <span className="text-destructive">*</span>
                </Label>
                <textarea
                    id="template-body"
                    className="min-h-56 w-full rounded-md border border-input bg-background px-3 py-2 text-sm leading-relaxed shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    value={form.data.body_template}
                    onChange={(e) =>
                        form.setData('body_template', e.target.value)
                    }
                    placeholder={
                        'Kepada {{nama_wali}}\nDi tempat\n\nDengan hormat, ...'
                    }
                    required
                />
                <p className="text-xs text-muted-foreground">
                    Tulis isi surat dengan kalimat biasa. Gunakan placeholder di
                    bawah untuk data yang berubah-ubah.
                </p>
                {form.errors.body_template && (
                    <p className="text-xs text-destructive">
                        {form.errors.body_template}
                    </p>
                )}
            </div>
            <details className="group rounded-lg border bg-muted/20">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-3 text-sm font-medium">
                    <span className="inline-flex items-center gap-2">
                        <CircleHelp className="size-4 text-primary" />
                        Panduan placeholder dan data otomatis
                    </span>
                    <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
                </summary>
                <div className="space-y-4 border-t p-3">
                    {groups.map((group) => (
                        <div key={group.title}>
                            <h3 className="mb-2 text-xs font-semibold text-muted-foreground">
                                {group.title}
                            </h3>
                            <div className="flex flex-wrap gap-2">
                                {group.tokens.map(([token, label]) => (
                                    <button
                                        type="button"
                                        key={token}
                                        onClick={() => appendToken(token)}
                                        title={`Tambahkan {{${token}}} ke akhir isi surat`}
                                        className="rounded-md border bg-background px-2 py-1 text-xs hover:border-primary hover:text-primary"
                                    >
                                        <span className="font-medium">
                                            {label}
                                        </span>
                                        <span className="ml-1 text-muted-foreground">
                                            + Tambah
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))}
                    <p className="text-xs leading-relaxed text-muted-foreground">
                        Klik “+ Tambah” untuk memasukkan penanda ke akhir isi
                        surat. Penanda seperti {'{{nama_siswa}}'} akan diganti
                        data siswa; kolom lain akan diminta saat surat dibuat.
                    </p>
                </div>
            </details>
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3">
                <input
                    type="checkbox"
                    className="mt-0.5 size-4 accent-primary"
                    checked={form.data.is_active}
                    onChange={(e) =>
                        form.setData('is_active', e.target.checked)
                    }
                />
                <span>
                    <span className="block text-sm font-medium">
                        Format siap digunakan
                    </span>
                    <span className="text-xs text-muted-foreground">
                        Matikan pilihan ini untuk menyembunyikan format dari
                        pembuat surat.
                    </span>
                </span>
            </label>
            <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={form.processing}>
                    <Save className="mr-2 size-4" />
                    {form.processing ? 'Menyimpan…' : saveLabel}
                </Button>
            </div>
        </form>
    );
}

export default function LetterTemplatesPage({
    templates,
    codes,
}: {
    templates: Template[];
    codes: SelectOption[];
}) {
    const can = useCan();
    const canCreate = can('letter_templates.create');
    const canUpdate = can('letter_templates.update');
    const canDelete = can('letter_templates.delete');
    const [showCreate, setShowCreate] = useState(false);
    const [editing, setEditing] = useState<number | null>(null);
    const create = useForm<Draft>(empty);
    const edit = useForm<Draft>(empty);
    const submitCreate = (event: FormEvent) => {
        event.preventDefault();
        create.post('/letters/format', {
            preserveScroll: true,
            onSuccess: () => {
                create.reset();
                setShowCreate(false);
            },
        });
    };
    const startEdit = (template: Template) => {
        setEditing(template.id);
        edit.setData({
            classification_code: template.classification_code ?? '',
            name: template.name,
            description: template.description ?? '',
            subject_template: template.subject_template,
            body_template: template.body_template,
            is_active: template.is_active,
        });
    };
    const submitEdit = (event: FormEvent) => {
        event.preventDefault();
        if (editing)
            edit.put(`/letters/format/${editing}`, {
                preserveScroll: true,
                onSuccess: () => setEditing(null),
            });
    };
    return (
        <>
            <Head title="Format Surat" />
            <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
                <div>
                    <Link
                        href="/letters/buat"
                        className="mb-3 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="size-4" />
                        Kembali ke buat surat
                    </Link>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Format surat
                    </h1>
                    <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                        Atur pola surat yang bisa dipakai berulang. Pilih format
                        saat membuat surat; data yang berubah akan diisi
                        otomatis atau diminta dari pengguna.
                    </p>
                </div>
                <div className="grid gap-3 md:grid-cols-3">
                    <div className="rounded-lg border bg-card p-4">
                        <span className="text-xs font-medium text-muted-foreground">
                            JUMLAH FORMAT
                        </span>
                        <p className="mt-1 text-2xl font-semibold">
                            {templates.length}
                        </p>
                    </div>
                    <div className="rounded-lg border bg-card p-4">
                        <span className="text-xs font-medium text-muted-foreground">
                            SIAP DIGUNAKAN
                        </span>
                        <p className="mt-1 text-2xl font-semibold">
                            {templates.filter((item) => item.is_active).length}
                        </p>
                    </div>
                    <div className="rounded-lg border bg-card p-4">
                        <span className="text-xs font-medium text-muted-foreground">
                            FORMAT BUATAN SEKOLAH
                        </span>
                        <p className="mt-1 text-2xl font-semibold">
                            {templates.filter((item) => !item.is_system).length}
                        </p>
                    </div>
                </div>
                <Card>
                    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
                        <div>
                            <CardTitle>Daftar format</CardTitle>
                            <CardDescription>
                                Format bawaan dapat disunting. Format yang sudah
                                pernah dipakai tetap tersimpan di arsip.
                            </CardDescription>
                        </div>
                        {canCreate && (
                            <Button
                                onClick={() => setShowCreate((value) => !value)}
                            >
                                <FilePlus2 className="mr-2 size-4" />
                                {showCreate
                                    ? 'Tutup formulir'
                                    : 'Tambah format'}
                            </Button>
                        )}
                    </CardHeader>
                    {showCreate && canCreate && (
                        <CardContent className="border-t pt-5">
                            <div className="mb-5">
                                <h2 className="font-medium">Format baru</h2>
                                <p className="text-sm text-muted-foreground">
                                    Isi nama dan pola surat. Kamu bisa
                                    mengubahnya nanti.
                                </p>
                            </div>
                            <TemplateEditor
                                form={create}
                                codes={codes}
                                onSubmit={submitCreate}
                                saveLabel="Simpan format"
                            />
                        </CardContent>
                    )}
                    <CardContent
                        className={`grid gap-3 ${showCreate ? 'border-t pt-5' : ''}`}
                    >
                        {templates.length === 0 ? (
                            <div className="rounded-lg border border-dashed p-8 text-center">
                                <p className="font-medium">
                                    Belum ada format surat
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Tambahkan format untuk mulai membuat surat
                                    digital.
                                </p>
                            </div>
                        ) : (
                            templates.map((template) => (
                                <div
                                    key={template.id}
                                    className="rounded-lg border bg-card"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3 p-4">
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="font-semibold">
                                                    {template.name}
                                                </h3>
                                                <span
                                                    className={`rounded-full px-2 py-0.5 text-xs ${template.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-muted text-muted-foreground'}`}
                                                >
                                                    {template.is_active
                                                        ? 'Aktif'
                                                        : 'Disembunyikan'}
                                                </span>
                                                {template.is_system && (
                                                    <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs text-sky-800">
                                                        Bawaan
                                                    </span>
                                                )}
                                            </div>
                                            <p className="mt-1 text-sm text-muted-foreground">
                                                {template.description ||
                                                    'Belum ada keterangan.'}
                                            </p>
                                            <p className="mt-2 text-xs text-muted-foreground">
                                                Dipakai pada{' '}
                                                {template.usage_count} surat
                                            </p>
                                        </div>
                                        <div className="flex gap-2">
                                            {canUpdate && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        editing === template.id
                                                            ? setEditing(null)
                                                            : startEdit(
                                                                  template,
                                                              )
                                                    }
                                                >
                                                    <Pencil className="mr-1.5 size-3.5" />
                                                    {editing === template.id
                                                        ? 'Batal'
                                                        : 'Ubah format'}
                                                </Button>
                                            )}
                                            {canDelete &&
                                                !template.is_system &&
                                                template.usage_count === 0 && (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="text-destructive"
                                                        aria-label={`Hapus format ${template.name}`}
                                                        onClick={() => {
                                                            if (
                                                                confirm(
                                                                    `Hapus format “${template.name}”?`,
                                                                )
                                                            )
                                                                router.delete(
                                                                    `/letters/format/${template.id}`,
                                                                    {
                                                                        preserveScroll: true,
                                                                    },
                                                                );
                                                        }}
                                                    >
                                                        <Trash2 className="size-4" />
                                                    </Button>
                                                )}
                                        </div>
                                    </div>
                                    {canUpdate && editing === template.id && (
                                        <div className="border-t p-4">
                                            <TemplateEditor
                                                form={edit}
                                                codes={codes}
                                                onSubmit={submitEdit}
                                                saveLabel="Simpan perubahan"
                                            />
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </CardContent>
                </Card>
                <div className="flex justify-end">
                    <Button asChild variant="outline">
                        <Link href="/letters/buat">
                            <Check className="mr-2 size-4" />
                            Selesai, buat surat
                        </Link>
                    </Button>
                </div>
            </div>
        </>
    );
}
LetterTemplatesPage.layout = {
    breadcrumbs: [
        { title: 'Tata Usaha', href: '/letters' },
        { title: 'Format Surat', href: '/letters/format' },
    ],
};
