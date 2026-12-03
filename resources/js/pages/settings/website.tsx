import { Head, useForm } from '@inertiajs/react';
import type { InertiaForm } from '@inertiajs/react';
import {
    Check,
    ChevronDown,
    Eye,
    Languages,
    Plus,
    RotateCcw,
    Save,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { Icon3D } from '@/components/ui/icon-3d';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { LandingPreview } from '@/components/website/landing-preview';
import { cn } from '@/lib/utils';
import type {
    LandingItem,
    LandingTone,
    SchoolSetting,
    WebsiteLanding,
} from '@/types';

const DEFAULT_LANDING: WebsiteLanding = {
    hero: {
        label: 'Sekolah Menengah Kejuruan',
        title: 'Terampil, berkarakter, siap kerja.',
        lede: 'Pendidikan vokasi — membekali murid dengan keterampilan praktik dan dasar keilmuan untuk dunia kerja.',
    },
    programs: {
        eyebrow: 'Jelajahi',
        title: 'Program dan kegiatan di sekolah',
        areas: [
            { label: 'Teknik Komputer dan Jaringan', icon: 'network' },
            { label: 'Rekayasa Perangkat Lunak', icon: 'code' },
            { label: 'Akuntansi dan Keuangan Lembaga', icon: 'calculator' },
            { label: 'Mata Pelajaran Umum', icon: 'book' },
            { label: 'Ekstrakurikuler', icon: 'users' },
            { label: 'Praktik Kerja Lapangan', icon: 'briefcase' },
        ],
    },
    levels: {
        eyebrow: 'Jenjang',
        title: 'Tingkat kelas',
        items: [
            { label: 'Kelas X', icon: 'cap' },
            { label: 'Kelas XI', icon: 'book' },
            { label: 'Kelas XII', icon: 'award' },
            { label: 'Praktik Kerja Lapangan', icon: 'briefcase' },
        ],
    },
    events: {
        eyebrow: 'Kegiatan Sekolah',
        title: 'Kalender dan agenda kegiatan',
        body: 'Ekstrakurikuler, praktik kerja lapangan, perlombaan, hingga pekan kreativitas — seluruh kegiatan sekolah terjadwal dalam satu kalender yang mudah dipantau murid, guru, dan orang tua.',
        link: 'Lihat agenda kegiatan',
    },
    academic: {
        title: 'Akademik',
        body: 'Dari presensi hingga rapor, seluruh proses belajar mengajar tercatat rapi dan mudah diakses oleh guru, murid, dan orang tua.',
        links: [
            'Presensi harian per kelas',
            'Nilai harian, tugas, UTS, UAS, dan rapor',
            'Materi ajar dan pengumpulan tugas',
            'Jadwal pelajaran per kelas dan guru',
        ],
    },
    profile: {
        title: 'Profil sekolah',
        body: 'Berkomitmen menyelenggarakan pendidikan vokasi yang berkarakter, terampil, dan siap menghadapi dunia kerja.',
        links: [
            'Visi, misi, dan identitas sekolah',
            'Tenaga pendidik dan kependidikan',
            'Fasilitas dan sarana praktik',
            'Prestasi dan capaian siswa',
        ],
        vision: 'Menjadi sekolah menengah kejuruan unggulan yang menghasilkan lulusan berkarakter, kompeten, dan berdaya saing di dunia kerja.',
        missions: [
            'Menyelenggarakan pendidikan vokasi yang selaras dengan kebutuhan dunia usaha dan dunia industri.',
            'Membentuk karakter dan akhlak mulia murid melalui pembiasaan dan keteladanan.',
            'Mengembangkan kompetensi keahlian murid melalui pembelajaran praktik dan sertifikasi.',
            'Membangun kemitraan dengan industri untuk praktik kerja lapangan dan penyaluran lulusan.',
        ],
        history:
            'SMKS As Syifa Kisaran hadir sebagai sekolah menengah kejuruan yang berfokus pada pengembangan keterampilan praktik dan karakter murid. Dengan program keahlian Teknik Komputer dan Jaringan, Rekayasa Perangkat Lunak, serta Akuntansi dan Keuangan Lembaga, sekolah terus berbenah menghadirkan pembelajaran yang relevan dengan kebutuhan dunia kerja.',
    },
    stats: [
        {
            title: '3 Program Keahlian',
            description:
                'Teknik Komputer dan Jaringan, Rekayasa Perangkat Lunak, serta Akuntansi dan Keuangan Lembaga.',
            note: 'TKJ · RPL · AKL',
        },
        {
            title: '1 Sistem Terpadu',
            description:
                'Seluruh kegiatan akademik dan komunikasi sekolah dikelola dalam satu sistem yang terintegrasi.',
            note: 'SIAKAD SMKS AS SYIFA KISARAN',
        },
    ],
    system: {
        eyebrow: 'Sistem Terpadu',
        title: 'Satu sistem untuk seluruh kegiatan sekolah',
        subtitle:
            'Presensi, nilai, materi, tugas, jadwal, serta komunikasi sekolah dalam satu tempat yang rapi dan mudah digunakan.',
        cards: [
            {
                title: 'Akademik',
                description:
                    'Nilai, rapor, materi, tugas, dan jadwal pelajaran dalam satu tempat.',
                icon: 'grade',
                tone: 'sandstone',
            },
            {
                title: 'Presensi & Jurnal',
                description:
                    'Kehadiran harian murid serta catatan jurnal mengajar guru.',
                icon: 'calendar',
                tone: 'jacaranda',
            },
            {
                title: 'Komunikasi',
                description:
                    'Pengumuman, notifikasi, dan pesan internal antar pengguna sistem.',
                icon: 'users',
                tone: 'ink',
            },
        ],
    },
    alumni: {
        title: 'Alumni & dunia kerja',
        body: 'Mendukung lulusan untuk melanjutkan studi maupun memasuki dunia kerja melalui pembekalan keterampilan dan kemitraan industri.',
        links: [
            'Bimbingan karier dan bursa kerja',
            'Praktik kerja lapangan di industri',
            'Jejaring alumni',
        ],
    },
    industry: {
        title: 'Kemitraan industri',
        body: 'Bersama mitra dunia usaha dan dunia industri, sekolah menghadirkan pengalaman belajar yang nyata bagi murid.',
        links: [
            'Kerja sama praktik kerja lapangan',
            'Kelas industri dan guru tamu',
            'Penyaluran lulusan',
        ],
    },
    news: {
        eyebrow: 'Informasi',
        title: 'Kabar dan pengumuman',
        items: [
            {
                title: 'Sistem informasi akademik mulai digunakan',
                description:
                    'Kegiatan akademik harian kini dikelola secara digital dan terintegrasi.',
                icon: 'chart',
                tone: 'sandstone',
            },
            {
                title: 'Panduan akses untuk guru dan murid',
                description:
                    'Langkah mudah mengakses presensi, materi, tugas, dan nilai.',
                icon: 'book',
                tone: 'jacaranda',
            },
            {
                title: 'Kabar dan pengumuman sekolah',
                description:
                    'Ikuti informasi terbaru sekolah melalui fitur pengumuman dan notifikasi.',
                icon: 'globe',
                tone: 'ink',
            },
        ],
    },
    contact: { heading: 'Hubungi kami' },
    footer: {
        tagline:
            'Menyelenggarakan pendidikan vokasi yang berkarakter, terampil, dan siap menghadapi dunia kerja.',
    },
};

const DEFAULT_LANDING_EN: WebsiteLanding = {
    hero: {
        label: 'Vocational High School',
        title: 'Skilled, principled, and ready for work.',
        lede: 'Vocational education — equipping students with practical skills and academic foundations for the world of work.',
    },
    programs: {
        eyebrow: 'Explore',
        title: 'Programs and activities at school',
        areas: [
            { label: 'Computer and Network Engineering', icon: 'network' },
            { label: 'Software Engineering', icon: 'code' },
            {
                label: 'Accounting and Institutional Finance',
                icon: 'calculator',
            },
            { label: 'General Subjects', icon: 'book' },
            { label: 'Extracurriculars', icon: 'users' },
            { label: 'Internship Program', icon: 'briefcase' },
        ],
    },
    levels: {
        eyebrow: 'Grade Levels',
        title: 'Grade levels',
        items: [
            { label: 'Grade X', icon: 'cap' },
            { label: 'Grade XI', icon: 'book' },
            { label: 'Grade XII', icon: 'award' },
            { label: 'Internship Program', icon: 'briefcase' },
        ],
    },
    events: {
        eyebrow: 'School Activities',
        title: 'Calendar and activity agenda',
        body: 'Extracurriculars, internships, competitions, and creativity weeks — all school activities scheduled in one calendar that is easy for students, teachers, and parents to follow.',
        link: 'View the activity agenda',
    },
    academic: {
        title: 'Academic',
        body: 'From attendance to report cards, the entire teaching and learning process is neatly recorded and easy for teachers, students, and parents to access.',
        links: [
            'Daily attendance per class',
            'Daily grades, assignments, midterms, finals, and report cards',
            'Learning materials and assignment submission',
            'Class and teacher schedules',
        ],
    },
    profile: {
        title: 'School profile',
        body: 'Committed to delivering vocational education that is principled, skilled, and ready for the world of work.',
        links: [
            'Vision, mission, and school identity',
            'Teaching and education staff',
            'Facilities and practice equipment',
            'Student achievements',
        ],
        vision: 'To become a leading vocational high school producing graduates who are principled, competent, and competitive in the world of work.',
        missions: [
            'Deliver vocational education aligned with the needs of the business and industrial world.',
            'Shape students\u2019 character and noble morals through habituation and example.',
            'Develop students\u2019 expertise through practical learning and certification.',
            'Build partnerships with industry for internships and graduate placement.',
        ],
        history:
            'SMKS As Syifa Kisaran is a vocational high school focused on developing students\u2019 practical skills and character. With study programs in Computer and Network Engineering, Software Engineering, and Accounting and Institutional Finance, the school continues to improve by delivering learning relevant to the world of work.',
    },
    stats: [
        {
            title: '3 Study Programs',
            description:
                'Computer and Network Engineering, Software Engineering, and Accounting and Institutional Finance.',
            note: 'TKJ · RPL · AKL',
        },
        {
            title: '1 Integrated System',
            description:
                'All academic activities and school communication are managed in one integrated system.',
            note: 'SIAKAD SMKS AS SYIFA KISARAN',
        },
    ],
    system: {
        eyebrow: 'One System',
        title: 'One system for all school activities',
        subtitle:
            'Attendance, grades, materials, assignments, schedules, and school communication in one neat and easy-to-use place.',
        cards: [
            {
                title: 'Academic',
                description:
                    'Grades, report cards, materials, assignments, and schedules in one place.',
                icon: 'grade',
                tone: 'sandstone',
            },
            {
                title: 'Attendance & Journal',
                description:
                    'Daily student attendance and teacher teaching journal records.',
                icon: 'calendar',
                tone: 'jacaranda',
            },
            {
                title: 'Communication',
                description:
                    'Announcements, notifications, and internal messages among system users.',
                icon: 'users',
                tone: 'ink',
            },
        ],
    },
    alumni: {
        title: 'Alumni & the world of work',
        body: 'Supporting graduates to continue their studies or enter the world of work through skills preparation and industry partnerships.',
        links: [
            'Career guidance and job fairs',
            'Internships in industry',
            'Alumni network',
        ],
    },
    industry: {
        title: 'Industry partnership',
        body: 'Together with business and industry partners, the school delivers real learning experiences for students.',
        links: [
            'Internship cooperation',
            'Industry classes and guest teachers',
            'Graduate placement',
        ],
    },
    news: {
        eyebrow: 'Information',
        title: 'News and announcements',
        items: [
            {
                title: 'The academic information system is now in use',
                description:
                    'Daily academic activities are now managed digitally and in an integrated way.',
                icon: 'chart',
                tone: 'sandstone',
            },
            {
                title: 'Access guide for teachers and students',
                description:
                    'Easy steps to access attendance, materials, assignments, and grades.',
                icon: 'book',
                tone: 'jacaranda',
            },
            {
                title: 'School news and announcements',
                description:
                    'Follow the latest school information through announcements and notifications.',
                icon: 'globe',
                tone: 'ink',
            },
        ],
    },
    contact: { heading: 'Contact us' },
    footer: {
        tagline:
            'Delivering vocational education that is principled, skilled, and ready for the world of work.',
    },
};

const ICON_OPTIONS: { value: string; label: string }[] = [
    { value: 'network', label: 'Jaringan' },
    { value: 'code', label: 'Pemrograman' },
    { value: 'calculator', label: 'Kalkulator' },
    { value: 'book', label: 'Buku' },
    { value: 'users', label: 'Pengguna' },
    { value: 'briefcase', label: 'Koper / Kerja' },
    { value: 'cap', label: 'Topi Wisuda' },
    { value: 'award', label: 'Penghargaan' },
    { value: 'grade', label: 'Nilai' },
    { value: 'calendar', label: 'Kalender' },
    { value: 'chart', label: 'Grafik' },
    { value: 'gear', label: 'Pengaturan' },
    { value: 'globe', label: 'Dunia' },
    { value: 'pin', label: 'Lokasi' },
    { value: 'mail', label: 'Surat' },
    { value: 'phone', label: 'Telepon' },
    { value: 'search', label: 'Cari' },
    { value: 'star', label: 'Bintang' },
    { value: 'heart', label: 'Hati' },
    { value: 'rocket', label: 'Roket' },
    { value: 'lightbulb', label: 'Ide' },
    { value: 'shield', label: 'Perlindungan' },
    { value: 'target', label: 'Target' },
];

const TONE_OPTIONS: { value: LandingTone; label: string }[] = [
    { value: 'sandstone', label: 'Pasir (terang)' },
    { value: 'jacaranda', label: 'Ungu' },
    { value: 'ink', label: 'Tinta (gelap)' },
];

const TONE_SWATCH: Record<LandingTone, string> = {
    sandstone: 'linear-gradient(150deg,#e7dcc6,#efe6d6)',
    jacaranda: 'linear-gradient(150deg,#3f2d68,#5f4b8b)',
    ink: 'linear-gradient(150deg,#15161a,#2a1410)',
};

function deepMerge<T>(base: T, override: Partial<T> | undefined): T {
    if (!override || typeof override !== 'object') {
        return base as T;
    }

    const result: Record<string, unknown> = {
        ...(base as Record<string, unknown>),
    };

    for (const key of Object.keys(override)) {
        const baseValue = result[key];
        const overrideValue = (override as Record<string, unknown>)[key];

        if (overrideValue === undefined) {
            continue;
        }

        if (
            baseValue &&
            typeof baseValue === 'object' &&
            !Array.isArray(baseValue) &&
            overrideValue &&
            typeof overrideValue === 'object'
        ) {
            result[key] = deepMerge(baseValue, overrideValue);
        } else {
            result[key] = overrideValue;
        }
    }

    return result as T;
}

/* ------------------------------------------------------------------ fields */

function TextField({
    label,
    value,
    onChange,
    type = 'text',
    placeholder,
    error,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    type?: string;
    placeholder?: string;
    error?: string;
}) {
    return (
        <div className="grid gap-1.5">
            <Label>{label}</Label>
            <Input
                type={type}
                value={value}
                placeholder={placeholder}
                onChange={(event) => onChange(event.target.value)}
            />
            {error && <InputError message={error} />}
        </div>
    );
}

function TextareaField({
    label,
    value,
    rows = 3,
    onChange,
}: {
    label: string;
    value: string;
    rows?: number;
    onChange: (value: string) => void;
}) {
    return (
        <div className="grid gap-1.5">
            <Label>{label}</Label>
            <Textarea
                rows={rows}
                value={value}
                onChange={(event) => onChange(event.target.value)}
            />
        </div>
    );
}

function ColorField({
    label,
    value,
    onChange,
    placeholder,
    hint,
    error,
}: {
    label: string;
    value: string | null;
    onChange: (value: string | null) => void;
    placeholder?: string;
    hint?: string;
    error?: boolean;
}) {
    const fallback = placeholder ?? '#171717';

    return (
        <div className="grid gap-1.5">
            <Label>{label}</Label>
            <div className="flex flex-wrap items-center gap-3">
                <input
                    type="color"
                    value={value ?? (error ? '#000000' : fallback)}
                    onChange={(event) => onChange(event.target.value)}
                    className="size-10 cursor-pointer rounded-md border bg-transparent p-1"
                />
                <Input
                    type="text"
                    value={value ?? ''}
                    onChange={(event) => onChange(event.target.value)}
                    placeholder={fallback}
                    className="max-w-[220px]"
                />
                {value && (
                    <button
                        type="button"
                        onClick={() => onChange(null)}
                        className="text-xs text-muted-foreground underline hover:text-foreground"
                    >
                        Hapus (kembali default)
                    </button>
                )}
            </div>
            {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
            {error && (
                <InputError message="Warna tidak valid (contoh: #123456)." />
            )}
        </div>
    );
}

function PhotoField({
    label,
    currentUrl,
    file,
    onChange,
    error,
    hint,
}: {
    label: string;
    currentUrl: string | null;
    file: File | null;
    onChange: (file: File | null) => void;
    error?: string;
    hint?: string;
}) {
    const [preview, setPreview] = useState<string | null>(null);

    useEffect(() => {
        if (!file) {
            setPreview(null);

            return;
        }

        const url = URL.createObjectURL(file);
        setPreview(url);

        return () => URL.revokeObjectURL(url);
    }, [file]);

    const source = preview ?? currentUrl;

    return (
        <div className="grid gap-1.5">
            <Label>{label}</Label>
            <div className="flex flex-wrap items-center gap-4">
                {source ? (
                    <img
                        src={source}
                        alt={label}
                        className="size-24 rounded-lg border bg-muted/30 object-contain p-1"
                    />
                ) : (
                    <div className="flex size-24 items-center justify-center rounded-lg border border-dashed text-center text-xs text-muted-foreground">
                        Belum ada
                    </div>
                )}
                <div className="min-w-0 flex-1 space-y-1">
                    <Input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/svg+xml"
                        onChange={(event) =>
                            onChange(event.target.files?.[0] ?? null)
                        }
                    />
                    {file && (
                        <p className="text-xs text-muted-foreground">
                            File baru: {file.name}
                        </p>
                    )}
                    {hint && (
                        <p className="text-xs text-muted-foreground">{hint}</p>
                    )}
                </div>
            </div>
            {error && <InputError message={error} />}
        </div>
    );
}

function IconPicker({
    value,
    onChange,
}: {
    value?: string;
    onChange: (value: string) => void;
}) {
    return (
        <div className="flex flex-wrap items-center gap-1.5">
            {ICON_OPTIONS.map((option) => {
                const selected = value === option.value;

                return (
                    <button
                        key={option.value}
                        type="button"
                        title={option.label}
                        aria-label={option.label}
                        aria-pressed={selected}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            'rounded-lg p-0.5 ring-2 transition',
                            selected
                                ? 'ring-primary'
                                : 'ring-transparent hover:ring-border',
                        )}
                    >
                        <Icon3D name={option.value} className="size-8" />
                    </button>
                );
            })}
            {value && (
                <button
                    type="button"
                    onClick={() => onChange('')}
                    className="ml-1 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground underline hover:text-foreground"
                >
                    <X className="size-3" /> Hapus ikon
                </button>
            )}
        </div>
    );
}

