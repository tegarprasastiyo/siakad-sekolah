export type CalendarCategory =
    | 'libur'
    | 'ujian'
    | 'rapat'
    | 'kegiatan'
    | 'lainnya';

export const categoryLabel: Record<CalendarCategory, string> = {
    libur: 'Libur',
    ujian: 'Ujian',
    rapat: 'Rapat',
    kegiatan: 'Kegiatan',
    lainnya: 'Lainnya',
};

export const categoryDot: Record<CalendarCategory, string> = {
    libur: 'bg-red-500',
    ujian: 'bg-amber-500',
    rapat: 'bg-sky-500',
    kegiatan: 'bg-emerald-500',
    lainnya: 'bg-slate-400',
};
