import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Check,
    Download,
    ExternalLink,
    FileText,
    RotateCcw,
    ScanLine,
    Trash2,
    UserPlus,
    X,
} from 'lucide-react';
import { useState } from 'react';
import QrCode from '@/components/pmb/qr-code';
import PmbStatusBadge from '@/components/pmb/status-badge';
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
import { downloadQrCode } from '@/lib/qr';
import type { PmbApplication, PmbDocumentUrls, PmbStatus } from '@/types';

type Props = {
    application: PmbApplication;
    documents: PmbDocumentUrls;
    proof_url: string;
    assignees: { id: number; name: string }[];
    conversion: {
        student: {
            id: number;
            name: string;
            nis: string;
            class_name: string | null;
        } | null;
        converted_at: string | null;
        classOptions: { value: string; label: string }[];
    };
    can: {
        assign: boolean;
        review: boolean;
        delete: boolean;
        convert: boolean;
    };
};

function ConvertCard({
    applicationId,
    classOptions,
}: {
    applicationId: number;
    classOptions: { value: string; label: string }[];
}) {
    const form = useForm({ nis: '', class_id: classOptions[0]?.value ?? '' });

    return (
        <Card>
            <CardHeader>
                <CardTitle>Jadikan Siswa</CardTitle>
                <CardDescription>
                    Membuat data siswa aktif, akun murid, dan akun orang tua
                    dari data pendaftaran. Sandi awal dicetak lewat Kartu Login.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form
                    className="space-y-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.post(`/pmb-admin/${applicationId}/jadikan-siswa`, {
                            preserveScroll: true,
                        });
                    }}
                >
                    <div className="grid gap-2">
                        <Label htmlFor="nis">NIS</Label>
                        <Input
                            id="nis"
                            value={form.data.nis}
                            onChange={(event) =>
                                form.setData('nis', event.target.value)
                            }
                            required
                        />
                        {form.errors.nis && (
                            <p className="text-sm text-red-600 dark:text-red-400">
                                {form.errors.nis}
                            </p>
                        )}
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="class_id">Kelas</Label>
                        <select
                            id="class_id"
                            value={form.data.class_id}
                            onChange={(event) =>
                                form.setData('class_id', event.target.value)
                            }
                            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                            required
                        >
                            {classOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        {form.errors.class_id && (
                            <p className="text-sm text-red-600 dark:text-red-400">
                                {form.errors.class_id}
                            </p>
                        )}
                    </div>
                    <Button type="submit" disabled={form.processing}>
                        <UserPlus className="size-4" />
                        {form.processing ? 'Menyimpan…' : 'Jadikan siswa'}
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}

function formatDateTime(value: string | null): string {
    if (!value) {
        return '—';
    }

    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(value));
}

function formatDate(value: string | null): string {
    if (!value) {
        return '—';
    }

    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date(value));
}

function Row({ label, value }: { label: string; value: string | null }) {
    return (
        <div className="grid gap-0.5">
            <dt className="text-xs tracking-wide text-muted-foreground uppercase">
                {label}
            </dt>
            <dd className="text-sm">{value ?? '—'}</dd>
        </div>
    );
}

const documentLabels: Record<keyof PmbDocumentUrls, string> = {
    photo: 'Pas Foto',
    kk: 'Kartu Keluarga',
    akta: 'Akta Kelahiran',
    rapor: 'Rapor Terakhir',
};

