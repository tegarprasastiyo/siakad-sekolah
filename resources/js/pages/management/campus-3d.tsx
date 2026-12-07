import { Head } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import CampusScene from '@/components/campus-3d/campus-scene';
import type { SceneItem } from '@/components/campus-3d/campus-scene';
import Heading from '@/components/heading';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useAppearance } from '@/hooks/use-appearance';

type ClassRow = {
    id: number;
    name: string;
    grade: number | null;
    major: string;
    major_name: string;
    students: number;
    attendance_rate: number | null;
    /** null untuk murid & orang tua. */
    alpha: number | null;
    discipline: number | null;
    achievements: number;
    ekskul_rate: number;
};

type RoomRow = {
    id: number;
    code: string;
    name: string;
    type: string;
    building: string;
    capacity: number | null;
    condition: 'baik' | 'rusak_ringan' | 'rusak_berat';
    open_damage: number;
};

type Props = {
    activeYear: string | null;
    windowDays: number;
    classes: ClassRow[];
    rooms: RoomRow[];
    restricted: boolean;
    ownClassIds: number[];
};

type Metric = 'attendance' | 'alpha' | 'discipline' | 'achievements' | 'ekskul';
type Layer = 'classes' | 'rooms';

// Satu hue (biru), terang → gelap untuk besaran.
const RAMP = ['#cfe1f7', '#9cc2ee', '#5e9be0', '#2f74c8', '#1c4f91'];
const EMPTY = '#a1a1aa';
// Warna status selalu disertai label teks di legenda dan tooltip.
const STATUS = { good: '#2f9e5b', warning: '#e0a526', critical: '#d64545' };

const METRICS: { value: Metric; label: string }[] = [
    { value: 'attendance', label: 'Kehadiran' },
    { value: 'alpha', label: 'Alpa' },
    { value: 'discipline', label: 'Pelanggaran' },
    { value: 'achievements', label: 'Prestasi' },
    { value: 'ekskul', label: 'Ikut ekskul' },
];

function attendanceBand(rate: number | null) {
    if (rate === null) {
        return { color: EMPTY, label: 'Belum ada presensi' };
    }
    if (rate >= 95) {
        return { color: STATUS.good, label: 'Baik (≥ 95%)' };
    }
    if (rate >= 85) {
        return { color: STATUS.warning, label: 'Perlu perhatian (85–95%)' };
    }

    return { color: STATUS.critical, label: 'Kritis (< 85%)' };
}

const conditionBand: Record<
    RoomRow['condition'],
    { color: string; label: string }
> = {
    baik: { color: STATUS.good, label: 'Baik' },
    rusak_ringan: { color: STATUS.warning, label: 'Rusak ringan' },
    rusak_berat: { color: STATUS.critical, label: 'Rusak berat' },
};

function rampColor(
    value: number | null,
    metric: Metric,
    maxValue: number,
): string {
    if (value === null) {
        return EMPTY;
    }
    const step = metric === 'ekskul' ? value / 100 : value / maxValue;

    return RAMP[Math.min(RAMP.length - 1, Math.floor(step * RAMP.length))];
}

function metricValue(row: ClassRow, metric: Metric): number | null {
    switch (metric) {
        case 'attendance':
            return row.attendance_rate;
        case 'alpha':
            return row.alpha;
        case 'discipline':
            return row.discipline;
        case 'achievements':
            return row.achievements;
        case 'ekskul':
            return row.ekskul_rate;
    }
}

function formatMetric(value: number | null, metric: Metric): string {
    if (value === null) {
        return '—';
    }

    return metric === 'attendance' || metric === 'ekskul'
        ? `${value}%`
        : String(value);
}

