import { Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { ClipboardCheck, ClipboardList } from 'lucide-react';
import MasterPage from '@/components/master/master-page';
import FilterSelect from '@/components/master/filter-select';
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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useCan } from '@/hooks/use-can';
import type { Assignment, Paginated, SubjectOption } from '@/types';

type Props = {
    assignments: Paginated<Assignment>;
    filters: { search: string; subject_id: string };
    subjects: SubjectOption[];
    classes: { id: number; label: string }[];
    teachers: { id: number; label: string }[];
    isStudent: boolean;
};

function SubmitDialog({
    assignment,
    onClose,
}: {
    assignment: Assignment;
    onClose: () => void;
}) {
    const existing = assignment.my_submission;
    const graded =
        existing?.score !== null &&
        existing?.score !== undefined &&
        existing !== null;

    const form = useForm({
        assignment_id: assignment.id,
        content: existing?.content ?? '',
        file_path: '',
    });

    const submit = () => {
        const options = {
            preserveScroll: true,
            onSuccess: () => onClose(),
        };

        if (existing && !graded) {
            form.put(`/submissions/${existing.id}`, options);
        } else {
            form.post('/submissions', options);
        }
    };

    return (
        <Dialog open onOpenChange={(next) => (!next ? onClose() : null)}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Kumpulkan Tugas</DialogTitle>
                    <DialogDescription>{assignment.title}</DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="submission-content">
                            Jawaban / Tautan
                        </Label>
                        <Textarea
                            id="submission-content"
                            value={form.data.content}
                            onChange={(event) =>
                                form.setData('content', event.target.value)
                            }
                            rows={6}
                            placeholder="Tulis jawaban atau tempel tautan dokumen Anda…"
                        />
                        {form.errors.content && (
                            <p className="text-sm text-red-600">
                                {form.errors.content}
                            </p>
                        )}
                    </div>
                </div>

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={onClose}
                        disabled={form.processing}
                    >
                        Batal
                    </Button>
                    <Button onClick={submit} disabled={form.processing}>
                        {form.processing ? 'Mengirim…' : 'Kumpulkan'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default function AssignmentsPage({
    assignments,
    filters,
    subjects,
    classes,
    teachers,
    isStudent,
}: Props) {
    const can = useCan();
    const [submitting, setSubmitting] = useState<Assignment | null>(null);

    const applySubject = (value: string) => {
        router.get(
            '/assignments',
            {
                search: filters.search || undefined,
                subject_id: value || undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    return (
        <>
            <MasterPage<Assignment>
                title="Tugas"
                description="Tugas pembelajaran dan pengumpulan siswa"
                resource="/assignments"
                rows={assignments}
                searchValue={filters.search}
                searchPlaceholder="Cari judul tugas…"
                filterBar={
                    <FilterSelect
                        value={filters.subject_id}
                        onChange={applySubject}
                        options={subjects.map((item) => ({
                            value: item.id,
                            label: item.label,
                        }))}
                        placeholder="Semua mata pelajaran"
                    />
                }
                createLabel="Tambah Tugas"
                editLabel="Ubah Tugas"
                deleteLabel={(row) => `Tugas ${row.title}`}
                can={{
                    create: can('assignments.create'),
                    update: can('assignments.update'),
                    delete: can('assignments.delete'),
                }}
                extraRowActions={
                    isStudent
                        ? (row) => {
                              const submission = row.my_submission;
                              const graded =
                                  submission !== null &&
                                  submission !== undefined &&
                                  submission.score !== null;

                              if (graded) {
                                  return (
                                      <Badge
                                          variant="secondary"
                                          title="Sudah dinilai"
                                      >
                                          Nilai: {String(submission?.score)}
                                      </Badge>
                                  );
                              }

                              return (
                                  <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setSubmitting(row)}
                                  >
                                      <ClipboardCheck className="size-4" />
                                      {submission ? 'Ubah' : 'Kumpulkan'}
                                  </Button>
                              );
                          }
                        : (row) => (
                              <Button
                                  variant="ghost"
                                  size="icon"
                                  className="size-8"
                                  asChild
                              >
                                  <Link
                                      href={`/assignments/${row.id}/submissions`}
                                      title="Lihat pengumpulan"
                                  >
                                      <ClipboardList className="size-4" />
                                  </Link>
                              </Button>
                          )
                }
                columns={[
                    {
                        header: 'Tugas',
                        cell: (row) => (
                            <div className="max-w-md">
                                <div className="font-medium">{row.title}</div>
                                {row.description && (
                                    <div className="line-clamp-1 text-xs text-muted-foreground">
                                        {row.description}
                                    </div>
                                )}
                            </div>
                        ),
                    },
                    {
                        header: 'Mata Pelajaran',
                        cell: (row) => row.subject?.name ?? '—',
                    },
                    {
                        header: 'Kelas',
                        cell: (row) => row.school_class?.name ?? '—',
                    },
                    {
                        header: 'Tenggat',
                        cell: (row) => row.due_date ?? '—',
                    },
                    isStudent
                        ? {
                              header: 'Status',
                              cell: (row) => {
                                  const submission = row.my_submission;
                                  if (!submission) {
                                      return (
                                          <Badge variant="outline">
                                              Belum dikumpulkan
                                          </Badge>
                                      );
                                  }
                                  if (submission.score !== null) {
                                      return (
                                          <Badge>
                                              Dinilai {String(submission.score)}
                                          </Badge>
                                      );
                                  }
                                  return (
                                      <Badge variant="secondary">
                                          Terkumpul
                                      </Badge>
                                  );
                              },
                          }
                        : {
                              header: 'Terkumpul',
                              cell: (row) => (
                                  <span>
                                      {row.submissions_count ?? 0} siswa
                                  </span>
                              ),
                          },
                ]}
                fields={[
                    {
                        name: 'title',
                        label: 'Judul Tugas',
                        required: true,
                        placeholder: 'Judul tugas',
                    },
                    {
                        name: 'subject_id',
                        label: 'Mata Pelajaran',
                        type: 'select',
                        options: subjects.map((item) => ({
                            value: item.id,
                            label: item.label,
                        })),
                        required: true,
                    },
                    {
                        name: 'class_id',
                        label: 'Kelas',
                        type: 'select',
                        options: classes.map((item) => ({
                            value: item.id,
                            label: item.label,
                        })),
                        required: true,
                    },
                    {
                        name: 'teacher_id',
                        label: 'Guru (kosongkan untuk mengisi sendiri)',
                        type: 'select',
                        options: teachers.map((item) => ({
                            value: item.id,
                            label: item.label,
                        })),
                    },
                    { name: 'due_date', label: 'Tenggat', type: 'date' },
                    {
                        name: 'max_score',
                        label: 'Skor Maksimal',
                        type: 'number',
                        required: true,
                        defaultValue: 100,
                    },
                    {
                        name: 'description',
                        label: 'Deskripsi',
                        type: 'textarea',
                        placeholder: 'Petunjuk pengerjaan tugas',
                    },
                ]}
            />

            {submitting && (
                <SubmitDialog
                    assignment={submitting}
                    onClose={() => setSubmitting(null)}
                />
            )}
        </>
    );
}

AssignmentsPage.layout = {
    breadcrumbs: [{ title: 'Tugas', href: '/assignments' }],
};
