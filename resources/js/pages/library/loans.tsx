import { router } from '@inertiajs/react';
import { CalendarPlus, Undo2 } from 'lucide-react';
import { formatDate } from '@/components/finance/format';
import FilterSelect from '@/components/master/filter-select';
import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useCan } from '@/hooks/use-can';
import type { Paginated, SelectOption } from '@/types';

type Status = 'dipinjam' | 'terlambat' | 'kembali';

type Loan = {
    id: number;
    book: { code: string; title: string } | null;
    member_type: 'siswa' | 'guru' | 'tendik';
    borrower_name: string;
    borrower_detail: string | null;
    borrowed_on: string;
    due_on: string;
    returned_on: string | null;
    status: Status;
    days_late: number;
    notes: string | null;
};

type Props = {
    loans: Paginated<Loan>;
    filters: { search: string; status: string };
    counts: { dipinjam: number; terlambat: number; kembali_bulan_ini: number };
    statuses: SelectOption[];
    books: SelectOption[];
    today: string;
    default_due: string;
};

const statusVariant: Record<Status, 'default' | 'destructive' | 'secondary'> = {
    dipinjam: 'default',
    terlambat: 'destructive',
    kembali: 'secondary',
};

export default function LibraryLoansPage({
    loans,
    filters,
    counts,
    statuses,
    books,
    today,
    default_due,
}: Props) {
    const can = useCan();
    const manage = can('library.manage');
    const statusLabel = (value: Status) =>
        statuses.find((item) => item.value === value)?.label ?? value;

    const post = (loan: Loan, action: 'kembali' | 'perpanjang') =>
        router.post(
            `/perpustakaan/peminjaman/${loan.id}/${action}`,
            {},
            { preserveScroll: true },
        );

    return (
        <MasterPage<Loan>
            title="Peminjaman Buku"
            description={`${counts.dipinjam} buku sedang dipinjam, ${counts.terlambat} terlambat, ${counts.kembali_bulan_ini} dikembalikan bulan ini.`}
            resource="/perpustakaan/peminjaman"
            rows={loans}
            searchValue={filters.search}
            searchPlaceholder="Cari nama peminjam, judul, atau kode buku…"
            createLabel="Pinjamkan Buku"
            deleteLabel={(row) =>
                `catatan pinjaman ${row.borrower_name} (${row.book?.title ?? ''})`
            }
            emptyText="Belum ada peminjaman."
            can={{ create: manage, update: false, delete: manage }}
            filterBar={
                <FilterSelect
                    value={filters.status}
                    onChange={(value) =>
                        router.get(
                            '/perpustakaan/peminjaman',
                            {
                                search: filters.search || undefined,
                                status: value || undefined,
                            },
                            {
                                preserveState: true,
                                preserveScroll: true,
                                replace: true,
                            },
                        )
                    }
                    options={statuses}
                    placeholder="Semua status"
                />
            }
            extraRowActions={(row) =>
                manage && row.status !== 'kembali' ? (
                    <>
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => post(row, 'perpanjang')}
                        >
                            <CalendarPlus className="size-4" />
                            Perpanjang
                        </Button>
                        <Button size="sm" onClick={() => post(row, 'kembali')}>
                            <Undo2 className="size-4" />
                            Kembalikan
                        </Button>
                    </>
                ) : null
            }
            columns={[
                {
                    header: 'Peminjam',
                    cell: (row) => (
                        <div>
                            <div className="font-medium">
                                {row.borrower_name}
                            </div>
                            <div className="text-xs text-muted-foreground">
                                {row.borrower_detail ?? row.member_type}
                            </div>
                        </div>
                    ),
                },
                {
                    header: 'Buku',
                    cell: (row) => (
                        <div>
                            <div>{row.book?.title ?? '—'}</div>
                            <div className="text-xs text-muted-foreground">
                                {row.book?.code}
                            </div>
                        </div>
                    ),
                },
                {
                    header: 'Tanggal',
                    cell: (row) => (
                        <div className="text-sm whitespace-nowrap">
                            <div>Pinjam {formatDate(row.borrowed_on)}</div>
                            <div className="text-xs text-muted-foreground">
                                {row.returned_on
                                    ? `Kembali ${formatDate(row.returned_on)}`
                                    : `Jatuh tempo ${formatDate(row.due_on)}`}
                            </div>
                        </div>
                    ),
                    className: 'w-44',
                },
                {
                    header: 'Status',
                    cell: (row) => (
                        <div className="flex flex-col items-start gap-1">
                            <Badge variant={statusVariant[row.status]}>
                                {statusLabel(row.status)}
                            </Badge>
                            {row.days_late > 0 && (
                                <span className="text-xs text-muted-foreground">
                                    Terlambat {row.days_late} hari
                                </span>
                            )}
                        </div>
                    ),
                    className: 'w-36',
                },
            ]}
            fields={[
                {
                    name: 'member_code',
                    label: 'NIS / NIP Peminjam',
                    required: true,
                    placeholder: 'Pindai kartu atau ketik nomor',
                    help: 'NIS atau NISN siswa, NIP atau NUPTK guru, NIP tendik.',
                },
                {
                    name: 'library_book_id',
                    label: 'Buku',
                    type: 'select',
                    required: true,
                    options: books,
                    help:
                        books.length === 0
                            ? 'Tidak ada buku yang tersedia. Tambahkan di Katalog Buku.'
                            : 'Hanya buku yang masih punya eksemplar tersedia.',
                },
                {
                    name: 'borrowed_on',
                    label: 'Tanggal Pinjam',
                    type: 'date',
                    required: true,
                    defaultValue: today,
                },
                {
                    name: 'due_on',
                    label: 'Jatuh Tempo',
                    type: 'date',
                    required: true,
                    defaultValue: default_due,
                    help: 'Bawaan 7 hari, paling lama 60 hari.',
                },
                { name: 'notes', label: 'Catatan', type: 'textarea' },
            ]}
        />
    );
}

LibraryLoansPage.layout = {
    breadcrumbs: [
        { title: 'Perpustakaan', href: '/perpustakaan/peminjaman' },
        { title: 'Peminjaman Buku', href: '/perpustakaan/peminjaman' },
    ],
};