export default function PmbAdminDetail({
    application,
    documents,
    proof_url,
    assignees,
    conversion,
    can,
}: Props) {
    const { errors } = usePage<{ errors: Record<string, string> }>().props;
    const [note, setNote] = useState(application.review_note ?? '');
    const [localError, setLocalError] = useState<string | null>(null);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [assignmentProcessing, setAssignmentProcessing] = useState(false);
    const [assigneeId, setAssigneeId] = useState(
        application.assigned_to?.toString() ?? '',
    );

    const review = (status: PmbStatus) => {
        if (status === 'ditolak' && note.trim() === '') {
            setLocalError('Catatan wajib diisi ketika pendaftaran ditolak.');

            return;
        }

        setLocalError(null);
        setProcessing(true);

        router.patch(
            `/pmb-admin/${application.id}/review`,
            { status, review_note: note },
            {
                preserveScroll: true,
                onFinish: () => setProcessing(false),
            },
        );
    };

    const destroy = () => {
        router.delete(`/pmb-admin/${application.id}`, {
            onFinish: () => setConfirmDelete(false),
        });
    };

    const saveAssignment = () => {
        setAssignmentProcessing(true);
        router.patch(
            `/pmb-admin/${application.id}/assignment`,
            { assigned_to: assigneeId || null },
            {
                preserveScroll: true,
                onFinish: () => setAssignmentProcessing(false),
            },
        );
    };

    const genderLabel = application.gender === 'L' ? 'Laki-laki' : 'Perempuan';
    const relationLabel =
        application.guardian_relation === 'wali' ? 'Wali' : 'Orang Tua';

    return (
        <>
            <Head title={`PMB ${application.registration_number}`} />

            <div className="flex flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Button variant="outline" size="icon" asChild>
                            <Link href="/pmb-admin">
                                <ArrowLeft className="size-4" />
                            </Link>
                        </Button>
                        <div>
                            <div className="flex items-center gap-3">
                                <h1 className="font-mono text-lg font-semibold">
                                    {application.registration_number}
                                </h1>
                                <PmbStatusBadge status={application.status} />
                            </div>
                            <p className="text-sm text-muted-foreground">
                                {application.name} —{' '}
                                {application.major
                                    ? `${application.major.name} (${application.major.code})`
                                    : 'Jurusan belum ditentukan'}
                            </p>
                        </div>
                    </div>
                    <span className="text-xs text-muted-foreground">
                        Dikirim {formatDateTime(application.submitted_at)}
                    </span>
                </div>

                <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
                    <div className="flex flex-col gap-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>Data Calon Murid</CardTitle>
                                <CardDescription>
                                    Identitas sesuai isian formulir pendaftaran.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="grid gap-4 sm:grid-cols-2">
                                <Row
                                    label="Nama Lengkap"
                                    value={application.name}
                                />
                                <Row
                                    label="Jenis Kelamin"
                                    value={genderLabel}
                                />
                                <Row label="NISN" value={application.nisn} />
                                <Row
                                    label="Tempat / Tanggal Lahir"
                                    value={`${application.birth_place ?? '—'}, ${formatDate(application.birth_date)}`}
                                />
                                <Row
                                    label="No. HP / WhatsApp"
                                    value={application.phone}
                                />
                                <Row
                                    label="Sekolah Asal"
                                    value={application.previous_school}
                                />
                                <div className="sm:col-span-2">
                                    <Row
                                        label="Alamat"
                                        value={application.address}
                                    />
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Orang Tua / Wali</CardTitle>
                            </CardHeader>
                            <CardContent className="grid gap-4 sm:grid-cols-3">
                                <Row
                                    label="Nama"
                                    value={application.guardian_name}
                                />
                                <Row label="Hubungan" value={relationLabel} />
                                <Row
                                    label="No. HP"
                                    value={application.guardian_phone}
                                />
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Pilihan & Administrasi</CardTitle>
                            </CardHeader>
                            <CardContent className="grid gap-4 sm:grid-cols-3">
                                <Row
                                    label="Jurusan"
                                    value={
                                        application.major
                                            ? `${application.major.name} (${application.major.code})`
                                            : null
                                    }
                                />
                                <Row
                                    label="Tahun Ajaran"
                                    value={
                                        application.academic_year?.name ?? null
                                    }
                                />
                                <Row
                                    label="Diverifikasi Oleh"
                                    value={application.reviewer?.name ?? null}
                                />
                                <Row
                                    label="Petugas PMB"
                                    value={
                                        application.assignee?.name ??
                                        'Belum ditugaskan'
                                    }
                                />
                                <Row
                                    label="Waktu Verifikasi"
                                    value={formatDateTime(
                                        application.reviewed_at,
                                    )}
                                />
                            </CardContent>
                        </Card>
                    </div>

                    <div className="flex flex-col gap-4">
                        {can.assign && (
                            <Card>
                                <CardHeader>
                                    <CardTitle>Penugasan Petugas</CardTitle>
                                    <CardDescription>
                                        Setiap pengajuan hanya terlihat oleh
                                        petugas yang ditugaskan.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <select
                                        value={assigneeId}
                                        onChange={(event) =>
                                            setAssigneeId(event.target.value)
                                        }
                                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                                    >
                                        <option value="">
                                            Belum ditugaskan
                                        </option>
                                        {assignees.map((assignee) => (
                                            <option
                                                key={assignee.id}
                                                value={assignee.id}
                                            >
                                                {assignee.name}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.assigned_to && (
                                        <p className="text-sm text-red-600">
                                            {errors.assigned_to}
                                        </p>
                                    )}
                                    <Button
                                        type="button"
                                        disabled={assignmentProcessing}
                                        onClick={saveAssignment}
                                    >
                                        {assignmentProcessing
                                            ? 'Menyimpan…'
                                            : 'Simpan Penugasan'}
                                    </Button>
                                </CardContent>
                            </Card>
                        )}

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <ScanLine className="size-4" />
                                    Bukti Pendaftaran
                                </CardTitle>
                                <CardDescription>
                                    Kode QR yang dipegang calon murid. Pindai
                                    atau buka halaman verifikasi untuk
                                    memastikan keaslian pendaftaran.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex flex-col items-center gap-3">
                                <div className="border p-2">
                                    <QrCode value={proof_url} size={168} />
                                </div>
                                <div className="flex flex-wrap justify-center gap-2">
                                    <Button variant="outline" size="sm" asChild>
                                        <a
                                            href={proof_url}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            <ExternalLink className="size-4" />
                                            Buka verifikasi
                                        </a>
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        type="button"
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
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Dokumen</CardTitle>
                                <CardDescription>
                                    Buka dokumen di tab baru untuk memeriksa
                                    berkas.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="flex flex-col gap-2">
                                {(
                                    Object.keys(
                                        documentLabels,
                                    ) as (keyof PmbDocumentUrls)[]
                                ).map((key) => {
                                    const url = documents[key];

                                    return (
                                        <div
                                            key={key}
                                            className="flex items-center justify-between gap-3 rounded-md border p-3"
                                        >
                                            <div className="flex items-center gap-3">
                                                <FileText className="size-4 text-muted-foreground" />
                                                <span className="text-sm">
                                                    {documentLabels[key]}
                                                </span>
                                            </div>
                                            {url ? (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    asChild
                                                >
                                                    <a
                                                        href={url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                    >
                                                        <ExternalLink className="size-4" />
                                                        Lihat
                                                    </a>
                                                </Button>
                                            ) : (
                                                <span className="text-xs text-muted-foreground">
                                                    Tidak ada
                                                </span>
                                            )}
                                        </div>
                                    );
                                })}
                            </CardContent>
                        </Card>

                        {can.review && (
                            <Card>
                                <CardHeader>
                                    <CardTitle>
                                        Verifikasi Pendaftaran
                                    </CardTitle>
                                    <CardDescription>
                                        Tetapkan status seleksi dan berikan
                                        catatan bila perlu.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <textarea
                                        value={note}
                                        onChange={(e) =>
                                            setNote(e.target.value)
                                        }
                                        rows={3}
                                        placeholder="Catatan untuk calon murid (wajib bila ditolak)"
                                        className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                    />
                                    {(localError ?? errors.review_note) && (
                                        <p className="text-sm text-red-600">
                                            {localError ?? errors.review_note}
                                        </p>
                                    )}

                                    <div className="flex flex-wrap gap-2">
                                        <Button
                                            type="button"
                                            disabled={
                                                processing ||
                                                application.status ===
                                                    'diterima'
                                            }
                                            onClick={() => review('diterima')}
                                        >
                                            <Check className="size-4" />
                                            Terima
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            disabled={
                                                processing ||
                                                application.status === 'ditolak'
                                            }
                                            onClick={() => review('ditolak')}
                                        >
                                            <X className="size-4" />
                                            Tolak
                                        </Button>
                                        {application.status !== 'pending' && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                disabled={processing}
                                                onClick={() =>
                                                    review('pending')
                                                }
                                            >
                                                <RotateCcw className="size-4" />
                                                Kembalikan ke Menunggu
                                            </Button>
                                        )}
                                    </div>

                                    {application.review_note && (
                                        <p className="text-xs text-muted-foreground">
                                            Catatan tersimpan:{' '}
                                            {application.review_note}
                                        </p>
                                    )}
                                </CardContent>
                            </Card>
                        )}

                        {conversion.student && (
                            <Card>
                                <CardHeader>
                                    <CardTitle>Sudah Menjadi Siswa</CardTitle>
                                    <CardDescription>
                                        {conversion.student.name} · NIS{' '}
                                        {conversion.student.nis} ·{' '}
                                        {conversion.student.class_name ??
                                            'Tanpa kelas'}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm text-muted-foreground">
                                        Dikonversi{' '}
                                        {formatDateTime(
                                            conversion.converted_at,
                                        )}
                                        . Status pendaftaran dikunci.
                                    </p>
                                </CardContent>
                            </Card>
                        )}

                        {can.convert && (
                            <ConvertCard
                                applicationId={application.id}
                                classOptions={conversion.classOptions}
                            />
                        )}

                        {can.delete && !conversion.student && (
                            <Card className="border-red-200">
                                <CardHeader>
                                    <CardTitle className="text-red-700">
                                        Hapus Pendaftaran
                                    </CardTitle>
                                    <CardDescription>
                                        Menghapus data ini juga menghapus
                                        seluruh berkas yang diunggah.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        onClick={() => setConfirmDelete(true)}
                                    >
                                        <Trash2 className="size-4" />
                                        Hapus Data
                                    </Button>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </div>
            </div>

            {can.delete && (
                <Dialog
                    open={confirmDelete}
                    onOpenChange={(next) =>
                        !next ? setConfirmDelete(false) : null
                    }
                >
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>Hapus pendaftaran?</DialogTitle>
                            <DialogDescription>
                                Data pendaftaran{' '}
                                {application.registration_number} atas nama{' '}
                                {application.name} akan dihapus permanen beserta
                                berkasnya.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                            <Button
                                variant="outline"
                                onClick={() => setConfirmDelete(false)}
                            >
                                Batal
                            </Button>
                            <Button variant="destructive" onClick={destroy}>
                                Hapus
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </>
    );
}

PmbAdminDetail.layout = {
    breadcrumbs: [
        { title: 'PMB', href: '/pmb-admin' },
        { title: 'Detail Pendaftaran', href: '#' },
    ],
};