function TonePicker({
    value,
    onChange,
}: {
    value?: LandingTone;
    onChange: (value: LandingTone | '') => void;
}) {
    return (
        <div className="flex flex-wrap items-center gap-2">
            {TONE_OPTIONS.map((option) => {
                const selected = value === option.value;

                return (
                    <button
                        key={option.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            'inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition',
                            selected
                                ? 'border-primary ring-2 ring-primary/40'
                                : 'hover:bg-muted',
                        )}
                    >
                        <span
                            className="size-4 rounded-full border border-black/10"
                            style={{ background: TONE_SWATCH[option.value] }}
                        />
                        {option.label}
                    </button>
                );
            })}
            {value && (
                <button
                    type="button"
                    onClick={() => onChange('')}
                    className="text-xs text-muted-foreground underline hover:text-foreground"
                >
                    Hapus
                </button>
            )}
        </div>
    );
}

function StringList({
    values,
    addLabel,
    onChange,
}: {
    values: string[];
    addLabel: string;
    onChange: (values: string[]) => void;
}) {
    const updateValue = (index: number, value: string) =>
        onChange(values.map((item, i) => (i === index ? value : item)));

    const removeValue = (index: number) =>
        onChange(values.filter((_, i) => i !== index));

    const addValue = () => onChange([...values, '']);

    return (
        <div className="space-y-2">
            {values.map((value, index) => (
                <div key={index} className="flex items-center gap-2">
                    <Input
                        value={value}
                        onChange={(event) =>
                            updateValue(index, event.target.value)
                        }
                    />
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-9 shrink-0"
                        onClick={() => removeValue(index)}
                        title="Hapus"
                    >
                        <X className="size-4" />
                    </Button>
                </div>
            ))}
            <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addValue}
            >
                <Plus className="size-4" />
                {addLabel}
            </Button>
        </div>
    );
}

