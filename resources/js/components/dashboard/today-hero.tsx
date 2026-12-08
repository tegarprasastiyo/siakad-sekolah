import { Link } from '@inertiajs/react';
import { CalendarDays } from 'lucide-react';
import {
    calendarHref,
    formatDay,
    SemesterRuler,
} from '@/components/dashboard/semester-ruler';
import type { AgendaEvent } from '@/components/dashboard/semester-ruler';
import { Badge } from '@/components/ui/badge';
import { categoryDot, categoryLabel } from '@/lib/calendar';
import { cn } from '@/lib/utils';

const DAY = 24 * 60 * 60 * 1000;

const toTime = (iso: string) => new Date(`${iso}T00:00:00`).getTime();

function greeting(hour: number): string {
    if (hour < 11) return 'Selamat pagi';
    if (hour < 15) return 'Selamat siang';
    if (hour < 18) return 'Selamat sore';

    return 'Selamat malam';
}

function semesterStatus(start: string, end: string, today: string) {
    const startTime = toTime(start);
    const endTime = toTime(end);
    const todayTime = toTime(today);
    const totalWeeks = Math.max(
        Math.ceil((endTime - startTime + DAY) / (7 * DAY)),
        1,
    );

    if (todayTime < startTime) {
        const days = Math.round((startTime - todayTime) / DAY);

        return {
            week: null,
            totalWeeks,
            line: `Semester dimulai ${days} hari lagi.`,
        };
    }

    if (todayTime > endTime) {
        return { week: null, totalWeeks, line: 'Semester ini sudah berakhir.' };
    }

    const week = Math.min(
        Math.floor((todayTime - startTime) / (7 * DAY)) + 1,
        totalWeeks,
    );
    const daysLeft = Math.round((endTime - todayTime) / DAY);

    return {
        week,
        totalWeeks,
        line:
            daysLeft === 0
                ? 'Hari ini hari terakhir semester.'
                : `${daysLeft} hari lagi sampai akhir semester.`,
    };
}

export function TodayHero({
    name,
    today,
    hour,
    roleLabels,
    yearName,
    semesterName,
    semester,
    events,
}: {
    name: string;
    today: string;
    hour: number;
    roleLabels: string[];
    yearName: string | null;
    semesterName: string | null;
    semester: { start: string; end: string } | null;
    events: AgendaEvent[];
}) {
    const dateTitle = new Date(`${today}T00:00:00`).toLocaleDateString(
        'id-ID',
        {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        },
    );
    const hello = greeting(hour);
    const status = semester
        ? semesterStatus(semester.start, semester.end, today)
        : null;
    const upcoming = events.filter((event) => event.end >= today).slice(0, 3);

    return (
        <section
            aria-labelledby="today-title"
            className="rounded-xl border bg-card p-5 text-card-foreground shadow-sm sm:p-6"
        >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                    <h1
                        id="today-title"
                        className="font-serif text-2xl font-semibold tracking-tight sm:text-3xl"
                    >
                        {dateTitle}
                    </h1>
                    <p className="mt-1 text-muted-foreground">
                        {hello}, {name}.
                    </p>
                </div>
                {roleLabels.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                        {roleLabels.slice(0, 3).map((label) => (
                            <Badge key={label} variant="secondary">
                                {label}
                            </Badge>
                        ))}
                    </div>
                )}
            </div>

            {semester && status ? (
                <SemesterRuler
                    start={semester.start}
                    end={semester.end}
                    today={today}
                    events={events}
                />
            ) : (
                <p className="mt-4 text-sm text-muted-foreground">
                    Tahun ajaran aktif belum diatur, jadi penggaris semester
                    belum bisa ditampilkan.
                </p>
            )}

            <div className="grid gap-5 border-t pt-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
                <div>
                    <p className="text-sm font-medium">
                        {yearName ? `Tahun ajaran ${yearName}` : 'Tahun ajaran'}
                        {semesterName ? `, semester ${semesterName}` : ''}
                    </p>
                    {status && (
                        <p className="mt-1 text-sm text-muted-foreground">
                            {status.week !== null &&
                                `Pekan ke-${status.week} dari ${status.totalWeeks}. `}
                            {status.line}
                        </p>
                    )}
                </div>

                <div>
                    <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-medium">Agenda berikutnya</p>
                        <Link
                            href="/kalender"
                            className="text-sm font-medium text-primary hover:underline"
                        >
                            Buka kalender
                        </Link>
                    </div>
                    {upcoming.length === 0 ? (
                        <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                            <CalendarDays className="size-4 shrink-0" />
                            Belum ada agenda sampai akhir semester.
                        </p>
                    ) : (
                        <ul className="mt-2 space-y-1">
                            {upcoming.map((event) => (
                                <li key={event.id}>
                                    <Link
                                        href={calendarHref(event.start)}
                                        className="-mx-2 flex items-center gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-muted"
                                    >
                                        <span
                                            className={cn(
                                                'size-2 shrink-0 rounded-full',
                                                categoryDot[event.category],
                                            )}
                                        />
                                        <span className="min-w-0 flex-1 truncate">
                                            {event.title}
                                        </span>
                                        <span className="shrink-0 text-xs text-muted-foreground">
                                            {categoryLabel[event.category]},{' '}
                                            {event.start <= today
                                                ? 'berlangsung'
                                                : formatDay(event.start)}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </section>
    );
}
