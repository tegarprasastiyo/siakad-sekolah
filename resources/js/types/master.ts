export type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: { url: string | null; label: string; active: boolean }[];
};

export type SelectOption = {
    value: string | number;
    label: string;
};

export type FieldConfig = {
    name: string;
    label: string;
    type?:
        | 'text'
        | 'email'
        | 'password'
        | 'number'
        | 'date'
        | 'datetime-local'
        | 'time'
        | 'select'
        | 'multiselect'
        | 'textarea'
        | 'hidden';
    options?: SelectOption[];
    placeholder?: string;
    required?: boolean;
    help?: string;
    defaultValue?: string | number | boolean;
};

export type Student = {
    id: number;
    nis: string;
    nisn: string | null;
    name: string;
    gender: 'L' | 'P';
    class_id: number | null;
    birth_place: string | null;
    birth_date: string | null;
    phone: string | null;
    address: string | null;
    status: 'aktif' | 'lulus' | 'keluar';
    entrance_year: number | null;
    school_class: {
        id: number;
        name: string;
        major: { id: number; name: string; code: string } | null;
    } | null;
    guardians?: { id: number; name: string; phone: string | null }[];
};

export type Teacher = {
    id: number;
    nip: string | null;
    nuptk?: string | null;
    name: string;
    gender: 'L' | 'P';
    birth_place: string | null;
    birth_date: string | null;
    phone: string | null;
    address: string | null;
    position: string | null;
    employment_status: 'pns' | 'pppk' | 'honorer';
    status: 'aktif' | 'nonaktif';
    user: { id: number; name: string; email: string } | null;
};

export type Staff = {
    id: number;
    nip: string | null;
    name: string;
    gender: 'L' | 'P';
    position: string | null;
    phone: string | null;
    address: string | null;
    employment_status: 'pns' | 'pppk' | 'honorer';
    status: 'aktif' | 'nonaktif';
};

export type SchoolClass = {
    id: number;
    name: string;
    major_id: number;
    academic_year_id: number;
    homeroom_teacher_id: number | null;
    capacity: number;
    major: { id: number; code: string; name: string } | null;
    academic_year: {
        id: number;
        name: string;
        semester: string;
        is_active: boolean;
    } | null;
    homeroom_teacher: { id: number; name: string; nip: string | null } | null;
    students_count?: number;
};

export type Major = {
    id: number;
    code: string;
    name: string;
    description: string | null;
    pmb_image_url?: string | null;
    classes_count?: number;
    head_teacher_id?: number | null;
    head_teacher?: { id: number; name: string } | null;
};

export type Subject = {
    id: number;
    code: string;
    name: string;
    category: 'umum' | 'jurusan' | 'peminatan';
    credits: number | null;
};

export type AcademicYear = {
    id: number;
    name: string;
    semester: 'ganjil' | 'genap';
    is_active: boolean;
    start_date: string | null;
    end_date: string | null;
    classes_count?: number;
};

export type SystemUser = {
    id: number;
    name: string;
    email: string;
    email_verified_at: string | null;
    created_at: string;
    roles: { id: number; name: string; label: string }[];
};

export type ActivityLog = {
    id: number;
    action: string;
    module: string | null;
    description: string;
    ip_address: string | null;
    created_at: string;
    user: { id: number; name: string; email: string } | null;
};

export type LoginCard = {
    id: number;
    name: string;
    email: string;
    password: string | null;
    role: string;
    role_label: string;
    group: string;
    group_order: number;
    identifier: string;
    class_name: string;
};

export type LoginCardSchool = {
    name: string;
    npsn: string | null;
    address: string | null;
    city: string | null;
    phone: string | null;
    website: string | null;
    logo_url: string | null;
};

export type LandingTone = 'ink' | 'jacaranda' | 'sandstone';

export type LandingItem = {
    label?: string;
    title?: string;
    description?: string;
    note?: string;
    body?: string;
    href?: string;
    icon?: string;
    tone?: LandingTone;
    links?: string[];
};

export type WebsiteLanding = {
    hero?: { label?: string; title?: string; lede?: string };
    programs?: {
        eyebrow?: string;
        title?: string;
        areas?: LandingItem[];
    };
    levels?: { eyebrow?: string; title?: string; items?: LandingItem[] };
    events?: {
        eyebrow?: string;
        title?: string;
        body?: string;
        link?: string;
    };
    academic?: { title?: string; body?: string; links?: string[] };
    profile?: {
        title?: string;
        body?: string;
        links?: string[];
        vision?: string;
        missions?: string[];
        history?: string;
    };
    stats?: LandingItem[];
    system?: {
        eyebrow?: string;
        title?: string;
        subtitle?: string;
        cards?: LandingItem[];
    };
    alumni?: { title?: string; body?: string; links?: string[] };
    industry?: { title?: string; body?: string; links?: string[] };
    news?: {
        eyebrow?: string;
        title?: string;
        items?: LandingItem[];
    };
    contact?: { heading?: string };
    footer?: {
        tagline?: string;
        socials?: LandingItem[];
        legal_links?: LandingItem[];
    };
};

