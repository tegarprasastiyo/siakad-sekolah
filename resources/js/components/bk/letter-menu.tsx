import { Link } from '@inertiajs/react';
import { ChevronDown, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const LETTERS = [
    { code: 'bk_panggilan', label: 'Panggilan orang tua' },
    { code: 'bk_perjanjian', label: 'Surat perjanjian' },
    { code: 'bk_pernyataan', label: 'Surat pernyataan' },
    { code: 'bk_izin_keluar', label: 'Izin keluar sekolah' },
] as const;

/** Pintasan surat BK untuk satu siswa; catatan pelanggaran ikut mengisi kolom "pelanggaran". */
export default function BkLetterMenu({
    studentId,
    disciplineId,
}: {
    studentId: number;
    disciplineId?: number;
}) {
    const href = (code: string) => {
        const query = new URLSearchParams({
            kategori: 'bk',
            templat: code,
            siswa: String(studentId),
        });

        if (disciplineId) {
            query.set('pelanggaran', String(disciplineId));
        }

        return `/letters/buat?${query.toString()}`;
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button size="sm" variant="outline">
                    <FileText className="size-4" />
                    Surat
                    <ChevronDown className="size-3.5" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuLabel>Buat surat BK</DropdownMenuLabel>
                {LETTERS.map((letter) => (
                    <DropdownMenuItem key={letter.code} asChild>
                        <Link href={href(letter.code)}>{letter.label}</Link>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
