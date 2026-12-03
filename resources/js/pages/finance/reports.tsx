import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import { Banknote, Download, Landmark, Receipt, Wallet } from 'lucide-react';
import { formatDate, rupiah } from '@/components/finance/format';
import StatCard from '@/components/stat-card';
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

type Props = {
    range: { dari: string; sampai: string };
    received: {
        total: number;
        count: number;
        tunai: number;
        transfer: number;
        online: number;
        by_fee: { name: string; total: number; count: number }[];
    };
    arrears: {
        total: number;
        by_class: {
            class_name: string;
            outstanding: number;
            students: number;
            overdue: number;
        }[];
        top: {
            name: string;
            nis: string;
            class_name: string | null;
            outstanding: number;
            oldest_due: string | null;
        }[];
    };
};

const th = 'px-3 py-2 font-medium';
const td = 'px-3 py-2';

export default function FinanceReports({ range, received, arrears }: Props) {
    const [dari, setDari] = useState(range.dari);
    const [sampai, setSampai] = useState(range.sampai);
    const query = new URLSearchParams({ dari, sampai }).toString();

    return (
        <>
            <Head title="Laporan Keuangan" />

            <div className="flex flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="flex flex-col gap-4 space-y-0 md:flex-row md:items-end md:justify-between">
                        <div>
                            <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                                Keuangan
                            </div>
                            <CardTitle className="mt-1 text-xl">
                                Laporan Keuangan
                            </CardTitle>
                            <CardDescription>
                                Penerimaan dihitung dari pembayaran yang sudah
                                diterima pada rentang tanggal. Tunggakan
                                dihitung per hari ini.
                            </CardDescription>
                        </div>
                        <form
                            className="flex flex-wrap items-end gap-2"
                            onSubmit={(event) => {
                                event.preventDefault();
                                router.get(
                                    '/keuangan/laporan',
                                    { dari, sampai },
                                    { preserveScroll: true, replace: true },
                                );
                            }}
                        >
                            <div className="grid gap-1">
                                <Label htmlFor="dari" className="text-xs">
                                    Dari
                                </Label>
                                <Input
                                    id="dari"
                                    type="date"
                                    value={dari}
                                    onChange={(event) =>
                                        setDari(event.target.value)
                                    }
                                />
                            </div>
                            <div className="grid gap-1">
                                <Label htmlFor="sampai" className="text-xs">
                                    Sampai
                                </Label>
                                <Input
                                    id="sampai"
                                    type="date"
                                    value={sampai}
                                    onChange={(event) =>
                                        setSampai(event.target.value)
                                    }
                                />
                            </div>
                            <Button type="submit" variant="outline">
                                Terapkan
                            </Button>
                            <Button asChild>
                                <a href={`/keuangan/laporan/ekspor?${query}`}>
                                    <Download className="size-4" />
                                    Ekspor CSV
                                </a>
                            </Button>
                        </form>
                    </CardHeader>
                </Card>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        icon={Wallet}
                        label="Penerimaan"
                        value={rupiah(received.total)}
                        hint={`${received.count} pembayaran`}
                    />
                    <StatCard
                        icon={Banknote}
                        label="Tunai"
                        value={rupiah(received.tunai)}
                    />
                    <StatCard
                        icon={Landmark}
                        label="Non-tunai"
                        value={rupiah(received.transfer + received.online)}
                        hint={`Transfer ${rupiah(received.transfer)} · Online ${rupiah(received.online)}`}
                    />
                    <StatCard
                        icon={Receipt}
                        label="Total tunggakan"
                        value={rupiah(arrears.total)}
                        hint="Tagihan belum lunas"
                    />
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle>Penerimaan per jenis biaya</CardTitle>
                            <CardDescription>
                                {formatDate(range.dari)} –{' '}
                                {formatDate(range.sampai)}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                            {received.by_fee.length === 0 ? (
                                <p className="px-6 pb-6 text-sm text-muted-foreground">
                                    Belum ada penerimaan pada rentang ini.
                                </p>
                            ) : (
                                <table className="w-full text-sm">
                                    <thead className="border-y bg-muted/40 text-left">
                                        <tr>
                                            <th className={th}>Jenis biaya</th>
                                            <th className={`${th} text-right`}>
                                                Transaksi
                                            </th>
                                            <th className={`${th} text-right`}>
                                                Jumlah
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {received.by_fee.map((row) => (
                                            <tr key={row.name}>
                                                <td className={td}>
                                                    {row.name}
                                                </td>
                                                <td
                                                    className={`${td} text-right tabular-nums`}
                                                >
                                                    {row.count}
                                                </td>
                                                <td
                                                    className={`${td} text-right tabular-nums`}
                                                >
                                                    {rupiah(row.total)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Tunggakan per kelas</CardTitle>
                            <CardDescription>
                                Sisa tagihan yang belum lunas.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                            {arrears.by_class.length === 0 ? (
                                <p className="px-6 pb-6 text-sm text-muted-foreground">
                                    Tidak ada tunggakan.
                                </p>
                            ) : (
                                <table className="w-full text-sm">
                                    <thead className="border-y bg-muted/40 text-left">
                                        <tr>
                                            <th className={th}>Kelas</th>
                                            <th className={`${th} text-right`}>
                                                Siswa
                                            </th>
                                            <th className={`${th} text-right`}>
                                                Terlambat
                                            </th>
                                            <th className={`${th} text-right`}>
                                                Sisa
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {arrears.by_class.map((row) => (
                                            <tr key={row.class_name}>
                                                <td className={td}>
                                                    {row.class_name}
                                                </td>
                                                <td
                                                    className={`${td} text-right tabular-nums`}
                                                >
                                                    {row.students}
                                                </td>
                                                <td
                                                    className={`${td} text-right tabular-nums`}
                                                >
                                                    {row.overdue}
                                                </td>
                                                <td
                                                    className={`${td} text-right tabular-nums`}
                                                >
                                                    {rupiah(row.outstanding)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Tunggakan terbesar</CardTitle>
                        <CardDescription>
                            20 siswa dengan sisa tagihan terbesar.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                        {arrears.top.length === 0 ? (
                            <p className="px-6 pb-6 text-sm text-muted-foreground">
                                Tidak ada tunggakan.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead className="border-y bg-muted/40 text-left">
                                        <tr>
                                            <th className={th}>Siswa</th>
                                            <th className={th}>Kelas</th>
                                            <th className={th}>
                                                Jatuh tempo tertua
                                            </th>
                                            <th className={`${th} text-right`}>
                                                Sisa
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {arrears.top.map((row) => (
                                            <tr key={row.nis}>
                                                <td className={td}>
                                                    <div className="font-medium">
                                                        {row.name}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {row.nis}
                                                    </div>
                                                </td>
                                                <td className={td}>
                                                    {row.class_name ?? '—'}
                                                </td>
                                                <td className={td}>
                                                    {formatDate(row.oldest_due)}
                                                </td>
                                                <td
                                                    className={`${td} text-right tabular-nums`}
                                                >
                                                    {rupiah(row.outstanding)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

FinanceReports.layout = {
    breadcrumbs: [
        { title: 'Keuangan', href: '/keuangan/tagihan' },
        { title: 'Laporan Keuangan', href: '/keuangan/laporan' },
    ],
};
