import { Head, Link, useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { useEffect, useRef } from 'react';
import { BookUser, CheckCircle2, ScanLine } from 'lucide-react';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { SelectOption } from '@/types';

type MemberType = 'siswa' | 'guru' | 'tendik' | 'tamu';

type Props = {
    recent: {
        id: number;
        name: string;
        detail: string | null;
        member_type: MemberType;
        purpose: string;
        time: string;
    }[];
    today: Record<MemberType, number>;
    purposes: SelectOption[];
    member_types: Record<MemberType, string>;
};

const selectClass =
    'flex h-11 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

export default function LibraryCheckIn({
    recent,
    today,
    purposes,
    member_types,
}: Props) {
    const flash = usePage<{ flash?: { success?: string } }>().props.flash;
    const input = useRef<HTMLInputElement>(null);
    const form = useForm({ code: '', purpose: purposes[0]?.value ?? '' });
    const total = Object.values(today).reduce((sum, value) => sum + value, 0);

    useEffect(() => {
        input.current?.focus();
    }, []);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post('/perpustakaan/absen', {
            preserveScroll: true,
            // Siap untuk pindaian berikutnya: kosongkan bila berhasil, blok teks bila gagal
            // agar pindaian berikutnya langsung menimpanya.
            onSuccess: () => form.reset('code'),
            onError: () => setTimeout(() => input.current?.select(), 0),
            onFinish: () => input.current?.focus(),
        });
    };

    return (
        <>
            <Head title="Absen Digital Perpustakaan" />
            <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <ScanLine className="size-5" />
                            Absen Digital
                        </CardTitle>
                        <CardDescription>
                            Pindai kartu atau ketik NIS/NISN siswa, NIP/NUPTK
                            guru dan tendik, lalu tekan Enter.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="member-code">
                                    Nomor kartu anggota
                                </Label>
                                <Input
                                    id="member-code"
                                    ref={input}
                                    value={form.data.code}
                                    onChange={(event) =>
                                        form.setData('code', event.target.value)
                                    }
                                    autoComplete="off"
                                    inputMode="numeric"
                                    placeholder="Contoh: 24.0813"
                                    className="h-14 text-2xl tracking-wide"
                                    aria-invalid={Boolean(form.errors.code)}
                                />
                                <InputError message={form.errors.code} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="visit-purpose">Keperluan</Label>
                                <select
                                    id="visit-purpose"
                                    value={form.data.purpose}
                                    onChange={(event) =>
                                        form.setData(
                                            'purpose',
                                            event.target.value,
                                        )
                                    }
                                    className={selectClass}
                                >
                                    {purposes.map((purpose) => (
                                        <option
                                            key={purpose.value}
                                            value={purpose.value}
                                        >
                                            {purpose.label}
                                        </option>
                                    ))}
                                </select>
                                <InputError message={form.errors.purpose} />
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                                <Button
                                    type="submit"
                                    size="lg"
                                    disabled={form.processing}
                                >
                                    Catat Kehadiran
                                </Button>
                                <Button asChild variant="outline" size="lg">
                                    <Link href="/perpustakaan/pengunjung">
                                        <BookUser className="size-4" />
                                        Buku tamu & rekap
                                    </Link>
                                </Button>
                            </div>
                            {flash?.success && !form.hasErrors && (
                                <div
                                    role="status"
                                    className="flex items-center gap-3 rounded-md border border-emerald-300 bg-emerald-50 p-4 text-emerald-900 dark:border-emerald-700/60 dark:bg-emerald-900/40 dark:text-emerald-200"
                                >
                                    <CheckCircle2 className="size-6 shrink-0" />
                                    <span className="text-lg font-medium">
                                        {flash.success}
                                    </span>
                                </div>
                            )}
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Pengunjung hari ini: {total}</CardTitle>
                        <CardDescription>
                            {(Object.keys(member_types) as MemberType[])
                                .map(
                                    (type) =>
                                        `${today[type]} ${member_types[type].toLowerCase()}`,
                                )
                                .join(', ')}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {recent.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Belum ada pengunjung hari ini.
                            </p>
                        ) : (
                            <ul className="divide-y">
                                {recent.map((visit) => (
                                    <li
                                        key={visit.id}
                                        className="flex items-center justify-between gap-3 py-2"
                                    >
                                        <div className="min-w-0">
                                            <div className="truncate font-medium">
                                                {visit.name}
                                            </div>
                                            <div className="truncate text-xs text-muted-foreground">
                                                {[visit.detail, visit.purpose]
                                                    .filter(Boolean)
                                                    .join(' · ')}
                                            </div>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-2">
                                            <Badge variant="secondary">
                                                {
                                                    member_types[
                                                        visit.member_type
                                                    ]
                                                }
                                            </Badge>
                                            <span className="text-sm tabular-nums">
                                                {visit.time}
                                            </span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

LibraryCheckIn.layout = {
    breadcrumbs: [
        { title: 'Perpustakaan', href: '/perpustakaan/peminjaman' },
        { title: 'Absen Digital', href: '/perpustakaan/absen' },
    ],
};