type RowKind = 'text' | 'textarea' | 'icon' | 'tone';

type RowSchema = {
    key: keyof LandingItem;
    kind: RowKind;
    label: string;
    placeholder?: string;
};

function RowList({
    rows,
    schema,
    addLabel,
    onChange,
}: {
    rows: LandingItem[];
    schema: RowSchema[];
    addLabel: string;
    onChange: (rows: LandingItem[]) => void;
}) {
    const updateItem = (
        index: number,
        key: keyof LandingItem,
        value: string,
    ) => {
        const next = rows.map((row, i) =>
            i === index ? { ...row, [key]: value } : row,
        );
        onChange(next);
    };

    const removeItem = (index: number) =>
        onChange(rows.filter((_, i) => i !== index));

    const addItem = () => onChange([...rows, {}]);

    const textFields = schema.filter(
        (field) => field.kind === 'text' || field.kind === 'textarea',
    );
    const iconField = schema.find((field) => field.kind === 'icon');
    const toneField = schema.find((field) => field.kind === 'tone');

    return (
        <div className="space-y-3">
            {rows.map((row, index) => (
                <div
                    key={index}
                    className="space-y-3 rounded-xl border bg-background p-3 shadow-xs"
                >
                    <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                            {iconField && (
                                <Icon3D name={row.icon} className="size-6" />
                            )}
                            #{index + 1}
                        </span>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 text-muted-foreground hover:text-destructive"
                            onClick={() => removeItem(index)}
                            title="Hapus baris"
                        >
                            <X className="size-4" />
                        </Button>
                    </div>

                    {textFields.map((field) => (
                        <div key={field.key} className="grid gap-1.5">
                            <Label className="text-xs text-muted-foreground">
                                {field.label}
                            </Label>
                            {field.kind === 'textarea' ? (
                                <Textarea
                                    rows={2}
                                    value={row[field.key] ?? ''}
                                    placeholder={field.placeholder}
                                    onChange={(event) =>
                                        updateItem(
                                            index,
                                            field.key,
                                            event.target.value,
                                        )
                                    }
                                />
                            ) : (
                                <Input
                                    value={row[field.key] ?? ''}
                                    placeholder={field.placeholder}
                                    onChange={(event) =>
                                        updateItem(
                                            index,
                                            field.key,
                                            event.target.value,
                                        )
                                    }
                                />
                            )}
                        </div>
                    ))}

                    {iconField && (
                        <div className="grid gap-1.5">
                            <Label className="text-xs text-muted-foreground">
                                {iconField.label}
                            </Label>
                            <IconPicker
                                value={row.icon}
                                onChange={(value) =>
                                    updateItem(index, 'icon', value)
                                }
                            />
                        </div>
                    )}

                    {toneField && (
                        <div className="grid gap-1.5">
                            <Label className="text-xs text-muted-foreground">
                                {toneField.label}
                            </Label>
                            <TonePicker
                                value={row.tone}
                                onChange={(value) =>
                                    updateItem(
                                        index,
                                        'tone',
                                        value as LandingTone | '',
                                    )
                                }
                            />
                        </div>
                    )}
                </div>
            ))}

            <Button type="button" variant="outline" size="sm" onClick={addItem}>
                <Plus className="size-4" />
                {addLabel}
            </Button>
        </div>
    );
}

