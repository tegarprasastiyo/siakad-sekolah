export type QuizPhase = 'draf' | 'terjadwal' | 'berlangsung' | 'selesai';

export type QuizRow = {
    id: number;
    title: string;
    instructions: string | null;
    class_id: string;
    subject_id: string;
    class_name: string | null;
    subject_name: string | null;
    teacher_name: string | null;
    opens_at: string;
    closes_at: string;
    duration_minutes: number;
    show_score: '1' | '0';
    published: boolean;
    phase: QuizPhase;
    questions_count: number;
    submitted_count: number;
    grade_type: string | null;
    grades_pushed_at: string | null;
};

export const phaseLabel: Record<QuizPhase, string> = {
    draf: 'Draf',
    terjadwal: 'Terjadwal',
    berlangsung: 'Berlangsung',
    selesai: 'Selesai',
};

export const phaseVariant: Record<
    QuizPhase,
    'default' | 'secondary' | 'destructive' | 'outline'
> = {
    draf: 'outline',
    terjadwal: 'secondary',
    berlangsung: 'default',
    selesai: 'secondary',
};

export const formatDateTime = (value: string | null | undefined) =>
    value
        ? new Date(value).toLocaleString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
          })
        : '—';