export type SchoolSetting = {
    id: number;
    school_name: string;
    letterhead_name: string | null;
    letterhead_address: string | null;
    letterhead_legal: string | null;
    npsn: string | null;
    address: string | null;
    city: string | null;
    phone: string | null;
    email: string | null;
    website: string | null;
    headmaster: string | null;
    logo_path: string | null;
    logo_bg: string | null;
    header_bg: string | null;
    footer_bg: string | null;
    hero_photo: string | null;
    logo_url: string | null;
    letterhead_image_url?: string | null;
    favicon_url: string | null;
    hero_url: string | null;
    landing: WebsiteLanding;
    landing_en?: WebsiteLanding | null;
    landing_media?: Record<string, string>;
    landing_media_urls?: Record<string, string | null>;
};

export type NavigationGroup = {
    label: string;
    items: {
        key: string;
        title: string;
        href: NonNullable<import('@inertiajs/react').InertiaLinkProps['href']>;
        children?: {
            key: string;
            title: string;
            href: NonNullable<
                import('@inertiajs/react').InertiaLinkProps['href']
            >;
            danger?: boolean;
        }[];
    }[];
};

export type ClassOption = { id: number; label: string };

export type SubjectOption = { id: number; label: string };

export type StudyGroupType =
    | 'reguler'
    | 'ekskul'
    | 'praktik'
    | 'mata_pilihan'
    | 'wali';

export type StudyGroup = {
    id: number;
    name: string;
    type: StudyGroupType;
    dapodik_jenis_rombel: string | null;
    tingkat: string | null;
    kurikulum: string | null;
    program_keahlian: string | null;
    jumlah_siswa: number | null;
    prasarana: string | null;
    academic_year_id: number;
    teacher_id: number | null;
    subject_id: number | null;
    description: string | null;
    is_active: boolean;
    students_count?: number;
    teaching_assignments_count?: number;
    academic_year: {
        id: number;
        name: string;
        semester: string;
    } | null;
    teacher: { id: number; name: string } | null;
    subject: { id: number; name: string; code: string } | null;
    students?: { id: number; name: string; nis: string }[];
};

export type TeachingAssignment = {
    id: number;
    study_group_id: number;
    subject_id: number | null;
    teacher_id: number | null;
    subject_code: string | null;
    nuptk: string | null;
    ptk_induk: string | null;
    kepegawaian: string | null;
    jjm: number | null;
    student_count: number | null;
    sk_date: string | null;
    sk_number: string | null;
    curriculum_status: string | null;
    subject: { id: number; name: string; code: string } | null;
    teacher: { id: number; name: string } | null;
};

export type StudyGroupMemberOption = {
    id: number;
    name: string;
    nis: string;
    class_id: number | null;
    school_class: { id: number; name: string } | null;
};

export type Schedule = {
    id: number;
    day: string;
    start_time: string;
    end_time: string;
    room: string | null;
    school_class: {
        id: number;
        name: string;
        major: { code: string } | null;
    } | null;
    subject: { id: number; name: string; code: string } | null;
    teacher: { id: number; name: string } | null;
};

export type Material = {
    id: number;
    title: string;
    content: string | null;
    file_path: string | null;
    published_at: string | null;
    subject: { id: number; name: string; code: string } | null;
    school_class: {
        id: number;
        name: string;
        major: { code: string } | null;
    } | null;
    teacher: { id: number; name: string } | null;
};

export type Assignment = {
    id: number;
    title: string;
    description: string | null;
    due_date: string | null;
    max_score: number;
    submissions_count?: number;
    subject: { id: number; name: string; code: string } | null;
    school_class: {
        id: number;
        name: string;
        major: { code: string } | null;
    } | null;
    teacher: { id: number; name: string } | null;
    my_submission?: {
        id: number;
        score: string | number | null;
        submitted_at: string;
        content: string | null;
    } | null;
};

export type Submission = {
    id: number;
    content: string | null;
    file_path: string | null;
    submitted_at: string | null;
    score: string | number | null;
    feedback: string | null;
};

export type SubmissionRow = {
    student_id: number;
    nis: string;
    name: string;
    submission: Submission | null;
};

export type TeachingJournal = {
    id: number;
    date: string;
    topic: string;
    notes: string | null;
    teacher: { id: number; name: string } | null;
    school_class: {
        id: number;
        name: string;
        major: { code: string } | null;
    } | null;
    subject: { id: number; name: string; code: string } | null;
};

export type AttendanceStatus = 'hadir' | 'izin' | 'sakit' | 'alpha' | '';

export type AttendanceStudentRow = {
    id: number;
    nis: string;
    name: string;
    gender: 'L' | 'P';
    status: AttendanceStatus;
    note: string;
};

export type AttendanceRecord = {
    id: number;
    date: string;
    status: Exclude<AttendanceStatus, ''>;
    note: string | null;
    class_name: string | null;
};

export type GradeRow = {
    student_id: number;
    nis: string;
    name: string;
    score: string | number | null;
};

