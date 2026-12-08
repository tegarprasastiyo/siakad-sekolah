import { Link } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { categoryDot, categoryLabel } from '@/lib/calendar';
import type { CalendarCategory } from '@/lib/calendar';
import { cn } from '@/lib/utils';

export type AgendaEvent = {
    id: number;
    title: string;
    category: CalendarCategory;
    start: string;
    end: string;
};

const DAY = 24 * 60 * 60 * 1000;

const toTime = (iso: string) => new Date(`${iso}T00:00:00`).getTime();

const monthShort = (time: number) =>
    new Date(time).toLocaleDateString('id-ID', { month: 'short' });

export const formatDay = (iso: string) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
    });

export const calendarHref = (iso: string) =>
    `/kalender?bulan=${iso.slice(0, 7)}`;

/**
 * Penggaris satu semester: garis bulan, titik agenda, dan penanda hari ini
 * yang bergerak dari awal semester ke posisi hari ini saat halaman dibuka.
 */
export function SemesterRuler({
    start,
    end,
    today,
    events,
}: {
    start: string;
    end: string;
    today: string;
    events: AgendaEvent[];
}) {
    const startTime = toTime(start);
    const endTime = toTime(end);
    const span = Math.max(endTime - startTime, DAY);
    const position = (time: number) =>
        Math.min(Math.max(((time - startTime) / span) * 100, 0), 100);

    const todayPosition = position(toTime(today));
    const [revealed, setRevealed] = useState(false);

    useEffect(() => {
        const frame = requestAnimationFrame(() => setRevealed(true));

        return () => cancelAnimationFrame(frame);
    }, []);

    const months: { time: number; label: string }[] = [];
    const cursor = new Date(startTime);
    cursor.setDate(1);
    cursor.setMonth(cursor.getMonth() + 1);

    while (cursor.getTime() < endTime) {
        months.push({
            time: cursor.getTime(),
            label: monthShort(cursor.getTime()),
        });
        cursor.setMonth(cursor.getMonth() + 1);
    }

    return (
        <div className="pt-9 pb-6">
            <div className="relative h-2">
                <div className="absolute inset-0 rounded-full bg-muted" />
                <div
                    className="absolute inset-y-0 left-0 rounded-full bg-primary transition-[width] duration-1000 ease-out motion-reduce:transition-none"
                    style={{ width: `${revealed ? todayPosition : 0}%` }}
                />

                {months.map((month) => (
                    <div
                        key={month.time}
                        className="absolute top-full mt-1.5 -translate-x-1/2 text-xs text-muted-foreground"
                        style={{ left: `${position(month.time)}%` }}
                    >
                        <span className="mx-auto mb-1 block h-1.5 w-px bg-border" />
                        {month.label}
                    </div>
                ))}

                {events.map((event) => (
                    <Tooltip key={event.id}>
                        <TooltipTrigger asChild>
                            <Link
                                href={calendarHref(event.start)}
                                aria-label={`${event.title}, ${formatDay(event.start)}`}
                                className={cn(
                                    'absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card transition-[opacity,scale] delay-700 duration-300 hover:scale-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none',
                                    categoryDot[event.category],
                                    revealed ? 'opacity-100' : 'opacity-0',
                                )}
                                style={{
                                    left: `${position(toTime(event.start))}%`,
                                }}
                            />
                        </TooltipTrigger>
                        <TooltipContent>
                            {event.title} ({categoryLabel[event.category]},{' '}
                            {formatDay(event.start)})
                        </TooltipContent>
                    </Tooltip>
                ))}

                <div
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-[left] duration-1000 ease-out motion-reduce:transition-none"
                    style={{ left: `${revealed ? todayPosition : 0}%` }}
                >
                    <span
                        className={cn(
                            'absolute bottom-full mb-2.5 text-xs font-medium whitespace-nowrap text-primary',
                            todayPosition > 85
                                ? 'right-0'
                                : todayPosition < 15
                                  ? 'left-0'
                                  : 'left-1/2 -translate-x-1/2',
                        )}
                    >
                        Hari ini
                    </span>
                    <span className="block size-4 rounded-full border-[3px] border-card bg-primary shadow-sm" />
                </div>
            </div>
        </div>
    );
}
