import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { BookOpen, Search, Upload, Users } from 'lucide-react';
import MasterPage from '@/components/master/master-page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useCan } from '@/hooks/use-can';
import type {
    AcademicYear,
    Paginated,
    StudyGroup,
    StudyGroupMemberOption,
    StudyGroupType,
    Subject,
    Teacher,
} from '@/types';

type Props = {
    type: StudyGroupType;
    typeLabel: string;
    typeDescription: string;
    groups: Paginated<StudyGroup>;
    filters: { search: string };
    academicYears: AcademicYear[];
    teachers: Teacher[];
    subjects: Subject[];
    students: StudyGroupMemberOption[];
};

function MembersDialog({
    group,
    students,
    onClose,
}: {
    group: StudyGroup | null;
    students: StudyGroupMemberOption[];
    onClose: () => void;
}) {
    const [search, setSearch] = useState('');

    const form = useForm<{ student_ids: number[] }>({ student_ids: [] });

    useEffect(() => {
        form.setData(
            'student_ids',
            group?.students ? group.students.map((student) => student.id) : [],
        );
        form.clearErrors();
        setSearch('');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [group?.id]);

    const filtered = useMemo(() => {
        const term = search.trim().toLowerCase();

        if (term === '') {
            return students;
        }

        return students.filter(
            (student) =>
                student.name.toLowerCase().includes(term) ||
                student.nis.toLowerCase().includes(term),
        );
    }, [students, search]);

    const selected = new Set(form.data.student_ids);

    const toggle = (id: number, checked: boolean) => {
        const next = new Set(selected);

        if (checked) {
            next.add(id);
        } else {
            next.delete(id);
        }

        form.setData('student_ids', Array.from(next));
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (!group) {
            return;
        }

        form.put(`/study-groups/${group.id}/members`, {
            preserveScroll: true,
            onSuccess: () => onClose(),
        });
    };

    return (
        <Dialog
            open={group !== null}
            onOpenChange={(next) => (!next ? onClose() : null)}
        >
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>Kelola Anggota</DialogTitle>
                    <DialogDescription>
                        {group
                            ? `Pilih siswa yang tergabung dalam ${group.name}.`
                            : ''}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={submit} className="space-y-4">
                    <div className="relative">
                        <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama atau NIS…"
                            className="pl-8"
                        />
                    </div>

                    <div className="max-h-80 divide-y overflow-y-auto rounded-md border">
                        {filtered.length === 0 ? (
                            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                                Tidak ada siswa ditemukan.
                            </p>
                        ) : (
                            filtered.map((student) => (
                                <label
                                    key={student.id}
                                    className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-muted/50"
                                >
                                    <Checkbox
                                        checked={selected.has(student.id)}
                                        onCheckedChange={(value) =>
                                            toggle(student.id, value === true)
                                        }
                                    />
                                    <span className="font-medium">
                                        {student.name}
                                    </span>
                                    <span className="text-muted-foreground">
                                        {student.nis}
                                    </span>
                                    {student.school_class && (
                                        <span className="ml-auto text-xs text-muted-foreground">
                                            {student.school_class.name}
                                        </span>
                                    )}
                                </label>
                            ))
                        )}
                    </div>

                    <p className="text-xs text-muted-foreground">
                        {selected.size} siswa dipilih
                    </p>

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
                            {form.processing ? 'Menyimpan…' : 'Simpan Anggota'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function ImportDapodikDialog({
    open,
    onClose,
}: {
    open: boolean;
    onClose: () => void;
}) {
    const form = useForm<{ file: File | null }>({ file: null });

    useEffect(() => {
        if (!open) {
            form.reset();
            form.clearErrors();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (!form.data.file) {
            return;
        }

        form.post('/study-groups/import', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => onClose(),
        });
    };

    return (
        <Dialog open={open} onOpenChange={(next) => (!next ? onClose() : null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Import Data Dapodik</DialogTitle>
                    <DialogDescription>
                        Unggah berkas &ldquo;Rekap Pembelajaran&rdquo; hasil
                        unduhan Dapodik (format .xlsx) untuk membuat rombel,
                        mata pelajaran, dan Pembelajaran secara otomatis.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={submit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="dapodik-file">Berkas .xlsx</Label>
                        <div className="relative">
                            <Input
                                id="dapodik-file"
                                type="file"
                                accept=".xlsx"
                                onChange={(event) =>
                                    form.setData(
                                        'file',
                                        event.target.files?.[0] ?? null,
                                    )
                                }
                            />
                        </div>
                        {form.errors.file && (
                            <p className="text-sm text-destructive">
                                {form.errors.file}
                            </p>
                        )}
                    </div>

                    <p className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
                        Guru & mata pelajaran baru otomatis dibuat; rombel
                        dengan nama sama akan diperbarui. Pastikan berkas
                        berasal dari menu Unduh di Dapodik &gt; Rekap
                        Pembelajaran.
                    </p>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={form.processing}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            disabled={form.processing || !form.data.file}
                        >
                            {form.processing ? 'Mengimpor…' : 'Import Dapodik'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default function StudyGroupsPage({
    type,
    typeLabel,
    typeDescription,
    groups,
    academicYears,
    teachers,
    subjects,
    students,
}: Props) {
    const can = useCan();
    const [membersFor, setMembersFor] = useState<StudyGroup | null>(null);
    const [importing, setImporting] = useState(false);
    const activeAcademicYearId = academicYears.find(
        (year) => year.is_active,
    )?.id;

    return (
        <>
            <Head
                title={
                    type === 'ekskul'
                        ? 'Ekstrakurikuler'
                        : `Rombongan Pembelajaran — ${typeLabel}`
                }
            />

            <MasterPage<StudyGroup>
                title={
                    type === 'ekskul'
                        ? 'Ekstrakurikuler'
                        : `Rombongan Pembelajaran — ${typeLabel}`
                }
                description={typeDescription}
                resource="/study-groups"
                rows={groups}
                searchPlaceholder={
                    type === 'ekskul'
                        ? 'Cari nama ekskul…'
                        : 'Cari nama rombel…'
                }
                createLabel={
                    type === 'ekskul' ? 'Tambah Ekskul' : 'Tambah Rombel'
                }
                editLabel={type === 'ekskul' ? 'Ubah Ekskul' : 'Ubah Rombel'}
                headerExtra={
                    can('study_groups.create') && type !== 'ekskul' ? (
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setImporting(true)}
                        >
                            <Upload className="size-4" />
                            Import Dapodik
                        </Button>
                    ) : undefined
                }
                deleteLabel={(row) =>
                    `${type === 'ekskul' ? 'Ekskul' : 'Rombel'} ${row.name}`
                }
                can={{
                    create: can('study_groups.create'),
                    update: can('study_groups.update'),
                    delete: can('study_groups.delete'),
                }}
                buildValues={(row) => ({
                    type: row?.type ?? type,
                    name: row?.name ?? '',
                    dapodik_jenis_rombel:
                        row?.dapodik_jenis_rombel ??
                        (type === 'ekskul' ? 'Ekstrakurikuler' : 'Kelas'),
                    tingkat: row?.tingkat ?? '',
                    kurikulum: row?.kurikulum ?? '',
                    program_keahlian: row?.program_keahlian ?? '',
                    jumlah_siswa: row?.jumlah_siswa
                        ? String(row.jumlah_siswa)
                        : '',
                    prasarana: row?.prasarana ?? '',
                    academic_year_id: row?.academic_year_id
                        ? String(row.academic_year_id)
                        : activeAcademicYearId
                          ? String(activeAcademicYearId)
                          : '',
                    teacher_id: row?.teacher_id ? String(row.teacher_id) : '',
                    subject_id: row?.subject_id ? String(row.subject_id) : '',
                    description: row?.description ?? '',
                    is_active: row ? (row.is_active ? '1' : '0') : '1',
                })}
                extraRowActions={
                    type === 'ekskul'
                        ? undefined
                        : (row) => (
                              <>
                                  <Button
                                      variant="ghost"
                                      size="icon"
                                      className="size-8"
                                      title="Pembelajaran"
                                      asChild
                                  >
                                      <Link
                                          href={`/study-groups/${row.id}/pembelajaran`}
                                      >
                                          <BookOpen className="size-4" />
                                      </Link>
                                  </Button>
                                  <Button
                                      variant="ghost"
                                      size="icon"
                                      className="size-8"
                                      title="Kelola Anggota"
                                      onClick={() => setMembersFor(row)}
                                  >
                                      <Users className="size-4" />
                                  </Button>
                              </>
                          )
                }
                columns={[
                    {
                        header:
                            type === 'ekskul' ? 'Nama Ekskul' : 'Nama Rombel',
                        cell: (row) => row.name,
                    },
                    ...(type === 'ekskul'
                        ? [
                              {
                                  header: 'Pembina',
                                  cell: (row: StudyGroup) =>
                                      row.teacher?.name ?? '—',
                              },
                              {
                                  header: 'Prasarana',
                                  cell: (row: StudyGroup) =>
                                      row.prasarana ?? '—',
                              },
                          ]
                        : [
                              {
                                  header: 'Tingkat',
                                  cell: (row: StudyGroup) => row.tingkat ?? '—',
                                  className: 'w-16',
                              },
                              {
                                  header: 'Program Keahlian',
                                  cell: (row: StudyGroup) =>
                                      row.program_keahlian ?? '—',
                              },
                              {
                                  header: 'Tahun Ajaran',
                                  cell: (row: StudyGroup) =>
                                      row.academic_year ? (
                                          <span>
                                              {row.academic_year.name}{' '}
                                              <span className="text-muted-foreground">
                                                  ({row.academic_year.semester})
                                              </span>
                                          </span>
                                      ) : (
                                          '—'
                                      ),
                              },
                              {
                                  header: 'Pembina / Guru',
                                  cell: (row: StudyGroup) =>
                                      row.teacher?.name ?? '—',
                              },
                              {
                                  header: 'Anggota',
                                  cell: (row: StudyGroup) =>
                                      row.students_count ?? 0,
                                  className: 'w-20',
                              },
                              {
                                  header: 'Pembelajaran',
                                  cell: (row: StudyGroup) =>
                                      row.teaching_assignments_count ?? 0,
                                  className: 'w-24',
                              },
                          ]),
                    {
                        header: 'Status',
                        cell: (row) => (
                            <Badge
                                variant={
                                    row.is_active ? 'default' : 'secondary'
                                }
                            >
                                {row.is_active ? 'Aktif' : 'Nonaktif'}
                            </Badge>
                        ),
                        className: 'w-24',
                    },
                ]}
                fields={[
                    {
                        name: 'type',
                        label: 'Jenis',
                        type: 'hidden' as const,
                        defaultValue: type,
                    },
                    {
                        name: 'name',
                        label:
                            type === 'ekskul' ? 'Nama Ekskul' : 'Nama Rombel',
                        required: true,
                        placeholder:
                            type === 'ekskul'
                                ? 'Contoh: Pramuka'
                                : 'Contoh: XI TKJ 1',
                    },
                    ...(type === 'ekskul'
                        ? [
                              {
                                  name: 'dapodik_jenis_rombel',
                                  label: 'Jenis Rombel',
                                  type: 'hidden' as const,
                                  defaultValue: 'Ekstrakurikuler',
                              },
                          ]
                        : [
                              {
                                  name: 'dapodik_jenis_rombel',
                                  label: 'Jenis Rombel (Dapodik)',
                                  type: 'select' as const,
                                  defaultValue: 'Kelas',
                                  help: 'Mengikuti penamaan jenis rombel di Dapodik.',
                                  options: [
                                      { value: 'Kelas', label: 'Kelas' },
                                      {
                                          value: 'Matapelajaran Pilihan',
                                          label: 'Matapelajaran Pilihan',
                                      },
                                      {
                                          value: 'Ekstrakurikuler',
                                          label: 'Ekstrakurikuler',
                                      },
                                      {
                                          value: 'Bimbingan Konseling',
                                          label: 'Bimbingan Konseling',
                                      },
                                  ],
                              },
                              {
                                  name: 'tingkat',
                                  label: 'Tingkat',
                                  type: 'select' as const,
                                  options: [
                                      { value: '10', label: '10' },
                                      { value: '11', label: '11' },
                                      { value: '12', label: '12' },
                                  ],
                              },
                              {
                                  name: 'kurikulum',
                                  label: 'Kurikulum',
                                  placeholder:
                                      'Contoh: SMK Merdeka Teknologi Farmasi',
                              },
                              {
                                  name: 'program_keahlian',
                                  label: 'Program / Kompetensi Keahlian',
                                  placeholder: 'Contoh: Teknologi Farmasi',
                              },
                              {
                                  name: 'jumlah_siswa',
                                  label: 'Jumlah Siswa (Dapodik)',
                                  type: 'number' as const,
                              },
                          ]),
                    {
                        name: 'academic_year_id',
                        label: 'Tahun Ajaran',
                        type: 'select' as const,
                        required: true,
                        options: academicYears.map((year) => ({
                            value: year.id,
                            label: `${year.name} (${year.semester})`,
                        })),
                    },
                    {
                        name: 'teacher_id',
                        label: type === 'ekskul' ? 'Pembina' : 'Pembina / Guru',
                        type: 'select' as const,
                        options: teachers.map((teacher) => ({
                            value: teacher.id,
                            label: teacher.name,
                        })),
                    },
                    ...(type === 'ekskul'
                        ? [
                              {
                                  name: 'prasarana',
                                  label: 'Prasarana',
                                  placeholder: 'Contoh: Ruang OSIS',
                              },
                          ]
                        : [
                              {
                                  name: 'subject_id',
                                  label: 'Mata Pelajaran',
                                  type: 'select' as const,
                                  help: 'Opsional — isi untuk rombel praktik atau mata pilihan.',
                                  options: subjects.map((subject) => ({
                                      value: subject.id,
                                      label: `${subject.code} — ${subject.name}`,
                                  })),
                              },
                          ]),
                    {
                        name: 'is_active',
                        label: 'Status',
                        type: 'select',
                        required: true,
                        defaultValue: '1',
                        options: [
                            { value: '1', label: 'Aktif' },
                            { value: '0', label: 'Nonaktif' },
                        ],
                    },
                    ...(type === 'ekskul'
                        ? []
                        : [
                              {
                                  name: 'description',
                                  label: 'Deskripsi',
                                  type: 'textarea' as const,
                              },
                          ]),
                ]}
            />

            <MembersDialog
                group={membersFor}
                students={students}
                onClose={() => setMembersFor(null)}
            />

            <ImportDapodikDialog
                open={importing}
                onClose={() => setImporting(false)}
            />
        </>
    );
}

StudyGroupsPage.layout = (props: Props) => ({
    breadcrumbs: [
        { title: 'Rombongan Pembelajaran', href: '/study-groups/reguler' },
        { title: props.typeLabel, href: `/study-groups/${props.type}` },
    ],
});
