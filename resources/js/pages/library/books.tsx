import { router } from '@inertiajs/react';
import FilterSelect from '@/components/master/filter-select';
import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { useCan } from '@/hooks/use-can';
import type { Paginated, SelectOption } from '@/types';

type Book = {
    id: number;
    code: string;
    title: string;
    author: string | null;
    publisher: string | null;
    published_year: number | null;
    isbn: string | null;
    category: string | null;
    shelf: string | null;
    copies: number;
    notes: string | null;
    on_loan: number;
    available: number;
};

type Props = {
    books: Paginated<Book>;
    filters: { search: string; kategori: string };
    categories: SelectOption[];
    totals: { titles: number; copies: number };
};

export default function LibraryBooksPage({
    books,
    filters,
    categories,
    totals,
}: Props) {
    const can = useCan();
    const manage = can('library.manage');

    return (
        <MasterPage<Book>
            title="Katalog Buku"
            description={`${totals.titles} judul, ${totals.copies} eksemplar.`}
            resource="/perpustakaan/buku"
            rows={books}
            searchValue={filters.search}
            searchPlaceholder="Cari judul, kode, pengarang, atau ISBN…"
            createLabel="Tambah Buku"
            editLabel="Ubah Data Buku"
            deleteLabel={(row) => `buku ${row.title}`}
            emptyText="Belum ada buku di katalog."
            can={{ create: manage, update: manage, delete: manage }}
            filterBar={
                <FilterSelect
                    value={filters.kategori}
                    onChange={(value) =>
                        router.get(
                            '/perpustakaan/buku',
                            {
                                search: filters.search || undefined,
                                kategori: value || undefined,
                            },
                            {
                                preserveState: true,
                                preserveScroll: true,
                                replace: true,
                            },
                        )
                    }
                    options={categories}
                    placeholder="Semua kategori"
                />
            }
            columns={[
                {
                    header: 'Buku',
                    cell: (row) => (
                        <div>
                            <div className="font-medium">{row.title}</div>
                            <div className="text-xs text-muted-foreground">
                                {[
                                    row.code,
                                    row.author,
                                    row.publisher,
                                    row.published_year,
                                ]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </div>
                        </div>
                    ),
                },
                {
                    header: 'Kategori / Rak',
                    cell: (row) =>
                        [row.category, row.shelf && `Rak ${row.shelf}`]
                            .filter(Boolean)
                            .join(' · ') || '—',
                    className: 'w-48',
                },
                {
                    header: 'Tersedia',
                    cell: (row) => (
                        <div className="flex items-center gap-2">
                            <Badge
                                variant={
                                    row.available > 0 ? 'secondary' : 'outline'
                                }
                            >
                                {row.available} dari {row.copies}
                            </Badge>
                            {row.on_loan > 0 && (
                                <span className="text-xs text-muted-foreground">
                                    {row.on_loan} dipinjam
                                </span>
                            )}
                        </div>
                    ),
                    className: 'w-44',
                },
            ]}
            buildValues={(row) => ({
                code: row?.code ?? '',
                title: row?.title ?? '',
                author: row?.author ?? '',
                publisher: row?.publisher ?? '',
                published_year: row?.published_year ?? '',
                isbn: row?.isbn ?? '',
                category: row?.category ?? '',
                shelf: row?.shelf ?? '',
                copies: row?.copies ?? 1,
                notes: row?.notes ?? '',
            })}
            fields={[
                {
                    name: 'code',
                    label: 'Kode Buku',
                    required: true,
                    help: 'Nomor induk/barcode buku, misalnya BK-0001.',
                },
                { name: 'title', label: 'Judul', required: true },
                { name: 'author', label: 'Pengarang' },
                { name: 'publisher', label: 'Penerbit' },
                {
                    name: 'published_year',
                    label: 'Tahun Terbit',
                    type: 'number',
                },
                { name: 'isbn', label: 'ISBN' },
                {
                    name: 'category',
                    label: 'Kategori',
                    placeholder: 'Misalnya Fiksi, Referensi, Buku Paket',
                },
                { name: 'shelf', label: 'Rak' },
                {
                    name: 'copies',
                    label: 'Jumlah Eksemplar',
                    type: 'number',
                    required: true,
                    defaultValue: 1,
                },
                { name: 'notes', label: 'Catatan', type: 'textarea' },
            ]}
        />
    );
}

LibraryBooksPage.layout = {
    breadcrumbs: [
        { title: 'Perpustakaan', href: '/perpustakaan/peminjaman' },
        { title: 'Katalog Buku', href: '/perpustakaan/buku' },
    ],
};