export type MyGrade = {
    id: number;
    subject: string | null;
    academic_year: string | null;
    type: string;
    label: string;
    score: string | number;
};

export type ChildOption = { id: number; name: string; nis: string };

export type Announcement = {
    id: number;
    title: string;
    content: string;
    audience_type: 'all' | 'role' | 'class';
    role_id: number | null;
    class_id: number | null;
    published_at: string | null;
    created_at: string;
    role: { id: number; label: string } | null;
    school_class: { id: number; name: string } | null;
    creator: { id: number; name: string } | null;
};

export type NewsCard = {
    id: number;
    title: string;
    slug: string;
    category: string | null;
    excerpt: string | null;
    cover_url: string | null;
    published_at: string | null;
    created_at: string | null;
    reading_time: number;
};

export type News = NewsCard & {
    body: string | null;
    is_published: boolean;
    is_public: boolean;
    author: { id: number; name: string } | null;
    url: string;
};

export type NewsArticle = NewsCard & {
    body: string | null;
    author: { id: number; name: string } | null;
};

export type NotificationItem = {
    id: string;
    type: string;
    data: {
        category?: string;
        title?: string;
        body?: string;
        link?: string | null;
    };
    read_at: string | null;
    created_at: string;
};

export type Message = {
    id: number;
    subject: string;
    body: string;
    read_at: string | null;
    created_at: string;
    sender: { id: number; name: string } | null;
    recipient: { id: number; name: string } | null;
};

export type Guardian = {
    id: number;
    name: string;
    gender: 'L' | 'P' | null;
    phone: string | null;
    email: string | null;
    address: string | null;
    user_id: number | null;
    user?: { id: number; name: string; email: string } | null;
};

export type PmbStatus = 'pending' | 'diterima' | 'ditolak';

export type PmbApplication = {
    id: number;
    registration_number: string;
    major_id: number;
    academic_year_id: number | null;
    name: string;
    gender: 'L' | 'P';
    nisn: string | null;
    birth_place: string | null;
    birth_date: string | null;
    phone: string;
    address: string | null;
    previous_school: string | null;
    guardian_name: string;
    guardian_phone: string;
    guardian_relation: 'ortu' | 'wali' | null;
    photo_path: string | null;
    kk_path: string | null;
    akta_path: string | null;
    rapor_path: string | null;
    status: PmbStatus;
    review_note: string | null;
    reviewed_by: number | null;
    reviewed_at: string | null;
    assigned_to: number | null;
    submitted_at: string | null;
    created_at: string;
    updated_at: string;
    major: { id: number; code: string; name: string } | null;
    reviewer?: { id: number; name: string } | null;
    assignee?: { id: number; name: string } | null;
    academic_year?: { id: number; name: string } | null;
    proof_url?: string;
};

export type PmbDocumentUrls = {
    photo: string | null;
    kk: string | null;
    akta: string | null;
    rapor: string | null;
};

export type PmbStatusResult = {
    registration_number: string;
    name: string;
    major: { id: number; code: string; name: string } | null;
    status: PmbStatus;
    review_note: string | null;
    submitted_at: string | null;
    reviewed_at: string | null;
    proof_url: string;
};

export type LearnToday = { date: string; day: string; label: string };

export type LearnSchedule = {
    id: number;
    start_time: string | null;
    end_time: string | null;
    room: string | null;
    subject: { id: number; name: string; code: string } | null;
    teacher: { id: number; name: string } | null;
    school_class: { id: number; name: string } | null;
};

export type LearnStudentSummary = {
    name: string;
    class_name: string | null;
    summary: {
        subjects: number;
        pending_assignments: number;
        average_grade: number | null;
        attendance: {
            hadir: number;
            izin: number;
            sakit: number;
            alpha: number;
        };
    };
};

export type LearnTeacherSummary = {
    name: string;
    classes: number;
    assignments: number;
    ungraded: number;
};

export type LearnSubmission = {
    id: number;
    submitted_at: string | null;
    score: string | number | null;
    student: { id: number; name: string } | null;
    assignment: {
        id: number;
        title: string;
        subject: { name: string } | null;
    } | null;
};

export type LearnStat = { label: string; value: number; key: string };

export type LearnAssignment = {
    id: number;
    title: string;
    description: string | null;
    due_date: string | null;
    max_score: number;
    submissions_count: number | null;
    subject: { id: number; name: string; code: string } | null;
    school_class: {
        id: number;
        name: string;
        major: { code: string } | null;
    } | null;
    teacher: { id: number; name: string } | null;
    my_submission: {
        id: number;
        content: string | null;
        file_path: string | null;
        score: string | number | null;
        feedback: string | null;
        submitted_at: string | null;
    } | null;
};

export type LearnMaterial = {
    id: number;
    title: string;
    content: string | null;
    file_path: string | null;
    published_at: string | null;
    subject: { id: number; name: string; code: string } | null;
    school_class: {
        id: number;
        name: string;
        major: { code: string } | null;
    } | null;
    teacher: { id: number; name: string } | null;
};
