import { Head, router, useForm } from '@inertiajs/react';
import type { ReactNode } from 'react';
import {
    Building2,
    Camera,
    GraduationCap,
    Landmark,
    Network,
    Pencil,
    Plus,
    Save,
    ShieldCheck,
    Trash2,
    Users,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { SiakadDashboardLayout } from '@/layouts/app/siakad-dashboard-layout';

type Person = {
    title: string;
    name: string | null;
    photo_path?: string | null;
    photo_url?: string | null;
};
type RosterPerson = Person & { id: number };
type Department = { title: string; items: Person[] };
type Structure = {
    leadership: Person[];
    committee: Person;
    vicePrincipals: Person[];
    departments: Department[];
    rosterPhotos?: {
        teachers?: Record<
            string,
            { photo_path?: string | null; photo_url?: string | null }
        >;
        supportStaff?: Record<
            string,
            { photo_path?: string | null; photo_url?: string | null }
        >;
    };
};
type Props = {
    structure: Structure;
    teachers: RosterPerson[];
    supportStaff: RosterPerson[];
    canEdit: boolean;
};

function SectionHeading({
    id,
    icon: Icon,
    title,
    description,
    count,
}: {
    id: string;
    icon: typeof Users;
    title: string;
    description: string;
    count?: number;
}) {
    return (
        <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/[0.07] text-primary">
                <Icon className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                    <h2
                        id={id}
                        className="text-base font-semibold tracking-tight sm:text-lg"
                    >
                        {title}
                    </h2>
                    {count !== undefined && (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                            {count}
                        </span>
                    )}
                </div>
                <p className="mt-1 text-sm leading-5 text-muted-foreground">
                    {description}
                </p>
            </div>
        </div>
    );
}

function PersonCard({
    person,
    icon: Icon = Users,
    featured = false,
    editing = false,
    onChange,
    photoPath,
    photoEnabled = false,
}: {
    person: Person;
    icon?: typeof Users;
    featured?: boolean;
    editing?: boolean;
    onChange?: (value: Person) => void;
    photoPath?: string;
    photoEnabled?: boolean;
}) {
    const [previewUrl, setPreviewUrl] = useState<string | null>(
        person.photo_url ?? null,
    );
    const [uploading, setUploading] = useState(false);

    useEffect(() => {
        setPreviewUrl(person.photo_url ?? null);
    }, [person.photo_url]);

    useEffect(() => {
        if (!previewUrl?.startsWith('blob:')) return;
        return () => URL.revokeObjectURL(previewUrl);
    }, [previewUrl]);

    const choosePhoto = (file?: File) => {
        if (file && photoPath) {
            setPreviewUrl(URL.createObjectURL(file));
            setUploading(true);
            const data = new FormData();
            data.append('path', photoPath);
            data.append('photo', file);
            router.post('/struktur-organisasi/foto', data, {
                forceFormData: true,
                preserveScroll: true,
                onError: () => setPreviewUrl(person.photo_url ?? null),
                onFinish: () => setUploading(false),
            });
        }
    };

    return (
        <Card
            className={
                featured
                    ? 'border-primary/30 bg-primary/[0.03] shadow-sm'
                    : 'h-full'
            }
        >
            <CardContent className="flex h-full items-start gap-3 p-4 sm:p-5">
                {previewUrl ? (
                    <div className="relative size-14 shrink-0">
                        <img
                            src={previewUrl}
                            alt={`Foto ${person.name || person.title}`}
                            className="size-14 rounded-full border object-cover"
                            onError={() => setPreviewUrl(null)}
                        />
                        {uploading && (
                            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 text-[9px] font-medium text-white">
                                Upload…
                            </span>
                        )}
                    </div>
                ) : (
                    <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <Icon className="size-6" />
                    </span>
                )}
                <div className="min-w-0 flex-1 space-y-2">
                    {editing ? (
                        <>
                            <Input
                                aria-label="Jabatan"
                                value={person.title}
                                onChange={(event) =>
                                    onChange?.({
                                        ...person,
                                        title: event.target.value,
                                    })
                                }
                                placeholder="Jabatan"
                            />
                            <Input
                                aria-label="Nama"
                                value={person.name ?? ''}
                                onChange={(event) =>
                                    onChange?.({
                                        ...person,
                                        name: event.target.value,
                                    })
                                }
                                placeholder="Nama lengkap"
                            />
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                                <label
                                    className={`inline-flex cursor-pointer items-center rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted ${!photoEnabled ? 'cursor-not-allowed opacity-50' : ''}`}
                                >
                                    {previewUrl ? 'Ganti foto' : 'Tambah foto'}
                                    <input
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        className="sr-only"
                                        disabled={!photoEnabled}
                                        onChange={(event) => {
                                            choosePhoto(
                                                event.target.files?.[0],
                                            );
                                            event.currentTarget.value = '';
                                        }}
                                    />
                                </label>
                                {previewUrl && photoEnabled && photoPath && (
                                    <button
                                        type="button"
                                        className="text-xs text-destructive hover:underline"
                                        onClick={() =>
                                            router.delete(
                                                '/struktur-organisasi/foto',
                                                {
                                                    data: { path: photoPath },
                                                    preserveScroll: true,
                                                },
                                            )
                                        }
                                    >
                                        Hapus foto
                                    </button>
                                )}
                                {!photoEnabled && (
                                    <span className="text-xs text-muted-foreground">
                                        Simpan perubahan sebelum unggah foto.
                                    </span>
                                )}
                            </div>
                        </>
                    ) : (
                        <>
                            <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                {person.title}
                            </p>
                            <p className="leading-snug font-semibold break-words">
                                {person.name || 'Nama belum dicantumkan'}
                            </p>
                        </>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

function RosterPhotoCard({
    person,
    path,
    canEdit,
}: {
    person: RosterPerson;
    path: string;
    canEdit: boolean;
}) {
    const [previewUrl, setPreviewUrl] = useState<string | null>(
        person.photo_url ?? null,
    );
    const [uploading, setUploading] = useState(false);

    useEffect(
        () => setPreviewUrl(person.photo_url ?? null),
        [person.photo_url],
    );
    useEffect(() => {
        if (!previewUrl?.startsWith('blob:')) return;
        return () => URL.revokeObjectURL(previewUrl);
    }, [previewUrl]);

    const upload = (file?: File) => {
        if (!file) return;
        setPreviewUrl(URL.createObjectURL(file));
        setUploading(true);
        const data = new FormData();
        data.append('path', path);
        data.append('photo', file);
        router.post('/struktur-organisasi/foto', data, {
            forceFormData: true,
            preserveScroll: true,
            onError: () => setPreviewUrl(person.photo_url ?? null),
            onFinish: () => setUploading(false),
        });
    };

    return (
        <Card className="h-full border-border/70 shadow-sm transition-colors hover:border-primary/30">
            <CardContent className="flex items-center gap-4 p-4">
                {previewUrl ? (
                    <div className="relative size-16 shrink-0 overflow-hidden rounded-xl border bg-muted">
                        <img
                            src={previewUrl}
                            alt={`Foto ${person.name}`}
                            className="size-full object-cover"
                            onError={() => setPreviewUrl(null)}
                        />
                        {uploading && (
                            <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-[10px] font-medium text-white">
                                Upload…
                            </span>
                        )}
                    </div>
                ) : (
                    <span className="flex size-16 shrink-0 items-center justify-center rounded-xl border border-dashed bg-muted/50 text-muted-foreground">
                        <Users className="size-6" />
                    </span>
                )}
                <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">
                        {person.title}
                    </p>
                    <p className="mt-1 text-sm leading-snug font-semibold break-words sm:text-[15px]">
                        {person.name}
                    </p>
                    {canEdit && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-3">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-primary transition focus-within:ring-2 focus-within:ring-ring hover:bg-primary/10">
                                <Camera className="size-3.5" />
                                {previewUrl ? 'Ganti foto' : 'Tambah foto'}
                                <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    className="sr-only"
                                    onChange={(event) => {
                                        upload(event.target.files?.[0]);
                                        event.currentTarget.value = '';
                                    }}
                                />
                            </label>
                            {previewUrl && (
                                <button
                                    type="button"
                                    className="text-xs text-destructive hover:underline"
                                    onClick={() =>
                                        router.delete(
                                            '/struktur-organisasi/foto',
                                            {
                                                data: { path },
                                                preserveScroll: true,
                                            },
                                        )
                                    }
                                >
                                    Hapus foto
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

export default function OrganizationStructurePage({
    structure,
    teachers,
    supportStaff,
    canEdit,
}: Props) {
    const [editing, setEditing] = useState(false);
    const [unsaved, setUnsaved] = useState(false);
    const form = useForm({ structure });
    const data = form.data.structure;
    const setStructure = (next: Structure) => {
        form.setData('structure', next);
        setUnsaved(true);
    };
    useEffect(() => {
        if (!unsaved) form.setData('structure', structure);
    }, [structure, unsaved]);
    const setLeadership = (index: number, person: Person) =>
        setStructure({
            ...data,
            leadership: data.leadership.map((row, rowIndex) =>
                rowIndex === index ? person : row,
            ),
        });
    const setVicePrincipal = (index: number, person: Person) =>
        setStructure({
            ...data,
            vicePrincipals: data.vicePrincipals.map((row, rowIndex) =>
                rowIndex === index ? person : row,
            ),
        });
    const setDepartmentTitle = (index: number, title: string) =>
        setStructure({
            ...data,
            departments: data.departments.map((row, rowIndex) =>
                rowIndex === index ? { ...row, title } : row,
            ),
        });
    const setDepartmentPerson = (
        departmentIndex: number,
        personIndex: number,
        person: Person,
    ) =>
        setStructure({
            ...data,
            departments: data.departments.map((department, index) =>
                index === departmentIndex
                    ? {
                          ...department,
                          items: department.items.map((row, rowIndex) =>
                              rowIndex === personIndex ? person : row,
                          ),
                      }
                    : department,
            ),
        });
    const save = () =>
        form.post('/struktur-organisasi', {
            preserveScroll: true,
            onSuccess: () => {
                setUnsaved(false);
                setEditing(false);
            },
        });
    const satpamCount = supportStaff.filter(
        (person) => person.title === 'Satpam',
    ).length;
    const csCount = supportStaff.filter(
        (person) => person.title === 'Customer Service',
    ).length;

    return (
        <>
            <Head title="Struktur Organisasi" />
            <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-5 pb-8 sm:px-6 lg:px-8">
                <header className="dashboard-glass-panel overflow-hidden rounded-2xl shadow-sm">
                    <div className="flex flex-col justify-between gap-5 border-l-4 border-primary p-5 sm:flex-row sm:items-center sm:p-7">
                        <div className="min-w-0">
                            <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
                                Data Master{' '}
                                <span className="px-1 text-muted-foreground">
                                    /
                                </span>{' '}
                                Profil Sekolah
                            </p>
                            <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                                Struktur Organisasi
                            </h1>
                            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                                Atur bagan sekolah dan foto personel. Data Guru,
                                Satpam, dan CS mengikuti daftar aktif dari Data
                                Master.
                            </p>
                        </div>
                        {canEdit &&
                            (editing ? (
                                <div className="flex shrink-0 gap-2">
                                    <Button
                                        variant="outline"
                                        onClick={() => {
                                            form.setData(
                                                'structure',
                                                structure,
                                            );
                                            setUnsaved(false);
                                            setEditing(false);
                                        }}
                                    >
                                        <X className="mr-2 size-4" />
                                        Batal
                                    </Button>
                                    <Button
                                        onClick={save}
                                        disabled={form.processing}
                                    >
                                        <Save className="mr-2 size-4" />
                                        {form.processing
                                            ? 'Menyimpan…'
                                            : 'Simpan perubahan'}
                                    </Button>
                                </div>
                            ) : (
                                <Button
                                    className="shrink-0"
                                    onClick={() => setEditing(true)}
                                >
                                    <Pencil className="mr-2 size-4" />
                                    Edit struktur
                                </Button>
                            ))}
                    </div>
                    <div className="grid grid-cols-3 divide-x border-t bg-muted/20">
                        <div className="px-4 py-3 sm:px-6">
                            <p className="text-xl font-semibold tabular-nums">
                                {teachers.length}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                Guru aktif
                            </p>
                        </div>
                        <div className="px-4 py-3 sm:px-6">
                            <p className="text-xl font-semibold tabular-nums">
                                {satpamCount}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                Satpam aktif
                            </p>
                        </div>
                        <div className="px-4 py-3 sm:px-6">
                            <p className="text-xl font-semibold tabular-nums">
                                {csCount}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                CS aktif
                            </p>
                        </div>
                    </div>
                </header>

                <nav
                    aria-label="Navigasi struktur organisasi"
                    className="flex gap-2 overflow-x-auto pb-1"
                >
                    {[
                        ['#pimpinan', 'Pimpinan'],
                        ['#wakil', 'Wakil Kepala'],
                        ['#unit-kerja', 'Unit kerja'],
                        ['#guru', 'Guru'],
                        ['#layanan', 'Satpam & CS'],
                    ].map(([href, label]) => (
                        <a
                            key={href}
                            href={href}
                            className="shrink-0 rounded-full border bg-card px-3.5 py-2 text-sm font-medium text-muted-foreground transition hover:border-primary/30 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                            {label}
                        </a>
                    ))}
                </nav>

                <section
                    id="pimpinan"
                    aria-labelledby="leadership-title"
                    className="dashboard-glass-panel scroll-mt-24 space-y-5 rounded-2xl p-4 sm:p-6"
                >
                    <SectionHeading
                        id="leadership-title"
                        icon={Landmark}
                        title="Pimpinan Sekolah"
                        description="Pimpinan yayasan, kepala sekolah, dan komite."
                        count={data.leadership.length + 1}
                    />
                    <div className="mx-auto grid max-w-4xl gap-3">
                        {data.leadership.slice(0, 1).map((person, index) => (
                            <PersonCard
                                key={`leadership-${index}`}
                                person={person}
                                icon={Building2}
                                featured
                                editing={editing}
                                photoPath={`leadership.${index}`}
                                photoEnabled={!unsaved && !form.processing}
                                onChange={(value) =>
                                    setLeadership(index, value)
                                }
                            />
                        ))}
                    </div>
                    <div className="mx-auto grid max-w-4xl gap-3 sm:grid-cols-2">
                        {data.leadership.slice(1).map((person, offset) => {
                            const index = offset + 1;
                            return (
                                <PersonCard
                                    key={`leadership-${index}`}
                                    person={person}
                                    icon={Building2}
                                    featured
                                    editing={editing}
                                    photoPath={`leadership.${index}`}
                                    photoEnabled={!unsaved && !form.processing}
                                    onChange={(value) =>
                                        setLeadership(index, value)
                                    }
                                />
                            );
                        })}
                        <PersonCard
                            person={data.committee}
                            icon={Users}
                            editing={editing}
                            photoPath="committee"
                            photoEnabled={!unsaved && !form.processing}
                            onChange={(value) =>
                                setStructure({ ...data, committee: value })
                            }
                        />
                    </div>
                </section>

                <section
                    id="wakil"
                    aria-labelledby="vice-title"
                    className="dashboard-glass-panel scroll-mt-24 space-y-5 rounded-2xl p-4 sm:p-6"
                >
                    <SectionHeading
                        id="vice-title"
                        icon={Network}
                        title="Wakil Kepala Sekolah"
                        description="Pembagian tanggung jawab bidang di sekolah."
                        count={data.vicePrincipals.length}
                    />
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {data.vicePrincipals.map((person, index) => (
                            <div key={`vice-${index}`} className="relative">
                                <PersonCard
                                    person={person}
                                    editing={editing}
                                    photoPath={`vicePrincipals.${index}`}
                                    photoEnabled={!unsaved && !form.processing}
                                    onChange={(value) =>
                                        setVicePrincipal(index, value)
                                    }
                                />
                                {editing && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label="Hapus jabatan"
                                        className="absolute top-2 right-2 size-7"
                                        onClick={() =>
                                            setStructure({
                                                ...data,
                                                vicePrincipals:
                                                    data.vicePrincipals.filter(
                                                        (_, rowIndex) =>
                                                            rowIndex !== index,
                                                    ),
                                            })
                                        }
                                    >
                                        <Trash2 className="size-4 text-destructive" />
                                    </Button>
                                )}
                            </div>
                        ))}
                    </div>
                    {editing && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                                setStructure({
                                    ...data,
                                    vicePrincipals: [
                                        ...data.vicePrincipals,
                                        { title: 'Wakil Kepala', name: '' },
                                    ],
                                })
                            }
                        >
                            <Plus className="mr-2 size-4" />
                            Tambah Wakil Kepala
                        </Button>
                    )}
                </section>

                <section
                    id="unit-kerja"
                    aria-labelledby="units-title"
                    className="dashboard-glass-panel scroll-mt-24 space-y-5 rounded-2xl p-4 sm:p-6"
                >
                    <SectionHeading
                        id="units-title"
                        icon={GraduationCap}
                        title="Jurusan dan Unit Kerja"
                        description="Kelompok kerja dan layanan sekolah yang dapat disesuaikan."
                        count={data.departments.length}
                    />
                    <div className="grid items-start gap-3 lg:grid-cols-2 2xl:grid-cols-3">
                        {data.departments.map((department, departmentIndex) => (
                            <Card
                                key={`department-${departmentIndex}`}
                                className="overflow-hidden border-border/70 shadow-sm"
                            >
                                <CardHeader className="border-b bg-muted/20 px-4 py-3">
                                    {editing ? (
                                        <div className="flex gap-2">
                                            <Input
                                                aria-label="Nama kelompok"
                                                value={department.title}
                                                onChange={(event) =>
                                                    setDepartmentTitle(
                                                        departmentIndex,
                                                        event.target.value,
                                                    )
                                                }
                                            />
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label="Hapus kelompok"
                                                onClick={() =>
                                                    setStructure({
                                                        ...data,
                                                        departments:
                                                            data.departments.filter(
                                                                (_, index) =>
                                                                    index !==
                                                                    departmentIndex,
                                                            ),
                                                    })
                                                }
                                            >
                                                <Trash2 className="size-4 text-destructive" />
                                            </Button>
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-between gap-3">
                                            <CardTitle className="text-sm font-semibold sm:text-base">
                                                {department.title}
                                            </CardTitle>
                                            <span className="shrink-0 rounded-full bg-background px-2 py-0.5 text-xs text-muted-foreground">
                                                {department.items.length} posisi
                                            </span>
                                        </div>
                                    )}
                                </CardHeader>
                                <CardContent className="grid gap-3 p-3">
                                    {department.items.map(
                                        (person, personIndex) => (
                                            <div
                                                key={`person-${departmentIndex}-${personIndex}`}
                                                className="relative"
                                            >
                                                <PersonCard
                                                    person={person}
                                                    editing={editing}
                                                    photoPath={`departments.${departmentIndex}.items.${personIndex}`}
                                                    photoEnabled={
                                                        !unsaved &&
                                                        !form.processing
                                                    }
                                                    onChange={(value) =>
                                                        setDepartmentPerson(
                                                            departmentIndex,
                                                            personIndex,
                                                            value,
                                                        )
                                                    }
                                                />
                                                {editing && (
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        aria-label="Hapus jabatan"
                                                        className="absolute top-2 right-2 z-10 size-7 bg-card/90"
                                                        onClick={() =>
                                                            setStructure({
                                                                ...data,
                                                                departments:
                                                                    data.departments.map(
                                                                        (
                                                                            row,
                                                                            index,
                                                                        ) =>
                                                                            index ===
                                                                            departmentIndex
                                                                                ? {
                                                                                      ...row,
                                                                                      items: row.items.filter(
                                                                                          (
                                                                                              _,
                                                                                              itemIndex,
                                                                                          ) =>
                                                                                              itemIndex !==
                                                                                              personIndex,
                                                                                      ),
                                                                                  }
                                                                                : row,
                                                                    ),
                                                            })
                                                        }
                                                    >
                                                        <Trash2 className="size-4 text-destructive" />
                                                    </Button>
                                                )}
                                            </div>
                                        ),
                                    )}
                                    {editing && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="w-full border-dashed"
                                            onClick={() =>
                                                setStructure({
                                                    ...data,
                                                    departments:
                                                        data.departments.map(
                                                            (row, index) =>
                                                                index ===
                                                                departmentIndex
                                                                    ? {
                                                                          ...row,
                                                                          items: [
                                                                              ...row.items,
                                                                              {
                                                                                  title: 'Jabatan baru',
                                                                                  name: '',
                                                                              },
                                                                          ],
                                                                      }
                                                                    : row,
                                                        ),
                                                })
                                            }
                                        >
                                            <Plus className="mr-2 size-4" />
                                            Tambah posisi
                                        </Button>
                                    )}
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                    {editing && (
                        <Button
                            variant="outline"
                            className="border-dashed"
                            onClick={() =>
                                setStructure({
                                    ...data,
                                    departments: [
                                        ...data.departments,
                                        { title: 'Kelompok baru', items: [] },
                                    ],
                                })
                            }
                        >
                            <Plus className="mr-2 size-4" />
                            Tambah kelompok kerja
                        </Button>
                    )}
                </section>

                <section
                    id="guru"
                    aria-labelledby="teachers-title"
                    className="dashboard-glass-panel scroll-mt-24 space-y-5 rounded-2xl p-4 sm:p-6"
                >
                    <SectionHeading
                        id="teachers-title"
                        icon={Users}
                        title="Guru"
                        description="Roster mengikuti data guru aktif. Nama dan jabatan dikelola dari Data Guru; foto di halaman ini langsung tampil di landing page."
                        count={teachers.length}
                    />
                    {teachers.length > 0 ? (
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                            {teachers.map((person) => (
                                <RosterPhotoCard
                                    key={person.id}
                                    person={person}
                                    path={`rosterPhotos.teachers.${person.id}`}
                                    canEdit={
                                        canEdit && !unsaved && !form.processing
                                    }
                                />
                            ))}
                        </div>
                    ) : (
                        <p className="rounded-xl border border-dashed bg-background p-5 text-sm text-muted-foreground">
                            Belum ada guru aktif. Tambahkan atau aktifkan data
                            guru di menu Data Guru.
                        </p>
                    )}
                </section>

                <section
                    id="layanan"
                    aria-labelledby="support-title"
                    className="dashboard-glass-panel scroll-mt-24 space-y-5 rounded-2xl p-4 sm:p-6"
                >
                    <SectionHeading
                        id="support-title"
                        icon={ShieldCheck}
                        title="Satpam dan Customer Service"
                        description="Roster tendik aktif dengan jabatan Satpam atau CS. Foto di halaman ini langsung tampil di landing page."
                        count={supportStaff.length}
                    />
                    <div className="grid gap-4 xl:grid-cols-2">
                        {(['Satpam', 'Customer Service'] as const).map(
                            (role) => {
                                const people = supportStaff.filter(
                                    (person) => person.title === role,
                                );
                                return (
                                    <div
                                        key={role}
                                        className="space-y-3 rounded-xl border bg-background/70 p-4"
                                    >
                                        <div className="flex items-center justify-between gap-3">
                                            <h3 className="text-sm font-semibold">
                                                {role === 'Customer Service'
                                                    ? 'Customer Service (CS)'
                                                    : role}
                                            </h3>
                                            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                                                {people.length}
                                            </span>
                                        </div>
                                        {people.length > 0 ? (
                                            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                                                {people.map((person) => (
                                                    <RosterPhotoCard
                                                        key={person.id}
                                                        person={person}
                                                        path={`rosterPhotos.supportStaff.${person.id}`}
                                                        canEdit={
                                                            canEdit &&
                                                            !unsaved &&
                                                            !form.processing
                                                        }
                                                    />
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="rounded-lg border border-dashed px-3 py-4 text-sm leading-5 text-muted-foreground">
                                                Belum ada {role} aktif.
                                                Tambahkan tendik dengan jabatan
                                                ini di Data Tendik.
                                            </p>
                                        )}
                                    </div>
                                );
                            },
                        )}
                    </div>
                </section>
                {form.errors.structure && (
                    <p className="text-sm text-destructive">
                        {form.errors.structure}
                    </p>
                )}
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Camera className="size-3.5" />
                    Foto JPG, PNG, atau WebP maksimal 5 MB. Nama Guru dan Tendik
                    dikelola dari data master masing-masing.
                </p>
            </div>
        </>
    );
}

OrganizationStructurePage.layout = (page: ReactNode) => (
    <SiakadDashboardLayout
        title="Struktur Organisasi"
        section="Data Master / Profil Sekolah"
    >
        {page}
    </SiakadDashboardLayout>
);
