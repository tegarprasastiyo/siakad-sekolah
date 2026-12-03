export type StaffAttendanceStatus =
    | 'hadir'
    | 'izin'
    | 'sakit'
    | 'dinas'
    | 'alpha';

export const statusLabel: Record<StaffAttendanceStatus, string> = {
    hadir: 'Hadir',
    izin: 'Izin',
    sakit: 'Sakit',
    dinas: 'Dinas luar',
    alpha: 'Alpa',
};
