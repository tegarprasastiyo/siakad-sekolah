import { FormEvent, useEffect, useMemo, useState } from 'react';
import type { SelectOption } from '@/types';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Check, FilePlus2, Search } from 'lucide-react';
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
import ActiveCertificateBody from '@/components/letters/active-certificate-body';
import LetterSignature from '@/components/letters/letter-signature';
import PartySignatures, {
    PARTY_TEMPLATES,
} from '@/components/letters/party-signatures';
import Letterhead from '@/components/letters/letterhead';

type StudentSummary = {
    id: number;
    name: string;
    nis: string;
    class_name: string | null;
};
type Template = {
    id: number;
    code: string;
    classification_code: string | null;
    name: string;
    description: string | null;
    subject_template: string;
    body_template: string;
};
type School = {
    name: string;
    npsn: string | null;
    address: string | null;
    city: string | null;
    logo_url: string | null;
    letterhead_image_url?: string | null;
    headmaster: string | null;
    headmaster_nuptk: string | null;
    active_year: string | null;
    letterhead_name: string | null;
    letterhead_address: string | null;
    letterhead_legal: string | null;
    unit_code: string;
};
type Props = {
    templates: Template[];
    students: StudentSummary[];
    school: School;
    sequence_counts: Record<string, number>;
    codes: SelectOption[];
    signature: {
        available: boolean;
        stamp: boolean;
        signer: string | null;
        can_sign: boolean;
    };
    /** LS-02: surat dari pengajuan layanan siswa; atau isian awal dari halaman BK. */
    prefill?: {
        service_request_id: number | null;
        template_code: string | null;
        student_id: string;
        purpose: string;
        values?: Record<string, string>;
        signer_name?: string | null;
        signer_title?: string | null;
    } | null;
};
type FormData = {
    service_request_id: string;
    template_code: string;
    student_id: string;
    guardian_id: string;
    letter_date: string;
    paper_size: 'legal' | 'a4';
    numbering_mode: 'automatic' | 'manual';
    classification_code: string;
    unit_code: string;
    manual_number: string;
    purpose: string;
    signer_name: string;
    signer_title: string;
    sifat: string;
    lampiran: string;
    digital_sign: boolean;
    values: Record<string, string>;
};
const NATURES = ['Biasa', 'Penting', 'Segera', 'Rahasia'];
const labels: Record<string, string> = {
    tujuan_surat: 'Kepada (tujuan surat)',
    nama_kegiatan: 'Nama kegiatan / acara',
    latar_belakang: 'Sehubungan dengan',
    perihal_pemberitahuan: 'Perihal pemberitahuan',
    isi_pemberitahuan: 'Isi pemberitahuan',
    nama_siswa: 'Nama siswa',
    nis: 'NIS',
    nisn: 'NISN',
    jenis_kelamin: 'Jenis kelamin',
    tempat_lahir: 'Tempat lahir',
    tanggal_lahir: 'Tanggal lahir',
    kelas: 'Kelas',
    program_keahlian: 'Program keahlian',
    alamat_siswa: 'Alamat siswa',
    nama_wali: 'Nama orang tua / wali',
    alamat_wali: 'Alamat wali',
    nama_sekolah: 'Nama sekolah',
    tahun_pelajaran: 'Tahun pelajaran',
    keperluan: 'Keperluan',
    hari_tanggal: 'Hari / tanggal kegiatan',
    waktu: 'Waktu',
    tempat: 'Tempat',
    nama_petugas: 'Nama petugas',
    jabatan_petugas: 'Jabatan petugas',
    uraian_tugas: 'Uraian tugas',
    pelanggaran: 'Pelanggaran yang dilakukan',
    isi_perjanjian: 'Isi perjanjian',
    sanksi: 'Sanksi bila melanggar',
    isi_pernyataan: 'Isi pernyataan',
    jam_kembali: 'Kembali pukul',
    nama_penandatangan: 'Nama penandatangan',
    jabatan_penandatangan: 'Jabatan penandatangan',
    tanggal_surat: 'Tanggal surat',
};
const autoFields = new Set([
    'nama_siswa',
    'nis',
    'nisn',
    'jenis_kelamin',
    'tempat_lahir',
    'tanggal_lahir',
    'kelas',
    'program_keahlian',
    'alamat_siswa',
    'nama_wali',
    'alamat_wali',
    'nama_sekolah',
    'tahun_pelajaran',
    'tanggal_surat',
]);
const longTokens = new Set([
    'tujuan_surat',
    'latar_belakang',
    'isi_pemberitahuan',
    'pelanggaran',
    'isi_perjanjian',
    'sanksi',
    'isi_pernyataan',
]);
const tokenPlaceholders: Record<string, string> = {
    hari_tanggal: 'Contoh: Senin, 14 Desember 2026',
    waktu: 'Contoh: 09.00 WIB',
    tempat: 'Contoh: Ruang BK',
    jam_kembali: 'Contoh: 11.00 WIB, atau "tidak kembali"',
    isi_perjanjian:
        'Contoh: tidak mengulangi perbuatan, datang tepat waktu, dan mematuhi tata tertib sekolah.',
    sanksi: 'Contoh: dikembalikan kepada orang tua/wali.',
    isi_pernyataan:
        'Contoh: saya tidak akan membawa telepon genggam ke kelas selama jam pelajaran.',
};
const DEFAULT_PURPOSE = 'melengkapi persyaratan administrasi';
const today = () =>
    new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 10);