/* ---------------------------------------------------------------- sections */

type WebsiteForm = {
    logo: File | null;
    favicon: File | null;
    remove_favicon: boolean;
    hero_photo: File | null;
    logo_bg: string | null;
    header_bg: string | null;
    footer_bg: string | null;
    landing: WebsiteLanding;
    landing_en: WebsiteLanding;
};

type SectionCtx = {
    content: WebsiteLanding;
    lang: 'id' | 'en';
    setting: SchoolSetting;
    form: InertiaForm<WebsiteForm>;
    setSection: (
        key: keyof WebsiteLanding,
        value: WebsiteLanding[keyof WebsiteLanding],
    ) => void;
};

type SectionDef = {
    id: string;
    title: string;
    description?: string;
    icon: string;
    lang: boolean;
    render: (ctx: SectionCtx) => React.ReactNode;
};

const SECTIONS: SectionDef[] = [
    {
        id: 'media',
        title: 'Logo, Favicon & Foto Hero',
        description: 'Aset visual utama di header, hero, dan tab browser.',
        icon: 'image',
        lang: false,
        render: ({ form, setting }) => (
            <>
                <PhotoField
                    label="Logo sekolah"
                    currentUrl={setting.logo_url}
                    file={form.data.logo}
                    onChange={(file) => form.setData('logo', file)}
                    error={form.errors.logo}
                    hint="PNG/SVG dengan latar transparan. Tampil di header, hero, dan footer beranda."
                />
                <PhotoField
                    label="Foto hero"
                    currentUrl={setting.hero_url}
                    file={form.data.hero_photo}
                    onChange={(file) => form.setData('hero_photo', file)}
                    error={form.errors.hero_photo}
                    hint="Tampil sebagai gambar besar di bagian atas beranda."
                />
                <PhotoField
                    label="Favicon (ikon tab browser)"
                    currentUrl={
                        form.data.remove_favicon ? null : setting.favicon_url
                    }
                    file={form.data.favicon}
                    onChange={(file) => {
                        form.setData('favicon', file);
                        if (file) {
                            form.setData('remove_favicon', false);
                        }
                    }}
                    error={form.errors.favicon}
                    hint="PNG 32×32 / 64×64 atau .ico. Bila dikosongkan, otomatis memakai logo sekolah."
                />
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    <input
                        type="checkbox"
                        checked={form.data.remove_favicon}
                        onChange={(event) => {
                            form.setData(
                                'remove_favicon',
                                event.target.checked,
                            );
                            if (event.target.checked) {
                                form.setData('favicon', null);
                            }
                        }}
                        className="size-4 rounded border"
                    />
                    Hapus favicon khusus (kembali pakai logo sekolah)
                </label>
                <ColorField
                    label="Warna latar logo (header)"
                    value={form.data.logo_bg}
                    onChange={(value) => form.setData('logo_bg', value)}
                    placeholder="#171717"
                    error={!!form.errors.logo_bg}
                    hint="Warna lingkaran di belakang logo di pojok atas beranda. Kosongkan agar transparan."
                />
            </>
        ),
    },
    {
        id: 'warna',
        title: 'Warna Header & Footer',
        description: 'Warna latar strip header dan area footer beranda.',
        icon: 'palette',
        lang: false,
        render: ({ form }) => (
            <>
                <ColorField
                    label="Warna latar bar atas header"
                    value={form.data.header_bg}
                    onChange={(value) => form.setData('header_bg', value)}
                    placeholder="#151515"
                    error={!!form.errors.header_bg}
                    hint="Strip penuh di paling atas beranda. Kosongkan agar kembali ke default."
                />
                <ColorField
                    label="Warna latar footer"
                    value={form.data.footer_bg}
                    onChange={(value) => form.setData('footer_bg', value)}
                    placeholder="#15161a"
                    error={!!form.errors.footer_bg}
                    hint="Area besar paling bawah beranda di belakang logo & menu footer."
                />
            </>
        ),
    },
    {
        id: 'hero',
        title: 'Hero',
        description: 'Kalimat pembuka pada bagian paling atas beranda.',
        icon: 'sparkles',
        lang: true,
        render: ({ content, setSection }) => (
            <>
                <TextField
                    label="Label kecil"
                    value={content.hero?.label ?? ''}
                    onChange={(value) =>
                        setSection('hero', { ...content.hero, label: value })
                    }
                />
                <TextField
                    label="Judul utama"
                    value={content.hero?.title ?? ''}
                    onChange={(value) =>
                        setSection('hero', { ...content.hero, title: value })
                    }
                />
                <TextField
                    label="Deskripsi"
                    value={content.hero?.lede ?? ''}
                    onChange={(value) =>
                        setSection('hero', { ...content.hero, lede: value })
                    }
                />
            </>
        ),
    },
    {
        id: 'programs',
        title: 'Program & Kegiatan',
        description: 'Daftar program keahlian pada seksi Jelajahi.',
        icon: 'network',
        lang: true,
        render: ({ content, setSection }) => (
            <>
                <div className="grid gap-4 sm:grid-cols-2">
                    <TextField
                        label="Eyebrow"
                        value={content.programs?.eyebrow ?? ''}
                        onChange={(value) =>
                            setSection('programs', {
                                ...content.programs,
                                eyebrow: value,
                            })
                        }
                    />
                    <TextField
                        label="Judul"
                        value={content.programs?.title ?? ''}
                        onChange={(value) =>
                            setSection('programs', {
                                ...content.programs,
                                title: value,
                            })
                        }
                    />
                </div>
                <div className="grid gap-1.5">
                    <Label className="text-xs text-muted-foreground">
                        Daftar program
                    </Label>
                    <RowList
                        rows={content.programs?.areas ?? []}
                        schema={[
                            {
                                key: 'label',
                                kind: 'text',
                                label: 'Nama program',
                                placeholder:
                                    'Contoh: Teknik Komputer dan Jaringan',
                            },
                            { key: 'icon', kind: 'icon', label: 'Ikon' },
                        ]}
                        addLabel="Tambah program"
                        onChange={(areas) =>
                            setSection('programs', {
                                ...content.programs,
                                areas,
                            })
                        }
                    />
                </div>
            </>
        ),
    },
    {
        id: 'levels',
        title: 'Tingkat Kelas',
        description: 'Daftar jenjang yang ditampilkan.',
        icon: 'cap',
        lang: true,
        render: ({ content, setSection }) => (
            <>
                <div className="grid gap-4 sm:grid-cols-2">
                    <TextField
                        label="Eyebrow"
                        value={content.levels?.eyebrow ?? ''}
                        onChange={(value) =>
                            setSection('levels', {
                                ...content.levels,
                                eyebrow: value,
                            })
                        }
                    />
                    <TextField
                        label="Judul"
                        value={content.levels?.title ?? ''}
                        onChange={(value) =>
                            setSection('levels', {
                                ...content.levels,
                                title: value,
                            })
                        }
                    />
                </div>
                <div className="grid gap-1.5">
                    <Label className="text-xs text-muted-foreground">
                        Daftar tingkat
                    </Label>
                    <RowList
                        rows={content.levels?.items ?? []}
                        schema={[
                            {
                                key: 'label',
                                kind: 'text',
                                label: 'Nama tingkat',
                                placeholder: 'Contoh: Kelas X',
                            },
                            { key: 'icon', kind: 'icon', label: 'Ikon' },
                        ]}
                        addLabel="Tambah tingkat"
                        onChange={(items) =>
                            setSection('levels', {
                                ...content.levels,
                                items,
                            })
                        }
                    />
                </div>
            </>
        ),
    },
    {
        id: 'academic',
        title: 'Akademik',
        description: 'Seksi narasi tentang sistem akademik.',
        icon: 'grade',
        lang: true,
        render: ({ content, setSection }) => (
            <>
                <TextField
                    label="Judul"
                    value={content.academic?.title ?? ''}
                    onChange={(value) =>
                        setSection('academic', {
                            ...content.academic,
                            title: value,
                        })
                    }
                />
                <TextareaField
                    label="Teks"
                    value={content.academic?.body ?? ''}
                    onChange={(value) =>
                        setSection('academic', {
                            ...content.academic,
                            body: value,
                        })
                    }
                />
                <div className="grid gap-1.5">
                    <Label className="text-xs text-muted-foreground">
                        Poin-poin
                    </Label>
                    <StringList
                        values={content.academic?.links ?? []}
                        addLabel="Tambah poin"
                        onChange={(links) =>
                            setSection('academic', {
                                ...content.academic,
                                links,
                            })
                        }
                    />
                </div>
            </>
        ),
    },
    {
        id: 'profile',
        title: 'Profil Sekolah',
        description: 'Narasi, visi, misi, dan sejarah sekolah.',
        icon: 'school',
        lang: true,
        render: ({ content, setSection }) => (
            <>
                <TextField
                    label="Judul"
                    value={content.profile?.title ?? ''}
                    onChange={(value) =>
                        setSection('profile', {
                            ...content.profile,
                            title: value,
                        })
                    }
                />
                <TextareaField
                    label="Teks"
                    value={content.profile?.body ?? ''}
                    onChange={(value) =>
                        setSection('profile', {
                            ...content.profile,
                            body: value,
                        })
                    }
                />
                <div className="grid gap-1.5">
                    <Label className="text-xs text-muted-foreground">
                        Poin-poin
                    </Label>
                    <StringList
                        values={content.profile?.links ?? []}
                        addLabel="Tambah poin"
                        onChange={(links) =>
                            setSection('profile', {
                                ...content.profile,
                                links,
                            })
                        }
                    />
                </div>
                <TextareaField
                    label="Visi"
                    value={content.profile?.vision ?? ''}
                    onChange={(value) =>
                        setSection('profile', {
                            ...content.profile,
                            vision: value,
                        })
                    }
                />
                <div className="grid gap-1.5">
                    <Label className="text-xs text-muted-foreground">
                        Misi
                    </Label>
                    <StringList
                        values={content.profile?.missions ?? []}
                        addLabel="Tambah misi"
                        onChange={(missions) =>
                            setSection('profile', {
                                ...content.profile,
                                missions,
                            })
                        }
                    />
                </div>
                <TextareaField
                    label="Sejarah singkat sekolah"
                    rows={4}
                    value={content.profile?.history ?? ''}
                    onChange={(value) =>
                        setSection('profile', {
                            ...content.profile,
                            history: value,
                        })
                    }
                />
            </>
        ),
    },
    {
        id: 'events',
        title: 'Kegiatan',
        description: 'Seksi kegiatan/agenda di tengah beranda.',
        icon: 'calendar',
        lang: true,
        render: ({ content, setSection }) => (
            <>
                <TextField
                    label="Label kecil"
                    value={content.events?.eyebrow ?? ''}
                    onChange={(value) =>
                        setSection('events', {
                            ...content.events,
                            eyebrow: value,
                        })
                    }
                />
                <TextField
                    label="Judul"
                    value={content.events?.title ?? ''}
                    onChange={(value) =>
                        setSection('events', {
                            ...content.events,
                            title: value,
                        })
                    }
                />
                <TextareaField
                    label="Teks"
                    value={content.events?.body ?? ''}
                    onChange={(value) =>
                        setSection('events', {
                            ...content.events,
                            body: value,
                        })
                    }
                />
                <TextField
                    label="Teks tautan"
                    value={content.events?.link ?? ''}
                    onChange={(value) =>
                        setSection('events', {
                            ...content.events,
                            link: value,
                        })
                    }
                />
            </>
        ),
    },
    {
        id: 'stats',
        title: 'Statistik',
        description:
            'Angka sorotan di tengah beranda. Nilai diisi manual dan tidak dihitung otomatis dari data akademik.',
        icon: 'chart',
        lang: true,
        render: ({ content, setSection }) => (
            <div className="grid gap-1.5">
                <Label className="text-xs text-muted-foreground">
                    Kartu statistik
                </Label>
                <RowList
                    rows={content.stats ?? []}
                    schema={[
                        {
                            key: 'title',
                            kind: 'text',
                            label: 'Judul',
                            placeholder: 'Contoh: 3 Program Keahlian',
                        },
                        {
                            key: 'description',
                            kind: 'text',
                            label: 'Deskripsi',
                        },
                        {
                            key: 'note',
                            kind: 'text',
                            label: 'Catatan',
                            placeholder: 'Contoh: TKJ · RPL · AKL',
                        },
                    ]}
                    addLabel="Tambah statistik"
                    onChange={(stats) => setSection('stats', stats as never)}
                />
            </div>
        ),
    },
    {
        id: 'system',
        title: 'Sistem Terpadu',
        description: 'Seksi penjelasan fitur-fitur sistem.',
        icon: 'layers',
        lang: true,
        render: ({ content, setSection }) => (
            <>
                <div className="grid gap-4 sm:grid-cols-2">
                    <TextField
                        label="Eyebrow"
                        value={content.system?.eyebrow ?? ''}
                        onChange={(value) =>
                            setSection('system', {
                                ...content.system,
                                eyebrow: value,
                            })
                        }
                    />
                    <TextField
                        label="Judul"
                        value={content.system?.title ?? ''}
                        onChange={(value) =>
                            setSection('system', {
                                ...content.system,
                                title: value,
                            })
                        }
                    />
                </div>
                <TextareaField
                    label="Subjudul"
                    rows={2}
                    value={content.system?.subtitle ?? ''}
                    onChange={(value) =>
                        setSection('system', {
                            ...content.system,
                            subtitle: value,
                        })
                    }
                />
                <div className="grid gap-1.5">
                    <Label className="text-xs text-muted-foreground">
                        Kartu fitur
                    </Label>
                    <RowList
                        rows={content.system?.cards ?? []}
                        schema={[
                            {
                                key: 'title',
                                kind: 'text',
                                label: 'Nama fitur',
                                placeholder: 'Contoh: Akademik',
                            },
                            {
                                key: 'description',
                                kind: 'textarea',
                                label: 'Deskripsi',
                            },
                            { key: 'icon', kind: 'icon', label: 'Ikon' },
                            { key: 'tone', kind: 'tone', label: 'Warna' },
                        ]}
                        addLabel="Tambah kartu"
                        onChange={(cards) =>
                            setSection('system', {
                                ...content.system,
                                cards,
                            })
                        }
                    />
                </div>
            </>
        ),
    },
    {
        id: 'alumni',
        title: 'Alumni & Dunia Kerja',
        description: 'Seksi dukungan lulusan dan dunia kerja.',
        icon: 'award',
        lang: true,
        render: ({ content, setSection }) => (
            <>
                <TextField
                    label="Judul"
                    value={content.alumni?.title ?? ''}
                    onChange={(value) =>
                        setSection('alumni', {
                            ...content.alumni,
                            title: value,
                        })
                    }
                />
                <TextareaField
                    label="Teks"
                    value={content.alumni?.body ?? ''}
                    onChange={(value) =>
                        setSection('alumni', {
                            ...content.alumni,
                            body: value,
                        })
                    }
                />
                <div className="grid gap-1.5">
                    <Label className="text-xs text-muted-foreground">
                        Poin-poin
                    </Label>
                    <StringList
                        values={content.alumni?.links ?? []}
                        addLabel="Tambah poin"
                        onChange={(links) =>
                            setSection('alumni', {
                                ...content.alumni,
                                links,
                            })
                        }
                    />
                </div>
            </>
        ),
    },
    {
        id: 'industry',
        title: 'Kemitraan Industri',
        description: 'Seksi kerja sama dengan dunia usaha dan industri.',
        icon: 'briefcase',
        lang: true,
        render: ({ content, setSection }) => (
            <>
                <TextField
                    label="Judul"
                    value={content.industry?.title ?? ''}
                    onChange={(value) =>
                        setSection('industry', {
                            ...content.industry,
                            title: value,
                        })
                    }
                />
                <TextareaField
                    label="Teks"
                    value={content.industry?.body ?? ''}
                    onChange={(value) =>
                        setSection('industry', {
                            ...content.industry,
                            body: value,
                        })
                    }
                />
                <div className="grid gap-1.5">
                    <Label className="text-xs text-muted-foreground">
                        Poin-poin
                    </Label>
                    <StringList
                        values={content.industry?.links ?? []}
                        addLabel="Tambah poin"
                        onChange={(links) =>
                            setSection('industry', {
                                ...content.industry,
                                links,
                            })
                        }
                    />
                </div>
            </>
        ),
    },
    {
        id: 'news',
        title: 'Kabar & Pengumuman',
        description:
            'Eyebrow dan judul tampil di landing page. Kartu kabar diambil dari berita yang sudah diterbitkan melalui menu Berita.',
        icon: 'megaphone',
        lang: true,
        render: ({ content, setSection }) => (
            <>
                <div className="grid gap-4 sm:grid-cols-2">
                    <TextField
                        label="Eyebrow"
                        value={content.news?.eyebrow ?? ''}
                        onChange={(value) =>
                            setSection('news', {
                                ...content.news,
                                eyebrow: value,
                            })
                        }
                    />
                    <TextField
                        label="Judul"
                        value={content.news?.title ?? ''}
                        onChange={(value) =>
                            setSection('news', {
                                ...content.news,
                                title: value,
                            })
                        }
                    />
                </div>
                <div className="rounded-xl border bg-muted/30 p-4">
                    <p className="text-sm font-medium">
                        Kartu berita dikelola dari menu Berita
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Berita yang berstatus terbit otomatis muncul di landing
                        page, lengkap dengan kategori, ringkasan, dan foto
                        sampul.
                    </p>
                    <a
                        href="/settings/berita"
                        className="mt-3 inline-flex text-sm font-medium text-primary underline-offset-4 hover:underline"
                    >
                        Kelola berita{' '}
                        <span aria-hidden="true" className="ml-1">
                            →
                        </span>
                    </a>
                </div>
            </>
        ),
    },
    {
        id: 'contact',
        title: 'Kontak & Footer',
        description: 'Judul kontak, tagline, dan tautan legal footer.',
        icon: 'phone',
        lang: true,
        render: ({ content, setSection }) => (
            <>
                <TextField
                    label="Judul kontak"
                    value={content.contact?.heading ?? ''}
                    onChange={(value) =>
                        setSection('contact', {
                            ...content.contact,
                            heading: value,
                        })
                    }
                />
                <TextareaField
                    label="Tagline footer"
                    rows={2}
                    value={content.footer?.tagline ?? ''}
                    onChange={(value) =>
                        setSection('footer', {
                            ...content.footer,
                            tagline: value,
                        })
                    }
                />
                <div className="grid gap-1.5">
                    <Label className="text-xs text-muted-foreground">
                        Tautan legal footer
                    </Label>
                    <p className="text-xs text-muted-foreground">
                        Kosongkan jika halaman belum tersedia. Tautan yang
                        tampil harus memiliki label dan alamat.
                    </p>
                    <RowList
                        rows={content.footer?.legal_links ?? []}
                        schema={[
                            {
                                key: 'label',
                                kind: 'text',
                                label: 'Nama tautan',
                                placeholder: 'Kebijakan privasi',
                            },
                            {
                                key: 'href',
                                kind: 'text',
                                label: 'Alamat (URL, /halaman, atau #bagian)',
                                placeholder: 'https://… atau /privasi',
                            },
                        ]}
                        addLabel="Tambah tautan legal"
                        onChange={(legal_links) =>
                            setSection('footer', {
                                ...content.footer,
                                legal_links,
                            })
                        }
                    />
                </div>
            </>
        ),
    },
    {
        id: 'social',
        title: 'Media Sosial',
        description: 'URL akun yang tampil sebagai ikon di footer beranda.',
        icon: 'globe',
        lang: false,
        render: ({ form }) => {
            const socials = form.data.landing.footer?.socials ?? [];

            return (
                <>
                    <p className="text-sm text-muted-foreground">
                        Isi hanya akun yang aktif. URL harus memakai https://;
                        baris tanpa URL tidak akan ditampilkan di beranda.
                    </p>
                    <RowList
                        rows={socials}
                        schema={[
                            {
                                key: 'label',
                                kind: 'text',
                                label: 'Nama akun',
                                placeholder: 'Instagram',
                            },
                            {
                                key: 'href',
                                kind: 'text',
                                label: 'URL akun',
                                placeholder: 'https://instagram.com/…',
                            },
                        ]}
                        addLabel="Tambah akun media sosial"
                        onChange={(nextSocials) =>
                            form.setData('landing', {
                                ...form.data.landing,
                                footer: {
                                    ...form.data.landing.footer,
                                    socials: nextSocials,
                                },
                            })
                        }
                    />
                </>
            );
        },
    },
];

