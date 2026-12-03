import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Download } from 'lucide-react';
import { formatDate } from '@/components/finance/format';
import FilterSelect from '@/components/master/filter-select';
import { serviceStatusVariant } from '@/components/services/types';
import type { ServiceRow } from '@/components/services/types';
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
import { Textarea } from '@/components/ui/textarea';
import type { SelectOption } from '@/types';

type Props = {
    students: SelectOption[];
    types: SelectOption[];
    requests: ServiceRow[];
};

const fieldError = (message: string | undefined) =>
    message ? (
        <p className="text-sm text-red-600 dark:text-red-400">{message}</p>
    ) : null;

const selectClass =
    'h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

export default function ServicesIndex({ students, types, requests }: Props) {
    const form = useForm({
        student_id: students.length === 1 ? String(students[0].value) : '',
        type: '',
        purpose: '',
        details: '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        form.post('/layanan', {
            preserveScroll: true,
            onSuccess: () => form.reset('type', 'purpose', 'details'),
        });
    };

    return (
        <>
            <Head title="Layanan Siswa" />

            <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,22rem)_1fr]">
                <Card className="self-start">
                    <CardHeader>
                        <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                            Layanan Siswa
                        </div>
                        <CardTitle className="mt-1 text-xl">
                            Ajukan layanan
                        </CardTitle>
                        <CardDescription>
                            Tata usaha memproses pengajuan pada hari kerja. Anda
                            dikabari setiap kali statusnya berubah.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {students.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                                Akun ini belum tertaut ke data siswa. Hubungi
                                operator sekolah.
                            </p>
                        ) : (
                            <form onSubmit={submit} className="space-y-4">
                                {students.length > 1 && (
                                    <div className="grid gap-2">
                                        <Label htmlFor="student_id">
                                            Siswa
                                        </Label>
                                        <FilterSelect
                                            value={form.data.student_id}
                                            onChange={(value) =>
                                                form.setData(
                                                    'student_id',
                                                    value,
                                                )
                                            }
                                            options={students}
                                            placeholder="Pilih siswa"
                                            className={selectClass}
                                        />
                                        {fieldError(form.errors.student_id)}
                                    </div>
                                )}
                                <div className="grid gap-2">
                                    <Label htmlFor="type">Jenis layanan</Label>
                                    <FilterSelect
                                        value={form.data.type}
                                        onChange={(value) =>
                                            form.setData('type', value)
                                        }
                                        options={types}
                                        placeholder="Pilih jenis"
                                        className={selectClass}
                                    />
                                    {fieldError(form.errors.type)}
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="purpose">Keperluan</Label>
                                    <Input
                                        id="purpose"
                                        maxLength={500}
                                        value={form.data.purpose}
                                        onChange={(event) =>
                                            form.setData(
                                                'purpose',
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Contoh: persyaratan beasiswa"
                                        required
                                    />
                                    {fieldError(form.errors.purpose)}
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="details">
                                        Keterangan tambahan
                                    </Label>
                                    <Textarea
                                        id="details"
                                        rows={3}
                                        maxLength={2000}
                                        value={form.data.details}
                                        onChange={(event) =>
                                            form.setData(
                                                'details',
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Misalnya dokumen yang perlu dilegalisir dan jumlahnya"
                                    />
                                    {fieldError(form.errors.details)}
                                </div>
                                <div className="flex justify-end">
                                    <Button
                                        type="submit"
                                        disabled={form.processing}
                                    >
                                        {form.processing
                                            ? 'Mengirim…'
                                            : 'Kirim pengajuan'}
                                    </Button>
                                </div>
                            </form>
                        )}
                    </CardContent>
                </Card>

                <Card className="self-start">
                    <CardHeader>
                        <div className="text-[10px] font-extrabold tracking-[0.15em] text-muted-foreground uppercase">
                            Riwayat
                        </div>
                        <CardTitle className="mt-1 text-xl">
                            Pengajuan saya
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        {requests.length === 0 ? (
                            <p className="px-6 pb-6 text-sm text-muted-foreground">
                                Belum ada pengajuan.
                            </p>
                        ) : (
                            <ul className="divide-y border-t">
                                {requests.map((item) => (
                                    <li
                                        key={item.id}
                                        className="flex flex-wrap items-start justify-between gap-3 px-6 py-3 text-sm"
                                    >
                                        <div className="min-w-0">
                                            <div className="font-medium">
                                                {item.type_label}
                                            </div>
                                            <div className="text-muted-foreground">
                                                {item.student?.name} ·{' '}
                                                {item.purpose}
                                            </div>
                                            {item.created_at && (
                                                <div className="text-xs text-muted-foreground">
                                                    Diajukan{' '}
                                                    {formatDate(
                                                        item.created_at,
                                                    )}
                                                </div>
                                            )}
                                            {item.response_note && (
                                                <div
                                                    className={
                                                        item.status ===
                                                        'ditolak'
                                                            ? 'mt-1 text-xs text-red-600 dark:text-red-400'
                                                            : 'mt-1 text-xs text-muted-foreground'
                                                    }
                                                >
                                                    {item.response_note}
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Badge
                                                variant={
                                                    serviceStatusVariant[
                                                        item.status
                                                    ]
                                                }
                                            >
                                                {item.status_label}
                                            </Badge>
                                            {item.download_url && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    asChild
                                                >
                                                    <Link
                                                        href={item.download_url}
                                                    >
                                                        <Download className="size-4" />
                                                        Surat
                                                    </Link>
                                                </Button>
                                            )}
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

ServicesIndex.layout = {
    breadcrumbs: [{ title: 'Layanan Siswa', href: '/layanan' }],
};
