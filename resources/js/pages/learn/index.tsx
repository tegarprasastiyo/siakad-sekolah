import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    BookOpen,
    CalendarClock,
    ClipboardCheck,
    ClipboardList,
    GraduationCap,
    LibraryBig,
    Percent,
    School,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import type {
    LearnAssignment,
    LearnMaterial,
    LearnSchedule,
    LearnStat,
    LearnStudentSummary,
    LearnSubmission,
    LearnTeacherSummary,
    LearnToday,
} from '@/types';

type Props = {
    role: 'student' | 'teacher' | 'staff';
    today: LearnToday;
    student?: LearnStudentSummary;
    teacher?: LearnTeacherSummary;
    schedules?: LearnSchedule[];
    assignments?: LearnAssignment[];
    materials?: LearnMaterial[];
    submissions?: LearnSubmission[];
    stats?: LearnStat[];
    can?: { students: boolean; schedules: boolean; materials: boolean };
};

function formatDate(value: string | null | undefined): string {
    if (!value) {
        return '—';
    }

    return new Date(value).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

export default function LearnDashboard(props: Props) {
    const { role, today } = props;

    return (
        <>
            <Head title="Ruang Belajar" />
            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <span className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                    Ruang Belajar
                                </span>
                                <CardTitle className="mt-1 text-xl">
                                    Pembelajaran Daring
                                </CardTitle>
                                <CardDescription className="mt-1">
                                    {today.label}
                                </CardDescription>
                            </div>
                            <div className="flex flex-wrap gap-1">
                                {role === 'student' && <Badge>Murid</Badge>}
                                {role === 'teacher' && (
                                    <Badge variant="secondary">Guru</Badge>
                                )}
                                {role === 'staff' && (
                                    <Badge variant="outline">Staf</Badge>
                                )}
                            </div>
                        </div>
                    </CardHeader>
                </Card>

                {role === 'student' && <StudentView {...props} />}
                {role === 'teacher' && <TeacherView {...props} />}
                {role === 'staff' && <StaffView {...props} />}
            </div>
        </>
    );
}

function StatCard({
    icon: Icon,
    label,
    value,
    hint,
}: {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    value: string | number;
    hint?: string;
}) {
    return (
        <Card>
            <CardContent className="flex items-center gap-4 pt-6">
                <div className="flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-5" />
                </div>
                <div>
                    <div className="text-2xl font-semibold">{value}</div>
                    <div className="text-sm text-muted-foreground">{label}</div>
                    {hint && (
                        <div className="text-xs text-muted-foreground">
                            {hint}
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

function ScheduleList({ schedules }: { schedules: LearnSchedule[] }) {
    if (schedules.length === 0) {
        return (
            <p className="px-4 pb-4 text-sm text-muted-foreground">
                Tidak ada jadwal hari ini.
            </p>
        );
    }

    return (
        <ul className="divide-y">
            {schedules.map((schedule) => (
                <li
                    key={schedule.id}
                    className="flex items-center gap-3 px-4 py-3 text-sm"
                >
                    <span className="w-24 shrink-0 text-xs text-muted-foreground">
                        {schedule.start_time ?? '—'} –{' '}
                        {schedule.end_time ?? '—'}
                    </span>
                    <div className="min-w-0">
                        <div className="truncate font-medium">
                            {schedule.subject?.name ?? '—'}
                        </div>
                        <div className="truncate text-xs text-muted-foreground">
                            {schedule.teacher?.name ??
                                schedule.school_class?.name ??
                                '—'}
                            {schedule.room ? ` · ${schedule.room}` : ''}
                        </div>
                    </div>
                </li>
            ))}
        </ul>
    );
}

function AssignmentStatus({ assignment }: { assignment: LearnAssignment }) {
    const submission = assignment.my_submission;

    if (!submission) {
        return <Badge variant="outline">Belum dikumpulkan</Badge>;
    }

    if (submission.score !== null && submission.score !== undefined) {
        return <Badge>Dinilai {String(submission.score)}</Badge>;
    }

    return <Badge variant="secondary">Terkumpul</Badge>;
}

function StudentView({
    student,
    schedules = [],
    assignments = [],
    materials = [],
}: Props) {
    const summary = student?.summary;
    const attendance = summary?.attendance;

    return (
        <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    icon={BookOpen}
                    label="Mata Pelajaran"
                    value={summary?.subjects ?? 0}
                />
                <StatCard
                    icon={ClipboardList}
                    label="Tugas Menunggu"
                    value={summary?.pending_assignments ?? 0}
                />
                <StatCard
                    icon={Percent}
                    label="Rata-rata Nilai"
                    value={summary?.average_grade ?? '—'}
                />
                <StatCard
                    icon={ClipboardCheck}
                    label="Hadir Bulan Ini"
                    value={attendance?.hadir ?? 0}
                    hint={
                        attendance
                            ? `Izin ${attendance.izin} · Sakit ${attendance.sakit} · Alpha ${attendance.alpha}`
                            : undefined
                    }
                />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                    <CardHeader className="flex-row items-center justify-between">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <CalendarClock className="size-4" />
                            Jadwal Hari Ini
                        </CardTitle>
                    </CardHeader>
                    <ScheduleList schedules={schedules} />
                </Card>

                <Card>
                    <CardHeader className="flex-row items-center justify-between">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <ClipboardList className="size-4" />
                            Tugas Terbaru
                        </CardTitle>
                        <Link
                            href="/belajar/tugas"
                            className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                        >
                            Lihat semua
                            <ArrowRight className="size-3" />
                        </Link>
                    </CardHeader>
                    <CardContent className="px-0">
                        {assignments.length === 0 ? (
                            <p className="px-4 pb-2 text-sm text-muted-foreground">
                                Belum ada tugas.
                            </p>
                        ) : (
                            <ul className="divide-y">
                                {assignments.map((assignment) => (
                                    <li
                                        key={assignment.id}
                                        className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                                    >
                                        <div className="min-w-0">
                                            <div className="truncate font-medium">
                                                {assignment.title}
                                            </div>
                                            <div className="truncate text-xs text-muted-foreground">
                                                {assignment.subject?.name ??
                                                    '—'}
                                                {assignment.due_date
                                                    ? ` · Tenggat ${formatDate(assignment.due_date)}`
                                                    : ''}
                                            </div>
                                        </div>
                                        <AssignmentStatus
                                            assignment={assignment}
                                        />
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>

                <Card className="lg:col-span-2">
                    <CardHeader className="flex-row items-center justify-between">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <LibraryBig className="size-4" />
                            Materi Terbaru
                        </CardTitle>
                        <Link
                            href="/belajar/materi"
                            className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                        >
                            Lihat semua
                            <ArrowRight className="size-3" />
                        </Link>
                    </CardHeader>
                    <CardContent className="px-0">
                        {materials.length === 0 ? (
                            <p className="px-4 pb-2 text-sm text-muted-foreground">
                                Belum ada materi.
                            </p>
                        ) : (
                            <ul className="divide-y">
                                {materials.map((material) => (
                                    <li
                                        key={material.id}
                                        className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                                    >
                                        <div className="min-w-0">
                                            <div className="truncate font-medium">
                                                {material.title}
                                            </div>
                                            <div className="truncate text-xs text-muted-foreground">
                                                {material.subject?.name ?? '—'}
                                                {material.teacher?.name
                                                    ? ` · ${material.teacher.name}`
                                                    : ''}
                                            </div>
                                        </div>
                                        {material.published_at && (
                                            <span className="text-xs whitespace-nowrap text-muted-foreground">
                                                {formatDate(
                                                    material.published_at,
                                                )}
                                            </span>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>
            </div>

            <div className="flex flex-wrap gap-2">
                <Link
                    href="/grades"
                    className="inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-600"
                >
                    <Percent className="size-3.5" />
                    Nilai Saya
                </Link>
                <Link
                    href="/attendances"
                    className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-600"
                >
                    <ClipboardCheck className="size-3.5" />
                    Presensi Saya
                </Link>
                <Link
                    href="/schedules"
                    className="inline-flex items-center gap-1.5 rounded-md bg-slate-500 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-600"
                >
                    <CalendarClock className="size-3.5" />
                    Jadwal Lengkap
                </Link>
            </div>
        </>
    );
}

function TeacherView({ teacher, schedules = [], submissions = [] }: Props) {
    return (
        <>
            <div className="grid gap-4 sm:grid-cols-3">
                <StatCard
                    icon={School}
                    label="Kelas Diampu"
                    value={teacher?.classes ?? 0}
                />
                <StatCard
                    icon={ClipboardList}
                    label="Tugas Dibuat"
                    value={teacher?.assignments ?? 0}
                />
                <StatCard
                    icon={ClipboardCheck}
                    label="Belum Dinilai"
                    value={teacher?.ungraded ?? 0}
                />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                    <CardHeader className="flex-row items-center justify-between">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <CalendarClock className="size-4" />
                            Jadwal Mengajar Hari Ini
                        </CardTitle>
                    </CardHeader>
                    <ScheduleList schedules={schedules} />
                </Card>

                <Card>
                    <CardHeader className="flex-row items-center justify-between">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <ClipboardCheck className="size-4" />
                            Pengumpulan Terbaru
                        </CardTitle>
                        <Link
                            href="/belajar/tugas"
                            className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                        >
                            Tugas saya
                            <ArrowRight className="size-3" />
                        </Link>
                    </CardHeader>
                    <CardContent className="px-0">
                        {submissions.length === 0 ? (
                            <p className="px-4 pb-2 text-sm text-muted-foreground">
                                Belum ada pengumpulan.
                            </p>
                        ) : (
                            <ul className="divide-y">
                                {submissions.map((submission) => (
                                    <li
                                        key={submission.id}
                                        className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                                    >
                                        <div className="min-w-0">
                                            <div className="truncate font-medium">
                                                {submission.student?.name ??
                                                    '—'}
                                            </div>
                                            <div className="truncate text-xs text-muted-foreground">
                                                {submission.assignment?.title ??
                                                    '—'}
                                                {submission.assignment?.subject
                                                    ?.name
                                                    ? ` · ${submission.assignment.subject.name}`
                                                    : ''}
                                            </div>
                                        </div>
                                        {submission.score !== null &&
                                        submission.score !== undefined ? (
                                            <Badge>
                                                {String(submission.score)}
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline">
                                                Belum dinilai
                                            </Badge>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>
            </div>

            <div className="flex flex-wrap gap-2">
                <Link
                    href="/assignments"
                    className="inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-600"
                >
                    <ClipboardList className="size-3.5" />
                    Kelola Tugas
                </Link>
                <Link
                    href="/materials"
                    className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-600"
                >
                    <LibraryBig className="size-3.5" />
                    Kelola Materi
                </Link>
                <Link
                    href="/grades"
                    className="inline-flex items-center gap-1.5 rounded-md bg-slate-500 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-600"
                >
                    <Percent className="size-3.5" />
                    Input Nilai
                </Link>
                <Link
                    href="/schedules"
                    className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-600"
                >
                    <CalendarClock className="size-3.5" />
                    Jadwal
                </Link>
            </div>
        </>
    );
}

function StaffView({ stats = [], can }: Props) {
    const links: { href: string; label: string; show: boolean }[] = [
        {
            href: '/students',
            label: 'Data Siswa',
            show: can?.students ?? false,
        },
        {
            href: '/belajar/materi',
            label: 'Materi',
            show: can?.materials ?? true,
        },
        {
            href: '/schedules',
            label: 'Jadwal',
            show: can?.schedules ?? false,
        },
    ];

    return (
        <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {stats.map((stat) => (
                    <StatCard
                        key={stat.key}
                        icon={
                            stat.key === 'students'
                                ? GraduationCap
                                : stat.key === 'teachers'
                                  ? GraduationCap
                                  : stat.key === 'classes'
                                    ? School
                                    : BookOpen
                        }
                        label={stat.label}
                        value={stat.value}
                    />
                ))}
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Akses Cepat</CardTitle>
                    <CardDescription>
                        Tautan cepat ke modul pembelajaran.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                    {links
                        .filter((link) => link.show)
                        .map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                className="inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-sm transition-colors hover:bg-accent"
                            >
                                {link.label}
                                <ArrowRight className="size-3.5" />
                            </Link>
                        ))}
                </CardContent>
            </Card>
        </>
    );
}

LearnDashboard.layout = {
    breadcrumbs: [{ title: 'Ruang Belajar', href: '/belajar' }],
};