/* -------------------------------------------------------------------- page */

export default function WebsiteSettingsPage({
    setting,
}: {
    setting: SchoolSetting;
}) {
    const form = useForm<WebsiteForm>({
        logo: null,
        favicon: null,
        remove_favicon: false,
        hero_photo: null,
        logo_bg: setting.logo_bg ?? null,
        header_bg: setting.header_bg ?? null,
        footer_bg: setting.footer_bg ?? null,
        landing: deepMerge(
            DEFAULT_LANDING,
            (setting.landing ?? {}) as Partial<WebsiteLanding>,
        ),
        landing_en: deepMerge(
            DEFAULT_LANDING_EN,
            (setting.landing_en ?? {}) as Partial<WebsiteLanding>,
        ),
    });

    const [lang, setLang] = useState<'id' | 'en'>('id');
    const [previewOpen, setPreviewOpen] = useState(false);
    const [open, setOpen] = useState<Record<string, boolean>>({
        media: true,
        hero: true,
    });

    const content = lang === 'en' ? form.data.landing_en : form.data.landing;

    const setSection = (
        key: keyof WebsiteLanding,
        value: WebsiteLanding[keyof WebsiteLanding],
    ) => {
        if (lang === 'en') {
            form.setData('landing_en', {
                ...form.data.landing_en,
                [key]: value,
            });

            return;
        }

        form.setData('landing', { ...form.data.landing, [key]: value });
    };

    const ctx: SectionCtx = {
        content,
        lang,
        setting,
        form,
        setSection,
    };

    const errors = Object.values(form.errors);

    const submit = (event?: React.FormEvent) => {
        event?.preventDefault();
        form.put('/settings/website', {
            preserveScroll: true,
            forceFormData: true,
        });
    };

    const toggleSection = (id: string, value: boolean) =>
        setOpen((prev) => ({ ...prev, [id]: value }));

    const setAll = (value: boolean) =>
        setOpen(Object.fromEntries(SECTIONS.map((s) => [s.id, value])));

    const jumpTo = (id: string) => {
        toggleSection(id, true);
        requestAnimationFrame(() => {
            document
                .getElementById(id)
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    };

    const [logoPreview, setLogoPreview] = useState<string | null>(
        setting.logo_url,
    );
    const [heroPreview, setHeroPreview] = useState<string | null>(
        setting.hero_url,
    );

    useEffect(() => {
        if (!form.data.logo) {
            setLogoPreview(setting.logo_url);

            return;
        }

        const url = URL.createObjectURL(form.data.logo);
        setLogoPreview(url);

        return () => URL.revokeObjectURL(url);
    }, [form.data.logo, setting.logo_url]);

    useEffect(() => {
        if (!form.data.hero_photo) {
            setHeroPreview(setting.hero_url);

            return;
        }

        const url = URL.createObjectURL(form.data.hero_photo);
        setHeroPreview(url);

        return () => URL.revokeObjectURL(url);
    }, [form.data.hero_photo, setting.hero_url]);

    return (
        <>
            <Head title="Tampilan Website" />

            <div className="space-y-5 pb-24">
                {/* Page header */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-gradient-to-br from-muted/70 via-background to-muted/40 p-5">
                    <div className="flex items-center gap-4">
                        <Icon3D name="layout" className="size-12" />
                        <div>
                            <h1 className="text-xl font-semibold tracking-tight">
                                Tampilan Website
                            </h1>
                            <p className="max-w-xl text-sm text-muted-foreground">
                                Kelola logo, warna, dan seluruh konten landing
                                page. Perubahan langsung tampil di beranda.
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setPreviewOpen(true)}
                        >
                            <Eye className="size-4" />
                            Pratinjau
                        </Button>
                        <Button
                            type="button"
                            onClick={() => submit()}
                            disabled={form.processing}
                        >
                            <Save className="size-4" />
                            {form.processing ? 'Menyimpan…' : 'Simpan'}
                        </Button>
                    </div>
                </div>

                {errors.length > 0 && (
                    <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
                        <p className="font-semibold">
                            Periksa kembali isian form:
                        </p>
                        <ul className="mt-2 list-inside list-disc space-y-1">
                            {errors.map((error, index) => (
                                <li key={index}>{error}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Sticky toolbar */}
                <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-background/95 p-3 shadow-sm backdrop-blur">
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-2 text-sm font-medium">
                            <Languages className="size-4 text-muted-foreground" />
                            Bahasa konten
                        </div>
                        <div className="inline-flex rounded-lg border p-0.5">
                            {(
                                [
                                    ['id', 'Indonesia'],
                                    ['en', 'English'],
                                ] as const
                            ).map(([code, label]) => (
                                <button
                                    key={code}
                                    type="button"
                                    onClick={() => setLang(code)}
                                    aria-pressed={lang === code}
                                    className={cn(
                                        'rounded-md px-3 py-1.5 text-sm font-medium transition',
                                        lang === code
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                        {form.isDirty ? (
                            <Badge
                                variant="outline"
                                className="gap-1 border-amber-500/40 text-amber-600"
                            >
                                <span className="size-1.5 rounded-full bg-amber-500" />
                                Belum disimpan
                            </Badge>
                        ) : (
                            <Badge
                                variant="outline"
                                className="gap-1 text-muted-foreground"
                            >
                                <Check className="size-3" />
                                Tersimpan
                            </Badge>
                        )}
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setAll(true)}
                        >
                            Buka semua
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setAll(false)}
                        >
                            Tutup semua
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => form.reset()}
                            disabled={!form.isDirty}
                            title="Batalkan perubahan yang belum disimpan"
                        >
                            <RotateCcw className="size-4" />
                            Reset
                        </Button>
                    </div>
                </div>

                {/* Section jump nav */}
                <div className="flex flex-wrap gap-2">
                    {SECTIONS.map((section) => (
                        <button
                            key={section.id}
                            type="button"
                            onClick={() => jumpTo(section.id)}
                            className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-xs font-medium transition hover:border-primary hover:text-primary"
                        >
                            <Icon3D name={section.icon} className="size-5" />
                            {section.title}
                            {section.lang && lang === 'en' && (
                                <span className="rounded bg-muted px-1 text-[10px] font-bold">
                                    EN
                                </span>
                            )}
                        </button>
                    ))}
                </div>

                <form onSubmit={submit} className="space-y-3">
                    {SECTIONS.map((section) => (
                        <Collapsible
                            key={section.id}
                            open={!!open[section.id]}
                            onOpenChange={(value) =>
                                toggleSection(section.id, value)
                            }
                        >
                            <div
                                id={section.id}
                                className="scroll-mt-24 overflow-hidden rounded-xl border bg-card shadow-xs"
                            >
                                <CollapsibleTrigger asChild>
                                    <button
                                        type="button"
                                        className="flex w-full items-center gap-3 p-4 text-left transition hover:bg-muted/40"
                                    >
                                        <Icon3D
                                            name={section.icon}
                                            className="size-10 shrink-0"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2">
                                                <p className="font-medium">
                                                    {section.title}
                                                </p>
                                                {section.lang &&
                                                    lang === 'en' && (
                                                        <Badge
                                                            variant="secondary"
                                                            className="text-[10px]"
                                                        >
                                                            EN
                                                        </Badge>
                                                    )}
                                            </div>
                                            {section.description && (
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {section.description}
                                                </p>
                                            )}
                                        </div>
                                        <ChevronDown
                                            className={cn(
                                                'size-4 shrink-0 text-muted-foreground transition-transform',
                                                open[section.id] &&
                                                    'rotate-180',
                                            )}
                                        />
                                    </button>
                                </CollapsibleTrigger>
                                <CollapsibleContent>
                                    <div className="space-y-4 border-t bg-muted/10 p-4">
                                        {section.render(ctx)}
                                    </div>
                                </CollapsibleContent>
                            </div>
                        </Collapsible>
                    ))}

                    <div className="flex justify-end gap-2 pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => form.reset()}
                            disabled={!form.isDirty || form.processing}
                        >
                            <RotateCcw className="size-4" />
                            Reset
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            <Save className="size-4" />
                            {form.processing
                                ? 'Menyimpan…'
                                : 'Simpan Tampilan Website'}
                        </Button>
                    </div>
                </form>
            </div>

            {/* Live preview */}
            <Sheet open={previewOpen} onOpenChange={setPreviewOpen}>
                <SheetContent
                    side="right"
                    className="w-full gap-0 p-0 sm:max-w-[560px]"
                >
                    <SheetHeader className="border-b">
                        <SheetTitle className="flex items-center gap-2">
                            <Icon3D name="eye" className="size-6" />
                            Pratinjau Beranda
                        </SheetTitle>
                        <SheetDescription>
                            Perkiraan tampilan landing page dari konten yang
                            sedang Anda isi (belum tentu persis sama dengan
                            beranda asli).
                        </SheetDescription>
                    </SheetHeader>
                    <div className="flex-1 overflow-y-auto p-4">
                        <LandingPreview
                            content={content}
                            lang={lang}
                            schoolName={setting.school_name}
                            logoUrl={logoPreview}
                            heroUrl={heroPreview}
                        />
                    </div>
                </SheetContent>
            </Sheet>
        </>
    );
}

WebsiteSettingsPage.layout = {
    breadcrumbs: [{ title: 'Tampilan Website', href: '/settings/website' }],
};
