import { Badge } from '@/components/ui/badge';
import MasterPage from '@/components/master/master-page';
import { useCan } from '@/hooks/use-can';
import type { Paginated } from '@/types';

type CodeRow = {
    id: number;
    code: string;
    name: string;
    is_active: boolean;
    letters_count: number;
    templates: string[];
};

type Props = {
    codes: Paginated<CodeRow>;
    filters: { search: string };
};

export default function LetterCodesPage({ codes, filters }: Props) {
    const can = useCan();

    return (
        <MasterPage<CodeRow>
            title="Kode Surat"
            description="Kode dan nama surat yang dipakai dalam nomor surat keluar, misalnya 007 / 400.3.5.02 / SMK AS SYIFA / XII / 2026."
            resource="/letters/kode"
            rows={codes}
            searchValue={filters.search}
            searchPlaceholder="Cari kode atau nama surat…"
            createLabel="Tambah Kode"
            editLabel="Ubah Kode Surat"
            deleteLabel={(row) => `kode ${row.code}`}
            emptyText="Belum ada kode surat."
            can={{
                create: can('letter_templates.create'),
                update: can('letter_templates.update'),
                delete: can('letter_templates.delete'),
            }}
            columns={[
                {
                    header: 'Kode',
                    cell: (row) => (
                        <span className="font-mono font-medium">
                            {row.code}
                        </span>
                    ),
                    className: 'w-36',
                },
                {
                    header: 'Nama Surat',
                    cell: (row) => (
                        <div>
                            <div className="font-medium">{row.name}</div>
                            {row.templates.length > 0 && (
                                <div className="text-xs text-muted-foreground">
                                    Format: {row.templates.join(', ')}
                                </div>
                            )}
                        </div>
                    ),
                },
                {
                    header: 'Dipakai',
                    cell: (row) => (
                        <span className="tabular-nums">
                            {row.letters_count} surat
                        </span>
                    ),
                    className: 'w-28',
                },
                {
                    header: 'Status',
                    cell: (row) =>
                        row.is_active ? (
                            <Badge variant="secondary">Aktif</Badge>
                        ) : (
                            <Badge variant="outline">Nonaktif</Badge>
                        ),
                    className: 'w-28',
                },
            ]}
            buildValues={(row) => ({
                code: row?.code ?? '',
                name: row?.name ?? '',
                is_active: row ? (row.is_active ? '1' : '0') : '1',
            })}
            fields={[
                {
                    name: 'code',
                    label: 'Kode',
                    required: true,
                    placeholder: 'Contoh: 400.3.5.02',
                    help: 'Kode klasifikasi arsip sesuai pedoman tata naskah dinas.',
                },
                {
                    name: 'name',
                    label: 'Nama Surat',
                    required: true,
                    placeholder: 'Contoh: Surat Undangan',
                },
                {
                    name: 'is_active',
                    label: 'Status',
                    type: 'select',
                    required: true,
                    defaultValue: '1',
                    options: [
                        {
                            value: '1',
                            label: 'Aktif — muncul saat membuat surat',
                        },
                        { value: '0', label: 'Nonaktif' },
                    ],
                },
            ]}
        />
    );
}

LetterCodesPage.layout = {
    breadcrumbs: [
        { title: 'Surat Masuk & Keluar', href: '/letters' },
        { title: 'Kode Surat', href: '/letters/kode' },
    ],
};