export default function Campus3dPage({
    activeYear,
    windowDays,
    classes,
    rooms,
    restricted,
    ownClassIds,
}: Props) {
    const metrics = METRICS.filter(
        (item) =>
            !restricted ||
            (item.value !== 'alpha' && item.value !== 'discipline'),
    );
    const { resolvedAppearance } = useAppearance();
    const [layer, setLayer] = useState<Layer>('classes');
    const [metric, setMetric] = useState<Metric>('attendance');
    const [selectedId, setSelectedId] = useState<number | null>(
        ownClassIds[0] ?? null,
    );
    const [hover, setHover] = useState<{
        id: number;
        x: number;
        y: number;
    } | null>(null);

    const maxValue = useMemo(
        () =>
            Math.max(1, ...classes.map((row) => metricValue(row, metric) ?? 0)),
        [classes, metric],
    );
    const classItems = useMemo<SceneItem[]>(() => {
        const maxStudents = Math.max(1, ...classes.map((row) => row.students));

        return [...classes]
            .sort(
                (a, b) =>
                    a.major.localeCompare(b.major) ||
                    (a.grade ?? 0) - (b.grade ?? 0) ||
                    a.name.localeCompare(b.name),
            )
            .map((row) => {
                const value = metricValue(row, metric);

                return {
                    id: row.id,
                    group: row.major,
                    label: row.name,
                    height: row.students / maxStudents,
                    color:
                        metric === 'attendance'
                            ? attendanceBand(value).color
                            : rampColor(value, metric, maxValue),
                };
            });
    }, [classes, metric, maxValue]);

    const roomItems = useMemo<SceneItem[]>(() => {
        const maxCapacity = Math.max(
            1,
            ...rooms.map((room) => room.capacity ?? 0),
        );

        return rooms.map((room) => ({
            id: room.id,
            group: room.building,
            label: room.code,
            height: (room.capacity ?? maxCapacity / 3) / maxCapacity,
            color:
                room.open_damage > 0 && room.condition === 'baik'
                    ? STATUS.warning
                    : conditionBand[room.condition].color,
        }));
    }, [rooms]);

    const items = layer === 'classes' ? classItems : roomItems;
    const selectedClass =
        layer === 'classes'
            ? classes.find((row) => row.id === selectedId)
            : undefined;
    const selectedRoom =
        layer === 'rooms'
            ? rooms.find((room) => room.id === selectedId)
            : undefined;
    const hoveredClass =
        hover && layer === 'classes'
            ? classes.find((row) => row.id === hover.id)
            : undefined;
    const hoveredRoom =
        hover && layer === 'rooms'
            ? rooms.find((room) => room.id === hover.id)
            : undefined;

    const legend =
        layer === 'rooms'
            ? [
                  ...Object.values(conditionBand),
                  {
                      color: STATUS.warning,
                      label: 'Ada laporan kerusakan terbuka',
                  },
              ].filter(
                  (item, index, all) =>
                      all.findIndex((other) => other.label === item.label) ===
                      index,
              )
            : metric === 'attendance'
              ? [
                    attendanceBand(100),
                    attendanceBand(90),
                    attendanceBand(50),
                    attendanceBand(null),
                ]
              : [
                    { color: RAMP[0], label: 'Rendah' },
                    { color: RAMP[2], label: 'Sedang' },
                    {
                        color: RAMP[4],
                        label:
                            metric === 'ekskul'
                                ? 'Tinggi (100%)'
                                : `Tertinggi (${maxValue})`,
                    },
                ];

    const switchLayer = (value: string) => {
        if (value === 'classes' || value === 'rooms') {
            setLayer(value);
            setSelectedId(null);
            setHover(null);
        }
    };

    return (
        <>
            <Head title="Dashboard 3D" />
            <div className="space-y-4 p-4 sm:p-6">
                <Heading
                    variant="small"
                    title="Dashboard 3D"
                    description={
                        layer === 'classes'
                            ? `Tiap gedung adalah satu kelas, dikelompokkan per jurusan. Tinggi = jumlah siswa aktif; warna = metrik terpilih (kehadiran${restricted ? '' : ' & alpa'} ${windowDays} hari terakhir, lainnya tahun ajaran ${activeYear ?? 'aktif'}). Seret untuk memutar, gulir untuk zoom, klik gedung untuk rincian.`
                            : 'Tiap gedung adalah satu ruang, dikelompokkan per bangunan. Tinggi = kapasitas; warna = kondisi ruang.'
                    }
                />

                <div className="flex flex-wrap items-center gap-3">
                    {rooms.length > 0 && (
                        <ToggleGroup
                            type="single"
                            variant="outline"
                            size="sm"
                            value={layer}
                            onValueChange={switchLayer}
                            aria-label="Lapisan"
                        >
                            <ToggleGroupItem value="classes">
                                Kelas
                            </ToggleGroupItem>
                            <ToggleGroupItem value="rooms">
                                Sarpras
                            </ToggleGroupItem>
                        </ToggleGroup>
                    )}
                    {layer === 'classes' && (
                        <ToggleGroup
                            type="single"
                            variant="outline"
                            size="sm"
                            value={metric}
                            onValueChange={(value) =>
                                value && setMetric(value as Metric)
                            }
                            aria-label="Metrik warna"
                        >
                            {metrics.map((item) => (
                                <ToggleGroupItem
                                    key={item.value}
                                    value={item.value}
                                >
                                    {item.label}
                                </ToggleGroupItem>
                            ))}
                        </ToggleGroup>
                    )}
                </div>

                <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
                    <Card className="overflow-hidden py-0">
                        <div className="relative h-[60vh] min-h-[380px]">
                            {items.length === 0 ? (
                                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                                    Belum ada kelas dengan siswa aktif.
                                </div>
                            ) : (
                                <CampusScene
                                    items={items}
                                    dark={resolvedAppearance === 'dark'}
                                    selectedId={selectedId}
                                    onHover={(id, x, y) =>
                                        setHover(
                                            id === null ? null : { id, x, y },
                                        )
                                    }
                                    onSelect={setSelectedId}
                                />
                            )}
                            {hover && (hoveredClass || hoveredRoom) && (
                                <div
                                    className="pointer-events-none absolute z-10 rounded-md border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md"
                                    style={{
                                        left: hover.x + 14,
                                        top: hover.y + 14,
                                    }}
                                >
                                    {hoveredClass && (
                                        <>
                                            <div className="font-semibold">
                                                {hoveredClass.name}
                                            </div>
                                            <div>
                                                {hoveredClass.students} siswa
                                            </div>
                                            <div>
                                                {
                                                    METRICS.find(
                                                        (item) =>
                                                            item.value ===
                                                            metric,
                                                    )?.label
                                                }
                                                :{' '}
                                                {formatMetric(
                                                    metricValue(
                                                        hoveredClass,
                                                        metric,
                                                    ),
                                                    metric,
                                                )}
                                                {metric === 'attendance' &&
                                                    ` · ${attendanceBand(hoveredClass.attendance_rate).label}`}
                                            </div>
                                        </>
                                    )}
                                    {hoveredRoom && (
                                        <>
                                            <div className="font-semibold">
                                                {hoveredRoom.code} ·{' '}
                                                {hoveredRoom.name}
                                            </div>
                                            <div>
                                                {
                                                    conditionBand[
                                                        hoveredRoom.condition
                                                    ].label
                                                }
                                            </div>
                                            {hoveredRoom.open_damage > 0 && (
                                                <div>
                                                    {hoveredRoom.open_damage}{' '}
                                                    laporan kerusakan terbuka
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 border-t px-4 py-3 text-xs text-muted-foreground">
                            {legend.map((item) => (
                                <span
                                    key={item.label}
                                    className="flex items-center gap-1.5"
                                >
                                    <span
                                        className="size-3 rounded-sm"
                                        style={{ background: item.color }}
                                    />
                                    {item.label}
                                </span>
                            ))}
                        </div>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                {selectedClass?.name ??
                                    (selectedRoom
                                        ? `${selectedRoom.code} · ${selectedRoom.name}`
                                        : 'Rincian')}
                            </CardTitle>
                            <CardDescription>
                                {selectedClass
                                    ? `${selectedClass.major_name}${ownClassIds.includes(selectedClass.id) ? ' · Kelas saya' : ''}`
                                    : selectedRoom
                                      ? `${selectedRoom.building} · ${selectedRoom.type}`
                                      : 'Klik salah satu gedung untuk melihat rinciannya.'}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {selectedClass && (
                                <dl className="grid grid-cols-[1fr_auto] gap-y-2 text-sm">
                                    <dt className="text-muted-foreground">
                                        Siswa aktif
                                    </dt>
                                    <dd className="font-medium">
                                        {selectedClass.students}
                                    </dd>
                                    <dt className="text-muted-foreground">
                                        Kehadiran {windowDays} hari
                                    </dt>
                                    <dd className="font-medium">
                                        {formatMetric(
                                            selectedClass.attendance_rate,
                                            'attendance',
                                        )}
                                    </dd>
                                    {!restricted && (
                                        <>
                                            <dt className="text-muted-foreground">
                                                Alpa {windowDays} hari
                                            </dt>
                                            <dd className="font-medium">
                                                {selectedClass.alpha}
                                            </dd>
                                            <dt className="text-muted-foreground">
                                                Catatan pelanggaran
                                            </dt>
                                            <dd className="font-medium">
                                                {selectedClass.discipline}
                                            </dd>
                                        </>
                                    )}
                                    <dt className="text-muted-foreground">
                                        Prestasi
                                    </dt>
                                    <dd className="font-medium">
                                        {selectedClass.achievements}
                                    </dd>
                                    <dt className="text-muted-foreground">
                                        Ikut ekskul
                                    </dt>
                                    <dd className="font-medium">
                                        {selectedClass.ekskul_rate}%
                                    </dd>
                                </dl>
                            )}
                            {selectedRoom && (
                                <dl className="grid grid-cols-[1fr_auto] gap-y-2 text-sm">
                                    <dt className="text-muted-foreground">
                                        Kondisi
                                    </dt>
                                    <dd className="font-medium">
                                        {
                                            conditionBand[
                                                selectedRoom.condition
                                            ].label
                                        }
                                    </dd>
                                    <dt className="text-muted-foreground">
                                        Kapasitas
                                    </dt>
                                    <dd className="font-medium">
                                        {selectedRoom.capacity ?? '—'}
                                    </dd>
                                    <dt className="text-muted-foreground">
                                        Laporan kerusakan terbuka
                                    </dt>
                                    <dd className="font-medium">
                                        {selectedRoom.open_damage}
                                    </dd>
                                </dl>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {layer === 'classes' && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                Tabel data
                            </CardTitle>
                            <CardDescription>
                                Angka yang sama dengan tampilan 3D, dalam bentuk
                                tabel.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="overflow-x-auto rounded-md border">
                                <table className="w-full text-sm">
                                    <thead className="bg-muted/50 text-left">
                                        <tr>
                                            <th className="px-3 py-2 font-medium">
                                                Kelas
                                            </th>
                                            <th className="px-3 py-2 font-medium">
                                                Jurusan
                                            </th>
                                            <th className="px-3 py-2 text-center font-medium">
                                                Siswa
                                            </th>
                                            <th className="px-3 py-2 text-center font-medium">
                                                Hadir
                                            </th>
                                            {!restricted && (
                                                <>
                                                    <th className="px-3 py-2 text-center font-medium">
                                                        Alpa
                                                    </th>
                                                    <th className="px-3 py-2 text-center font-medium">
                                                        Pelanggaran
                                                    </th>
                                                </>
                                            )}
                                            <th className="px-3 py-2 text-center font-medium">
                                                Prestasi
                                            </th>
                                            <th className="px-3 py-2 text-center font-medium">
                                                Ekskul
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {classes.map((row) => (
                                            <tr
                                                key={row.id}
                                                className={`cursor-pointer border-t hover:bg-muted/40 ${row.id === selectedId ? 'bg-muted/60' : ''}`}
                                                onClick={() =>
                                                    setSelectedId(row.id)
                                                }
                                            >
                                                <td className="px-3 py-2 font-medium">
                                                    {row.name}
                                                </td>
                                                <td className="px-3 py-2">
                                                    {row.major}
                                                </td>
                                                <td className="px-3 py-2 text-center">
                                                    {row.students}
                                                </td>
                                                <td className="px-3 py-2 text-center">
                                                    {formatMetric(
                                                        row.attendance_rate,
                                                        'attendance',
                                                    )}
                                                </td>
                                                {!restricted && (
                                                    <>
                                                        <td className="px-3 py-2 text-center">
                                                            {row.alpha}
                                                        </td>
                                                        <td className="px-3 py-2 text-center">
                                                            {row.discipline}
                                                        </td>
                                                    </>
                                                )}
                                                <td className="px-3 py-2 text-center">
                                                    {row.achievements}
                                                </td>
                                                <td className="px-3 py-2 text-center">
                                                    {row.ekskul_rate}%
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </>
    );
}

Campus3dPage.layout = {
    breadcrumbs: [{ title: 'Dashboard 3D', href: '/reports/dashboard-3d' }],
};
