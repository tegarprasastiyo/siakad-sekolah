import { useForm } from '@inertiajs/react';
import { GraduationCap } from 'lucide-react';
import { FormEvent, useState } from 'react';
import InputError from '@/components/input-error';
import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCan } from '@/hooks/use-can';
import type { Paginated, SelectOption, Staff } from '@/types';

type Props = {
    staff: Paginated<Staff>;
    filters: { search: string; status: string };
};

const genderOptions: SelectOption[] = [
    { value: 'L', label: 'Laki-laki' },
    { value: 'P', label: 'Perempuan' },
];

const employmentOptions: SelectOption[] = [
    { value: 'pns', label: 'PNS' },
    { value: 'pppk', label: 'PPPK' },
    { value: 'honorer', label: 'Honorer' },
];

const statusOptions: SelectOption[] = [
    { value: 'aktif', label: 'Aktif' },
    { value: 'nonaktif', label: 'Nonaktif' },
];

function MoveToTeacherDialog({
    row,
    onClose,
}: {
    row: Staff | null;
    onClose: () => void;
}) {
    const form = useForm({ position: 'Guru' });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (!row) {
            return;
        }

        form.post(`/staff/${row.id}/jadikan-guru`, {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onClose();
            },
        });
    };

    return (
        <Dialog
            open={row !== null}
            onOpenChange={(next) => (!next ? onClose() : null)}
        >
            <DialogContent className="sm:max-w-md">
                <form onSubmit={submit} className="space-y-4">
                    <DialogHeader>
                        <DialogTitle>Jadikan {row?.name} guru?</DialogTitle>
                        <DialogDescription>
                            Datanya pindah dari Tendik ke Guru dengan akun login
                            yang sama. Akses Tata Usaha dilepas dan diganti
                            akses Guru; peran lain tetap. Riwayat
                            perpustakaannya ikut pindah.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-2">
                        <Label htmlFor="move-position">
                            Jabatan sebagai guru
                        </Label>
                        <Input
                            id="move-position"
                            value={form.data.position}
                            onChange={(event) =>
                                form.setData('position', event.target.value)
                            }
                            placeholder="Contoh: Guru Mapel Kimia"
                            maxLength={100}
                        />
                        <InputError message={form.errors.position} />
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={form.processing}
                        >
                            Batal
                        </Button>
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'Memindahkan…' : 'Jadikan guru'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function StaffPage({ staff }: Props) {
    const can = useCan();
    const canMove = can('staff.delete') && can('teachers.create');
    const [moving, setMoving] = useState<Staff | null>(null);

    return (
        <>
            <MasterPage<Staff>
                title="Tendik"
                description="Data tenaga kependidikan"
                resource="/staff"
                rows={staff}
                searchPlaceholder="Cari nama, NIP, atau jabatan…"
                createLabel="Tambah Tendik"
                editLabel="Ubah Tendik"
                deleteLabel={(row) => `Tendik ${row.name}`}
                extraRowActions={
                    canMove
                        ? (row) => (
                              <Button
                                  variant="ghost"
                                  size="icon"
                                  className="size-8"
                                  onClick={() => setMoving(row)}
                                  title="Jadikan guru"
                                  aria-label={'Jadikan ' + row.name + ' guru'}
                              >
                                  <GraduationCap className="size-4" />
                              </Button>
                          )
                        : undefined
                }
                can={{
                    create: can('staff.create'),
                    update: can('staff.update'),
                    delete: can('staff.delete'),
                }}
                columns={[
                    {
                        header: 'NIP',
                        cell: (row) => row.nip ?? '—',
                        className: 'w-44',
                    },
                    { header: 'Nama', cell: (row) => row.name },
                    { header: 'Jabatan', cell: (row) => row.position ?? '—' },
                    {
                        header: 'Kepegawaian',
                        cell: (row) => (
                            <Badge variant="secondary">
                                {row.employment_status.toUpperCase()}
                            </Badge>
                        ),
                    },
                    {
                        header: 'Status',
                        cell: (row) => (
                            <Badge
                                variant={
                                    row.status === 'aktif'
                                        ? 'default'
                                        : 'secondary'
                                }
                            >
                                {row.status}
                            </Badge>
                        ),
                    },
                ]}
                fields={[
                    {
                        name: 'name',
                        label: 'Nama Lengkap',
                        required: true,
                        placeholder: 'Nama tendik',
                    },
                    { name: 'nip', label: 'NIP' },
                    {
                        name: 'gender',
                        label: 'Jenis Kelamin',
                        type: 'select',
                        options: genderOptions,
                        required: true,
                        defaultValue: 'L',
                    },
                    {
                        name: 'position',
                        label: 'Jabatan',
                        placeholder: 'Contoh: Operator Sekolah',
                    },
                    {
                        name: 'employment_status',
                        label: 'Kepegawaian',
                        type: 'select',
                        options: employmentOptions,
                        required: true,
                        defaultValue: 'honorer',
                    },
                    {
                        name: 'status',
                        label: 'Status',
                        type: 'select',
                        options: statusOptions,
                        required: true,
                        defaultValue: 'aktif',
                    },
                    { name: 'phone', label: 'No. HP', placeholder: '08xx' },
                    { name: 'address', label: 'Alamat', type: 'textarea' },
                ]}
            />
            <MoveToTeacherDialog row={moving} onClose={() => setMoving(null)} />
        </>
    );
}

StaffPage.layout = {
    breadcrumbs: [{ title: 'Tendik', href: '/staff' }],
};
