import { Link, router } from '@inertiajs/react';
import { Download, ScanLine } from 'lucide-react';
import FilterSelect from '@/components/master/filter-select';
import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCan } from '@/hooks/use-can';
import type { Paginated, SelectOption } from '@/types';

type MemberType = 'siswa' | 'guru' | 'tendik' | 'tamu';

type Visit = {
    id: number;
    name: string;
    detail: string | null;
    member_type: MemberType;
    purpose: string;
    method: 'digital' | 'manual';
    visited_at: string;
};

type Filters = { bulan: string; jenis: string; search: string };

type Props = {
    visits: Paginated<Visit>;
    filters: Filters;
    month_counts: Record<MemberType, number>;
    today_total: number;
    member_types: SelectOption[];
    purposes: SelectOption[];
};

const formatDateTime = (value: string) =>
    new Date(value.replace(' ', 'T')).toLocaleString('id-ID', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
    });

export default function LibraryVisitsPage({
    visits,
    filters,
    month_counts,
    today_total,
    member_types,
    purposes,
}: Props) {
    const can = useCan();
    const manage = can('library.manage');
    const typeLabel = (value: MemberType) =>
        member_types.find((item) => item.value === value)?.label ?? value;
    const monthTotal = Object.values(month_counts).reduce(
        (sum, value) => sum + value,
        0,
    );

    const query = (params: Partial<Filters> = {}) => {
        const next = { ...filters, ...params };

        return Object.fromEntries(
            Object.entries(next).filter(([, value]) => value !== ''),
        );
    };
    const apply = (params: Partial<Filters>) =>
        router.get('/perpustakaan/pengunjung', query(params), {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });

    return (
        <MasterPage<Visit>
            title="Absen Pengunjung"
            description={`Hari ini ${today_total} pengunjung. Bulan ini ${monthTotal}: ${month_counts.siswa} siswa, ${month_counts.guru} guru, ${month_counts.tendik} tendik, ${month_counts.tamu} tamu.`}
            resource="/perpustakaan/pengunjung"
            rows={visits}
            searchValue={filters.search}
            searchPlaceholder="Cari nama, kelas, atau instansi…"
            createLabel="Catat Tamu"
            deleteLabel={(row) => `catatan kunjungan ${row.name}`}
            emptyText="Belum ada kunjungan pada bulan ini."
            can={{ create: manage, update: false, delete: manage }}
            headerExtra={
                <>
                    {manage && (
                        <Button asChild size="sm" variant="outline">
                            <Link href="/perpustakaan/absen">
                                <ScanLine className="size-4" />
                                Absen Digital
                            </Link>
                        </Button>
                    )}
                    <Button asChild size="sm" variant="outline">
                        <a
                            href={`/perpustakaan/pengunjung/ekspor?${new URLSearchParams(query()).toString()}`}
                        >
                            <Download className="size-4" />
                            Unduh CSV
                        </a>
                    </Button>
                </>
            }
            filterBar={
                <>
                    <Input
                        type="month"
                        aria-label="Bulan"
                        value={filters.bulan}
                        onChange={(event) =>
                            event.target.value &&
                            apply({ bulan: event.target.value })
                        }
                        className="h-9 w-44"
                    />
                    <FilterSelect
                        value={filters.jenis}
                        onChange={(value) => apply({ jenis: value })}
                        options={member_types}
                        placeholder="Semua pengunjung"
                    />
                </>
            }
            columns={[
                {
                    header: 'Pengunjung',
                    cell: (row) => (
                        <div>
                            <div className="font-medium">{row.name}</div>
                            <div className="text-xs text-muted-foreground">
                                {row.detail ?? '—'}
                            </div>
                        </div>
                    ),
                },
                {
                    header: 'Jenis',
                    cell: (row) => (
                        <Badge
                            variant={
                                row.member_type === 'tamu'
                                    ? 'outline'
                                    : 'secondary'
                            }
                        >
                            {typeLabel(row.member_type)}
                        </Badge>
                    ),
                    className: 'w-28',
                },
                { header: 'Keperluan', cell: (row) => row.purpose },
                {
                    header: 'Waktu',
                    cell: (row) => (
                        <div className="whitespace-nowrap">
                            <div>{formatDateTime(row.visited_at)}</div>
                            <div className="text-xs text-muted-foreground">
                                {row.method === 'digital'
                                    ? 'Absen digital'
                                    : 'Buku tamu'}
                            </div>
                        </div>
                    ),
                    className: 'w-40',
                },
            ]}
            fields={[
                { name: 'name', label: 'Nama Tamu', required: true },
                {
                    name: 'detail',
                    label: 'Asal Instansi / Keterangan',
                    placeholder: 'Misalnya SMP Negeri 1 Kisaran',
                },
                {
                    name: 'purpose',
                    label: 'Keperluan',
                    type: 'select',
                    required: true,
                    options: purposes,
                    defaultValue: purposes[0]?.value,
                },
            ]}
        />
    );
}

LibraryVisitsPage.layout = {
    breadcrumbs: [
        { title: 'Perpustakaan', href: '/perpustakaan/peminjaman' },
        { title: 'Absen Pengunjung', href: '/perpustakaan/pengunjung' },
    ],
};