function dateLabel(value: string | null) {
    return value
        ? new Intl.DateTimeFormat('id-ID', {
              day: '2-digit',
              month: 'long',
              year: 'numeric',
          }).format(new Date(`${value.slice(0, 10)}T00:00:00`))
        : '—';
}
function romanMonth(month: number) {
    return (
        [
            '',
            'I',
            'II',
            'III',
            'IV',
            'V',
            'VI',
            'VII',
            'VIII',
            'IX',
            'X',
            'XI',
            'XII',
        ][month] ?? 'I'
    );
}

export default function ComposeLetterPage({
    templates,
    students,
    school,
    sequence_counts,
    codes,
    signature,
    prefill = null,
}: Props) {
    const classificationFor = (code: string | undefined) =>
        templates.find((item) => item.code === code)?.classification_code ??
        String(codes[0]?.value ?? '');
    const signerOwns = (name: string) =>
        !!signature.signer &&
        name.trim().toLocaleLowerCase('id-ID') ===
            signature.signer.trim().toLocaleLowerCase('id-ID');
    const [search, setSearch] = useState('');
    const [studentOptions, setStudentOptions] = useState(students);
    const [lookupLoading, setLookupLoading] = useState(false);
    const [selectedStudent, setSelectedStudent] =
        useState<StudentSummary | null>(
            prefill
                ? (students.find(
                      (item) => String(item.id) === prefill.student_id,
                  ) ?? null)
                : null,
        );
    const prefillTemplate =
        prefill?.template_code &&
        templates.some((item) => item.code === prefill.template_code)
            ? prefill.template_code
            : null;
    const form = useForm<FormData>({
        service_request_id: prefill?.service_request_id
            ? String(prefill.service_request_id)
            : '',
        template_code: prefillTemplate ?? templates[0]?.code ?? '',
        student_id: prefill?.student_id ?? '',
        guardian_id: '',
        letter_date: today(),
        paper_size: 'legal',
        numbering_mode: 'automatic',
        classification_code: classificationFor(
            prefillTemplate ?? templates[0]?.code,
        ),
        unit_code: school.unit_code,
        manual_number: '',
        purpose:
            prefill?.purpose ??
            ((prefillTemplate ?? templates[0]?.code)?.startsWith('bk_')
                ? ''
                : DEFAULT_PURPOSE),
        signer_name: prefill?.signer_name ?? school.headmaster ?? '',
        signer_title: prefill?.signer_title ?? 'Kepala Sekolah',
        sifat: 'Biasa',
        lampiran: '',
        digital_sign: false,
        values: prefill?.values ?? {},
    });
    const template =
        templates.find((item) => item.code === form.data.template_code) ??
        templates[0];
    useEffect(() => {
        let active = true;
        const term = search.trim();
        if (term.length < 2) {
            setStudentOptions([]);
            setLookupLoading(false);
            return () => {
                active = false;
            };
        }

        const controller = new AbortController();
        setStudentOptions([]);
        setLookupLoading(true);
        const timeout = window.setTimeout(() => {
            fetch(`/letters/siswa?search=${encodeURIComponent(term)}`, {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            })
                .then((response) => {
                    if (!response.ok) throw new Error('Pencarian gagal.');
                    return response.json() as Promise<StudentSummary[]>;
                })
                .then((data) => {
                    if (active) setStudentOptions(data);
                })
                .catch(() => {
                    if (active) setStudentOptions([]);
                })
                .finally(() => {
                    if (active) setLookupLoading(false);
                });
        }, 250);

        return () => {
            active = false;
            window.clearTimeout(timeout);
            controller.abort();
        };
    }, [search]);
    const student = selectedStudent;
    const tokens = useMemo(
        () => [
            ...new Set(
                `${template?.subject_template ?? ''}\n${template?.body_template ?? ''}`
                    .match(/{{\s*[a-zA-Z0-9_]+\s*}}/g)
                    ?.map((token) => token.replace(/[{}\s]/g, '')) ?? [],
            ),
        ],
        [template],
    );
    const needsStudent = tokens.some(
        (token) =>
            autoFields.has(token) &&
            [
                'nama_siswa',
                'nis',
                'nisn',
                'jenis_kelamin',
                'tempat_lahir',
                'tanggal_lahir',
                'kelas',
                'program_keahlian',
                'alamat_siswa',
                'nama_wali',
                'alamat_wali',
            ].includes(token),
    );
    const selectedSummary = student;
    const visibleStudents =
        selectedSummary &&
        !studentOptions.some((item) => item.id === selectedSummary.id)
            ? [selectedSummary, ...studentOptions]
            : studentOptions;
    const values: Record<string, string> = {
        nama_siswa: student?.name ?? '',
        nis: student?.nis ?? '',
        nisn: '',
        jenis_kelamin: '',
        tempat_lahir: '',
        tanggal_lahir: '',
        kelas: student?.class_name ?? '',
        program_keahlian: '',
        alamat_siswa: '',
        nama_wali: '',
        alamat_wali: '',
        nama_sekolah: school.name,
        tahun_pelajaran: school.active_year ?? '',
        keperluan: form.data.purpose,
        nama_penandatangan: form.data.signer_name,
        jabatan_penandatangan: form.data.signer_title,
        tanggal_surat: dateLabel(form.data.letter_date),
        ...form.data.values,
    };
    const render = (text: string) =>
        text.replace(
            /{{\s*([a-zA-Z0-9_]+)\s*}}/g,
            (_, key: string) => values[key] || `[${labels[key] ?? key}]`,
        );
    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.transform((data) => ({
            ...data,
            digital_sign: data.digital_sign && signerOwns(data.signer_name),
        }));
        form.post('/letters/buat', { preserveScroll: true });
    };
    const numberParts = form.data.letter_date.split('-');
    const numberingYear = numberParts[0] ?? String(new Date().getFullYear());
    const numberingMonth = romanMonth(
        Number(numberParts[1] ?? new Date().getMonth() + 1),
    );
    const nextSequence = (sequence_counts[numberingYear] ?? 0) + 1;
    const automaticNumber = `${String(nextSequence).padStart(3, '0')} / ${form.data.classification_code} / ${form.data.unit_code || 'IDENTITAS SEKOLAH'} / ${numberingMonth} / ${numberingYear}`;
    const certificatePreview = (
        <ActiveCertificateBody
            signerName={form.data.signer_name}
            signerTitle={form.data.signer_title}
            schoolName={school.name}
            schoolNpsn={school.npsn}
            schoolAddress={`${school.address ?? '—'}${school.city ? `, ${school.city}` : ''}`}
            studentName={student?.name ?? ''}
            gender="—"
            birthPlace={null}
            birthDate={null}
            className={student?.class_name ?? null}
            majorName={null}
            studentAddress={null}
            academicYear={school.active_year ?? ''}
            guardianName={form.data.values.nama_wali || null}
            guardianAddress={form.data.values.alamat_wali || null}
            dateLabel={dateLabel}
        />
    );
    const letterheadName =
        school.letterhead_name || 'SMK SWASTA AS SYIFA KISARAN';
    const letterheadAddress =
        school.letterhead_address ||
        school.address ||
        'Alamat sekolah belum diatur';
    const letterheadLegal =
        school.letterhead_legal ||
        'Akte notaris Lila Meutia, SH Nomor: 09 Tanggal 26 Januari 2007 / Ny Junity Dame Purba, SH,\nSK Nomor: 01 Tanggal 01 September 2010, AHU – 1171.AH.01.04.Tahun 2011';
    const signatureTitle =
        form.data.signer_title.trim().toLocaleLowerCase('id-ID') ===
        'kepala sekolah'
            ? 'Kepala'
            : form.data.signer_title;

    return (
        <>
            <Head title="Buat Surat Digital" />
            <div className="space-y-6 p-4 md:p-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <Link
                            href="/letters"
                            className="mb-2 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                        >
                            <ArrowLeft className="size-4" />
                            Kembali ke agenda surat
                        </Link>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Buat surat digital
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Pilih format, lengkapi bagian yang diperlukan, lalu
                            periksa lembar pratinjau.
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Link
                            href="/letters/format"
                            className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
                        >
                            <FilePlus2 className="size-4" />
                            Kelola format
                        </Link>
                        <Link
                            href="/letters"
                            className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
                        >
                            <FilePlus2 className="size-4" />
                            Agenda surat
                        </Link>
                    </div>
                </div>
                <div className="grid items-start gap-6 xl:grid-cols-[minmax(340px,0.8fr)_minmax(540px,1.2fr)]">
                    <Card className="xl:sticky xl:top-4">
                        <CardHeader>
                            <CardTitle>Rincian surat</CardTitle>
                            <CardDescription>
                                Format surat bisa ditambah dan diatur dari menu
                                format surat.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submit} className="space-y-5">
                                {prefill?.service_request_id && (
                                    <div className="rounded-md border border-dashed bg-muted/40 px-3 py-2 text-sm">
                                        Surat ini dibuat untuk pengajuan layanan
                                        #{prefill.service_request_id}. Setelah
                                        disimpan, pengajuan tertaut otomatis;
                                        tandai surat diterbitkan lalu selesaikan
                                        pengajuannya.
                                        {form.errors.service_request_id && (
                                            <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                                                {form.errors.service_request_id}
                                            </p>
                                        )}
                                    </div>
                                )}
                                <div className="grid gap-2">
                                    <Label htmlFor="template">
                                        1. Pilih format
                                    </Label>
                                    <select
                                        id="template"
                                        className="h-10 rounded-md border bg-background px-3 text-sm"
                                        value={form.data.template_code}
                                        onChange={(e) => {
                                            const code = e.target.value;
                                            form.setData((data) => ({
                                                ...data,
                                                template_code: code,
                                                classification_code:
                                                    classificationFor(code),
                                                purpose:
                                                    code.startsWith('bk_') &&
                                                    data.purpose ===
                                                        DEFAULT_PURPOSE
                                                        ? ''
                                                        : data.purpose,
                                            }));
                                        }}
                                    >
                                        {templates.map((item) => (
                                            <option
                                                key={item.code}
                                                value={item.code}
                                            >
                                                {item.name}
                                            </option>
                                        ))}
                                    </select>
                                    {template?.description && (
                                        <p className="text-xs text-muted-foreground">
                                            {template.description}
                                        </p>
                                    )}
                                </div>
                                {needsStudent && (
                                    <div className="grid gap-2">
                                        <Label htmlFor="student-search">
                                            2. Pilih siswa
                                        </Label>
                                        <div className="relative">
                                            <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
                                            <Input
                                                id="student-search"
                                                className="pl-9"
                                                placeholder="Cari nama, NIS, atau kelas"
                                                value={search}
                                                onChange={(e) =>
                                                    setSearch(e.target.value)
                                                }
                                            />
                                        </div>
                                        <select
                                            className="h-10 rounded-md border bg-background px-3 text-sm"
                                            value={form.data.student_id}
                                            onChange={(e) => {
                                                const selected =
                                                    visibleStudents.find(
                                                        (item) =>
                                                            String(item.id) ===
                                                            e.target.value,
                                                    ) ?? null;
                                                setSelectedStudent(selected);
                                                form.setData((current) => ({
                                                    ...current,
                                                    student_id: e.target.value,
                                                    guardian_id: '',
                                                }));
                                            }}
                                        >
                                            <option value="">
                                                Pilih siswa
                                            </option>
                                            {visibleStudents.map((row) => (
                                                <option
                                                    key={row.id}
                                                    value={row.id}
                                                >
                                                    {row.name} · {row.nis}
                                                    {row.class_name
                                                        ? ` · ${row.class_name}`
                                                        : ''}
                                                </option>
                                            ))}
                                        </select>
                                        <p className="text-xs text-muted-foreground">
                                            {search.trim().length < 2
                                                ? 'Ketik minimal 2 karakter untuk mencari siswa.'
                                                : `Menampilkan maksimal 30 hasil${lookupLoading ? '…' : '.'}`}
                                        </p>
                                        {student && (
                                            <p className="text-xs text-muted-foreground">
                                                Rincian pribadi diambil oleh
                                                server saat surat dibuat dan
                                                muncul pada hasil cetak.
                                            </p>
                                        )}
                                        {form.errors.student_id && (
                                            <p className="text-xs text-destructive">
                                                {form.errors.student_id}
                                            </p>
                                        )}
                                        {student &&
                                            (tokens.includes('nama_wali') ||
                                                tokens.includes(
                                                    'alamat_wali',
                                                )) && (
                                                <div className="space-y-2 rounded-md border border-amber-300 bg-amber-50 p-3 dark:border-amber-700/60 dark:bg-amber-900/40">
                                                    <p className="text-xs text-amber-900 dark:text-amber-200">
                                                        Isi hanya jika surat
                                                        memerlukan nama atau
                                                        alamat wali tertentu.
                                                        Jika dikosongkan, sistem
                                                        memakai wali utama yang
                                                        tertaut.
                                                    </p>
                                                    {tokens.includes(
                                                        'nama_wali',
                                                    ) && (
                                                        <div className="grid gap-2">
                                                            <Label htmlFor="guardian-name-manual">
                                                                Nama orang tua /
                                                                wali
                                                            </Label>
                                                            <Input
                                                                id="guardian-name-manual"
                                                                className="bg-background"
                                                                value={
                                                                    form.data
                                                                        .values
                                                                        .nama_wali ??
                                                                    ''
                                                                }
                                                                onChange={(e) =>
                                                                    form.setData(
                                                                        'values',
                                                                        {
                                                                            ...form
                                                                                .data
                                                                                .values,
                                                                            nama_wali:
                                                                                e
                                                                                    .target
                                                                                    .value,
                                                                        },
                                                                    )
                                                                }
                                                            />
                                                        </div>
                                                    )}
                                                    {tokens.includes(
                                                        'alamat_wali',
                                                    ) && (
                                                        <div className="grid gap-2">
                                                            <Label htmlFor="guardian-address-manual">
                                                                Alamat orang tua
                                                                / wali
                                                            </Label>
                                                            <Input
                                                                id="guardian-address-manual"
                                                                className="bg-background"
                                                                value={
                                                                    form.data
                                                                        .values
                                                                        .alamat_wali ??
                                                                    ''
                                                                }
                                                                onChange={(e) =>
                                                                    form.setData(
                                                                        'values',
                                                                        {
                                                                            ...form
                                                                                .data
                                                                                .values,
                                                                            alamat_wali:
                                                                                e
                                                                                    .target
                                                                                    .value,
                                                                        },
                                                                    )
                                                                }
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                    </div>
                                )}
                                <div className="grid gap-2">
                                    <Label htmlFor="letter-date">
                                        Tanggal surat
                                    </Label>
                                    <Input
                                        id="letter-date"
                                        type="date"
                                        value={form.data.letter_date}
                                        onChange={(e) =>
                                            form.setData(
                                                'letter_date',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    {form.errors.letter_date && (
                                        <p className="text-xs text-destructive">
                                            {form.errors.letter_date}
                                        </p>
                                    )}
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="paper-size">
                                        Ukuran kertas cetak
                                    </Label>
                                    <select
                                        id="paper-size"
                                        className="h-10 rounded-md border bg-background px-3 text-sm"
                                        value={form.data.paper_size}
                                        onChange={(e) =>
                                            form.setData(
                                                'paper_size',
                                                e.target
                                                    .value as FormData['paper_size'],
                                            )
                                        }
                                    >
                                        <option value="legal">
                                            Legal (umum untuk surat sekolah)
                                        </option>
                                        <option value="a4">A4</option>
                                    </select>
                                    <p className="text-xs text-muted-foreground">
                                        Ukuran kertas tersimpan untuk surat ini
                                        dan digunakan saat mencetak.
                                    </p>
                                </div>
                                <div className="space-y-3 rounded-lg border p-4">
                                    <div>
                                        <h3 className="font-medium">
                                            Nomor dan identifikasi surat
                                        </h3>
                                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                            Format baru: nomor urut / kode
                                            klasifikasi / identitas sekolah /
                                            bulan / tahun.
                                        </p>
                                    </div>
                                    <div className="grid gap-2 sm:grid-cols-2">
                                        <label
                                            className={`flex cursor-pointer items-start gap-2 rounded-md border p-3 ${form.data.numbering_mode === 'automatic' ? 'border-primary bg-primary/5' : ''}`}
                                        >
                                            <input
                                                type="radio"
                                                name="numbering_mode"
                                                value="automatic"
                                                checked={
                                                    form.data.numbering_mode ===
                                                    'automatic'
                                                }
                                                onChange={() =>
                                                    form.setData(
                                                        'numbering_mode',
                                                        'automatic',
                                                    )
                                                }
                                                className="mt-1 accent-primary"
                                            />
                                            <span>
                                                <span className="block text-sm font-medium">
                                                    Otomatis
                                                </span>
                                                <span className="text-xs text-muted-foreground">
                                                    Nomor urut dibuat sistem
                                                </span>
                                            </span>
                                        </label>
                                        <label
                                            className={`flex cursor-pointer items-start gap-2 rounded-md border p-3 ${form.data.numbering_mode === 'manual' ? 'border-primary bg-primary/5' : ''}`}
                                        >
                                            <input
                                                type="radio"
                                                name="numbering_mode"
                                                value="manual"
                                                checked={
                                                    form.data.numbering_mode ===
                                                    'manual'
                                                }
                                                onChange={() =>
                                                    form.setData(
                                                        'numbering_mode',
                                                        'manual',
                                                    )
                                                }
                                                className="mt-1 accent-primary"
                                            />
                                            <span>
                                                <span className="block text-sm font-medium">
                                                    Manual
                                                </span>
                                                <span className="text-xs text-muted-foreground">
                                                    Masukkan nomor lengkap
                                                </span>
                                            </span>
                                        </label>
                                    </div>
                                    {form.data.numbering_mode ===
                                    'automatic' ? (
                                        <div className="space-y-3">
                                            <div className="grid gap-3 sm:grid-cols-2">
                                                <div className="grid gap-2">
                                                    <Label htmlFor="classification-code">
                                                        Kode klasifikasi arsip
                                                    </Label>
                                                    <select
                                                        id="classification-code"
                                                        className="h-10 rounded-md border bg-background px-3 text-sm"
                                                        value={
                                                            form.data
                                                                .classification_code
                                                        }
                                                        onChange={(e) =>
                                                            form.setData(
                                                                'classification_code',
                                                                e.target.value,
                                                            )
                                                        }
                                                    >
                                                        {codes.map((code) => (
                                                            <option
                                                                key={code.value}
                                                                value={
                                                                    code.value
                                                                }
                                                            >
                                                                {code.label}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div className="grid gap-2">
                                                    <Label htmlFor="unit-code">
                                                        Identitas / nama satuan
                                                        pendidikan
                                                    </Label>
                                                    <Input
                                                        id="unit-code"
                                                        value={
                                                            form.data.unit_code
                                                        }
                                                        onChange={(e) =>
                                                            form.setData(
                                                                'unit_code',
                                                                e.target.value,
                                                            )
                                                        }
                                                        placeholder="Contoh: SMK AS SYIFA"
                                                        maxLength={80}
                                                    />
                                                </div>
                                            </div>
                                            <div className="rounded-md bg-muted/50 p-3">
                                                <p className="text-xs font-medium text-muted-foreground">
                                                    Pratinjau nomor
                                                </p>
                                                <p className="mt-1 font-mono text-sm font-semibold break-words">
                                                    {automaticNumber}
                                                </p>
                                                <p className="mt-1 text-[11px] text-muted-foreground">
                                                    Nomor urut disesuaikan
                                                    otomatis saat surat
                                                    disimpan.
                                                </p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="grid gap-2">
                                            <Label htmlFor="manual-number">
                                                Nomor surat lengkap
                                            </Label>
                                            <Input
                                                id="manual-number"
                                                value={form.data.manual_number}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'manual_number',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Contoh: 055 / 400.3.5.02 / SMPN 1 / VI / 2026"
                                                required
                                            />
                                            <p className="text-xs text-muted-foreground">
                                                Masukkan nomor persis seperti
                                                yang akan dicetak. Nomor
                                                duplikat tidak bisa disimpan.
                                            </p>
                                            {form.errors.manual_number && (
                                                <p className="text-xs text-destructive">
                                                    {form.errors.manual_number}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                </div>
                                {tokens
                                    .filter(
                                        (token) =>
                                            !autoFields.has(token) &&
                                            ![
                                                'keperluan',
                                                'nama_penandatangan',
                                                'jabatan_penandatangan',
                                            ].includes(token),
                                    )
                                    .map((token) => (
                                        <div className="grid gap-2" key={token}>
                                            <Label htmlFor={`value-${token}`}>
                                                {labels[token] ??
                                                    token.replaceAll(
                                                        '_',
                                                        ' ',
                                                    )}{' '}
                                                *
                                            </Label>
                                            {longTokens.has(token) ? (
                                                <Textarea
                                                    id={`value-${token}`}
                                                    rows={3}
                                                    value={
                                                        form.data.values[
                                                            token
                                                        ] ?? ''
                                                    }
                                                    onChange={(e) =>
                                                        form.setData('values', {
                                                            ...form.data.values,
                                                            [token]:
                                                                e.target.value,
                                                        })
                                                    }
                                                    placeholder={
                                                        tokenPlaceholders[
                                                            token
                                                        ] ??
                                                        `Isi ${labels[token]?.toLocaleLowerCase('id-ID') ?? token}`
                                                    }
                                                />
                                            ) : (
                                                <Input
                                                    id={`value-${token}`}
                                                    value={
                                                        form.data.values[
                                                            token
                                                        ] ?? ''
                                                    }
                                                    onChange={(e) =>
                                                        form.setData('values', {
                                                            ...form.data.values,
                                                            [token]:
                                                                e.target.value,
                                                        })
                                                    }
                                                    placeholder={
                                                        tokenPlaceholders[
                                                            token
                                                        ] ??
                                                        `Isi ${labels[token]?.toLocaleLowerCase('id-ID') ?? token}`
                                                    }
                                                />
                                            )}
                                            {(
                                                form.errors as Record<
                                                    string,
                                                    string | undefined
                                                >
                                            )[`values.${token}`] && (
                                                <p className="text-xs text-destructive">
                                                    {
                                                        (
                                                            form.errors as Record<
                                                                string,
                                                                | string
                                                                | undefined
                                                            >
                                                        )[`values.${token}`]
                                                    }
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                {tokens.includes('keperluan') && (
                                    <div className="grid gap-2">
                                        <Label htmlFor="purpose">
                                            Keperluan
                                        </Label>
                                        <Input
                                            id="purpose"
                                            value={form.data.purpose}
                                            onChange={(e) =>
                                                form.setData(
                                                    'purpose',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        {form.errors.purpose && (
                                            <p className="text-xs text-destructive">
                                                {form.errors.purpose}
                                            </p>
                                        )}
                                    </div>
                                )}
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="grid gap-2">
                                        <Label htmlFor="signer-name">
                                            Nama penandatangan *
                                        </Label>
                                        <Input
                                            id="signer-name"
                                            value={form.data.signer_name}
                                            onChange={(e) =>
                                                form.setData(
                                                    'signer_name',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        {form.errors.signer_name && (
                                            <p className="text-xs text-destructive">
                                                {form.errors.signer_name}
                                            </p>
                                        )}
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="signer-title">
                                            Jabatan *
                                        </Label>
                                        <Input
                                            id="signer-title"
                                            value={form.data.signer_title}
                                            onChange={(e) =>
                                                form.setData(
                                                    'signer_title',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        {form.errors.signer_title && (
                                            <p className="text-xs text-destructive">
                                                {form.errors.signer_title}
                                            </p>
                                        )}
                                    </div>
                                </div>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="grid gap-2">
                                        <Label htmlFor="letter-nature">
                                            Sifat surat
                                        </Label>
                                        <select
                                            id="letter-nature"
                                            className="h-10 rounded-md border bg-background px-3 text-sm"
                                            value={form.data.sifat}
                                            onChange={(e) =>
                                                form.setData(
                                                    'sifat',
                                                    e.target.value,
                                                )
                                            }
                                        >
                                            {NATURES.map((nature) => (
                                                <option
                                                    key={nature}
                                                    value={nature}
                                                >
                                                    {nature}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="letter-attachment">
                                            Lampiran
                                        </Label>
                                        <Input
                                            id="letter-attachment"
                                            value={form.data.lampiran}
                                            onChange={(e) =>
                                                form.setData(
                                                    'lampiran',
                                                    e.target.value,
                                                )
                                            }
                                            placeholder="Contoh: 1 berkas (kosongkan bila tidak ada)"
                                            maxLength={100}
                                        />
                                        {form.errors.lampiran && (
                                            <p className="text-xs text-destructive">
                                                {form.errors.lampiran}
                                            </p>
                                        )}
                                    </div>
                                </div>
                                {signature.can_sign && (
                                    <div className="rounded-md border p-3">
                                        <label className="flex items-start gap-2 text-sm">
                                            <input
                                                type="checkbox"
                                                className="mt-1 accent-primary"
                                                checked={form.data.digital_sign}
                                                disabled={
                                                    !signature.available ||
                                                    !signerOwns(
                                                        form.data.signer_name,
                                                    )
                                                }
                                                onChange={(e) =>
                                                    form.setData(
                                                        'digital_sign',
                                                        e.target.checked,
                                                    )
                                                }
                                            />
                                            <span>
                                                <span className="block font-medium">
                                                    Bubuhkan TTD
                                                    {signature.stamp
                                                        ? ' & stempel'
                                                        : ''}{' '}
                                                    digital
                                                </span>
                                                <span className="text-xs text-muted-foreground">
                                                    {!signature.available
                                                        ? 'TTD digital belum diunggah di menu TTD, Stempel & Kop.'
                                                        : signerOwns(
                                                                form.data
                                                                    .signer_name,
                                                            )
                                                          ? `Atas nama ${signature.signer}. Tercatat di log dan bisa diverifikasi lewat QR.`
                                                          : `Hanya tersedia bila penandatangan ${signature.signer}.`}
                                                </span>
                                            </span>
                                        </label>
                                        {form.errors.digital_sign && (
                                            <p className="mt-1 text-xs text-destructive">
                                                {form.errors.digital_sign}
                                            </p>
                                        )}
                                    </div>
                                )}
                                <div className="rounded-md border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
                                    <strong className="text-foreground">
                                        Nomor surat{' '}
                                        {form.data.numbering_mode ===
                                        'automatic'
                                            ? 'otomatis'
                                            : 'manual'}
                                        .
                                    </strong>{' '}
                                    Format dan identitas nomor disimpan bersama
                                    surat dalam agenda.
                                </div>
                                <Button
                                    className="w-full"
                                    disabled={
                                        form.processing ||
                                        (needsStudent && !student) ||
                                        (form.data.numbering_mode ===
                                            'manual' &&
                                            !form.data.manual_number.trim())
                                    }
                                >
                                    <Check className="mr-2 size-4" />
                                    {form.processing
                                        ? 'Menyimpan…'
                                        : 'Simpan dan lihat hasil cetak'}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                    <div className="min-w-0 space-y-3">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="font-medium">Pratinjau</h2>
                                <p className="text-xs text-muted-foreground">
                                    Tampilan mengikuti ukuran kertas yang
                                    dipilih.
                                </p>
                            </div>
                            <span className="rounded border px-2 py-1 text-xs text-muted-foreground">
                                {form.data.paper_size.toUpperCase()}
                            </span>
                        </div>
                        <article
                            className={`mx-auto w-full bg-white px-6 py-6 text-[12pt] leading-[1.4] text-[#171717] shadow-lg ring-1 ring-black/10 sm:px-[16mm] sm:py-[8mm] ${form.data.paper_size === 'legal' ? 'min-h-[1344px] max-w-[816px]' : 'min-h-[1122px] max-w-[794px]'}`}
                            style={{
                                fontFamily: 'Arial, Helvetica, sans-serif',
                                backgroundColor: '#fff',
                            }}
                        >
                            <Letterhead
                                logo={school.logo_url}
                                name={letterheadName}
                                address={letterheadAddress}
                                legal={letterheadLegal}
                                image={school.letterhead_image_url}
                            />
                            <div className="py-5 text-center leading-tight">
                                <h2 className="text-[16pt] font-bold uppercase underline underline-offset-2">
                                    {template?.name ?? 'Format surat'}
                                </h2>
                                <p className="mt-1">
                                    Nomor:{' '}
                                    {form.data.numbering_mode === 'manual'
                                        ? form.data.manual_number ||
                                          '(isi nomor manual)'
                                        : automaticNumber}
                                </p>
                                {template?.code !== 'keterangan_aktif' && (
                                    <p className="mt-1">
                                        {template
                                            ? render(template.subject_template)
                                            : 'Perihal surat'}
                                    </p>
                                )}
                            </div>
                            {template?.code === 'keterangan_aktif' ? (
                                certificatePreview
                            ) : (
                                <p className="text-justify whitespace-pre-line">
                                    {template
                                        ? render(template.body_template)
                                        : 'Pilih format untuk melihat isi surat.'}
                                </p>
                            )}
                            <PartySignatures
                                templateKey={template?.code ?? ''}
                                studentName={student?.name ?? null}
                                guardianName={
                                    form.data.values.nama_wali || null
                                }
                            />
                            <LetterSignature
                                city={(school.city ?? 'Kisaran')
                                    .split(',')[0]
                                    .trim()}
                                date={dateLabel(form.data.letter_date)}
                                title={
                                    PARTY_TEMPLATES[template?.code ?? '']
                                        ? `Mengetahui, ${form.data.signer_title}`
                                        : `${signatureTitle} ${school.name}`
                                }
                                signerName={
                                    form.data.signer_name ||
                                    'Nama penandatangan'
                                }
                                nuptk={
                                    school.headmaster_nuptk &&
                                    form.data.signer_name === school.headmaster
                                        ? school.headmaster_nuptk
                                        : null
                                }
                            />
                            <p className="mt-8 text-[10px]">Tembusan: Arsip</p>
                        </article>
                    </div>
                </div>
            </div>
        </>
    );
}
ComposeLetterPage.layout = {
    breadcrumbs: [
        { title: 'Tata Usaha', href: '/letters' },
        { title: 'Buat Surat Digital', href: '/letters/buat' },
    ],
};
