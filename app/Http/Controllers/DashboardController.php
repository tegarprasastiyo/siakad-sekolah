<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\ActivityLog;
use App\Models\Announcement;
use App\Models\CalendarEvent;
use App\Models\Guardian;
use App\Models\Major;
use App\Models\SchoolClass;
use App\Models\SchoolSetting;
use App\Models\Staff;
use App\Models\Student;
use App\Models\StudyGroup;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\User;
use App\Support\Navigation;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $roles = $user->roleNames();

        $canSeeMasters = $user->hasAnyRole(['kepala_sekolah', 'operator', 'tata_usaha']);
        $academicYear = AcademicYear::active()->first();

        $classesQuery = SchoolClass::query();
        $studyGroupsQuery = StudyGroup::active();

        if ($academicYear !== null) {
            $classesQuery->where('academic_year_id', $academicYear->id);
            $studyGroupsQuery->where('academic_year_id', $academicYear->id);
        }

        $stats = $canSeeMasters ? [
            ['label' => 'Siswa Aktif', 'value' => Student::active()->count(), 'key' => 'students'],
            ['label' => 'Guru Aktif', 'value' => Teacher::active()->count(), 'key' => 'teachers'],
            ['label' => 'Kelas', 'value' => (clone $classesQuery)->count(), 'key' => 'classes'],
            ['label' => 'Jurusan', 'value' => Major::count(), 'key' => 'majors'],
        ] : [];

        if ($user->hasPermissionTo('users.view')) {
            $stats[] = ['label' => 'Pengguna', 'value' => User::count(), 'key' => 'users'];
        }

        $data = [
            'canSeeMasters' => $canSeeMasters,
            'stats' => $stats,
            'roles' => $roles,
            'roleLabels' => $user->roles->pluck('label')->values()->all(),
            'academicYear' => $academicYear ? [
                'name' => $academicYear->name,
                'semester' => $academicYear->semester,
            ] : null,
            'quickActions' => $this->quickActions($user),
            'quickLinks' => $this->quickLinks($user),
            'today' => now(self::SCHOOL_TIMEZONE)->toDateString(),
            'hour' => now(self::SCHOOL_TIMEZONE)->hour,
            'semester' => $this->semester($academicYear),
            'calendarEvents' => $this->calendarEvents($user, $academicYear),
            'appInfo' => $this->appInfo($academicYear),
        ];

        if ($canSeeMasters) {
            $data['adminStats'] = $this->adminStats($classesQuery, $studyGroupsQuery);
            $data['schoolProfile'] = $this->schoolProfile();
            $data['dataSummary'] = $this->dataSummary();
            $data['majorSummary'] = $this->majorSummary($academicYear);
        }

        if ($user->hasPermissionTo('announcements.view')) {
            $data['latestAnnouncement'] = $this->latestAnnouncement($user);
        }

        if ($user->hasPermissionTo('logs.view')) {
            $data['recentLogs'] = ActivityLog::with('user')->latest()->limit(8)->get()
                ->map(fn (ActivityLog $log) => [
                    'id' => $log->id,
                    'user' => $log->user?->name ?? 'Sistem',
                    'description' => $log->description,
                    'module' => $log->module,
                    'created_at' => $log->created_at?->diffForHumans(),
                ]);
        }

        if ($user->hasAnyRole(['guru', 'operator'])) {
            $data['masters'] = [
                'students' => Student::count(),
                'teachers' => Teacher::count(),
                'staff' => Staff::count(),
                'guardians' => Guardian::count(),
                'subjects' => Subject::count(),
            ];
        }

        return Inertia::render('dashboard', $data);
    }

    /**
     * @return array<int, array{label: string, value: int, key: string, color: string}>
     */
    private function adminStats(Builder $classesQuery, Builder $studyGroupsQuery): array
    {
        return [
            ['label' => 'Jumlah Kelas', 'value' => (clone $classesQuery)->count(), 'key' => 'classes', 'color' => 'purple'],
            ['label' => 'Guru Aktif', 'value' => Teacher::active()->count(), 'key' => 'teachers', 'color' => 'blue'],
            ['label' => 'Jumlah Tendik', 'value' => Staff::count(), 'key' => 'staff', 'color' => 'orange'],
            ['label' => 'Siswa Aktif', 'value' => Student::active()->count(), 'key' => 'students', 'color' => 'green'],
            ['label' => 'Rombel Aktif', 'value' => (clone $studyGroupsQuery)->count(), 'key' => 'studyGroups', 'color' => 'pink'],
        ];
    }

    /**
     * @return array<int, array{label: string, value: string}>
     */
    private function schoolProfile(): array
    {
        $setting = SchoolSetting::current();

        return [
            ['label' => 'NPSN', 'value' => $setting->npsn ?? '-'],
            ['label' => 'Bentuk Pendidikan', 'value' => Str::startsWith($setting->school_name, 'SMK') ? 'SMK' : '-'],
            ['label' => 'Status', 'value' => Str::startsWith($setting->school_name, 'SMKS') ? 'Swasta' : 'Negeri'],
            ['label' => 'Alamat', 'value' => $setting->address ?? '-'],
            ['label' => 'Kota/Kabupaten', 'value' => $setting->city ?? '-'],
            ['label' => 'Kepala Sekolah', 'value' => $setting->headmaster ?? '-'],
            ['label' => 'Telepon', 'value' => $setting->phone ?? '-'],
            ['label' => 'Email', 'value' => $setting->email ?? '-'],
            ['label' => 'Website', 'value' => $setting->website ?? '-'],
        ];
    }

    /**
     * @return array<int, array{label: string, total: int, active: int, inactive: int}>
     */
    private function dataSummary(): array
    {
        return [
            $this->summaryRow('Peserta Didik', Student::count(), Student::active()->count()),
            $this->summaryRow('Guru', Teacher::count(), Teacher::active()->count()),
            $this->summaryRow('Tendik', Staff::count(), Staff::where('status', 'aktif')->count()),
            $this->summaryRow('Rombongan Belajar', StudyGroup::count(), StudyGroup::where('is_active', true)->count()),
        ];
    }

    /**
     * @return array{label: string, total: int, active: int, inactive: int}
     */
    private function summaryRow(string $label, int $total, int $active): array
    {
        return [
            'label' => $label,
            'total' => $total,
            'active' => $active,
            'inactive' => max(0, $total - $active),
        ];
    }

    /**
     * @return array{total: int, majors: int, items: array<int, array{name: string, count: int}>}
     */
    private function majorSummary(?AcademicYear $academicYear): array
    {
        $students = Student::active();

        if ($academicYear !== null) {
            $students->whereHas('schoolClass', fn ($query) => $query->where('academic_year_id', $academicYear->id));
        }

        $grouped = $students
            ->with('schoolClass.major')
            ->get()
            ->groupBy(fn (Student $student) => $student->schoolClass?->major?->name ?? 'Tanpa Jurusan')
            ->map(fn ($group) => $group->count())
            ->sortDesc();

        return [
            'total' => $grouped->sum(),
            'majors' => $grouped->count(),
            'items' => $grouped->map(fn (int $count, string $name) => [
                'name' => $name,
                'count' => $count,
            ])->values()->all(),
        ];
    }

    /**
     * @return array{title: string, body: string, audience: string, date: string|null, author: string|null}|null
     */
    private function latestAnnouncement(User $user): ?array
    {
        $query = Announcement::with(['creator', 'role', 'schoolClass'])
            ->where(fn ($query) => $query
                ->whereNull('published_at')
                ->orWhere('published_at', '<=', now()->toDateString()));

        if (! $user->hasPermissionTo('announcements.create')) {
            $roleIds = $user->roles->pluck('id');
            $studentClassIds = Student::where('user_id', $user->id)->pluck('class_id');
            $guardianClassIds = Guardian::where('user_id', $user->id)->first()?->students()->pluck('class_id') ?? collect();
            $visibleClassIds = $studentClassIds->merge($guardianClassIds)->unique()->values();

            $query->where(function ($q) use ($roleIds, $visibleClassIds, $user): void {
                $q->where('audience_type', Announcement::AUDIENCE_ALL)
                    ->orWhere(fn ($sub) => $sub
                        ->where('audience_type', Announcement::AUDIENCE_ROLE)
                        ->whereIn('role_id', $roleIds))
                    ->orWhere(fn ($sub) => $sub
                        ->where('audience_type', Announcement::AUDIENCE_CLASS)
                        ->whereIn('class_id', $visibleClassIds));

                if ($user->student === null && $user->guardian === null) {
                    $q->orWhere('created_by', $user->id);
                }
            });
        }

        $announcement = $query
            ->latest('published_at')
            ->latest('id')
            ->first();

        if ($announcement === null) {
            return null;
        }

        return [
            'title' => $announcement->title,
            'body' => Str::limit(strip_tags($announcement->content), 220),
            'audience' => $announcement->audienceLabel(),
            'date' => ($announcement->published_at ?? $announcement->created_at)?->translatedFormat('d M Y'),
            'author' => $announcement->creator?->name,
        ];
    }

    /**
     * @return array<int, array{label: string, value: string}>
     */
    private function appInfo(?AcademicYear $academicYear): array
    {
        return [
            ['label' => 'Versi Aplikasi', 'value' => config('app.name')],
            ['label' => 'Tahun Ajaran', 'value' => $academicYear?->name ?? 'Belum diatur'],
            ['label' => 'Semester', 'value' => $academicYear ? Str::ucfirst($academicYear->semester) : '-'],
            ['label' => 'Status Sistem', 'value' => 'Aktif'],
            ['label' => 'Modul', 'value' => 'Akademik & Administrasi'],
        ];
    }

    /**
     * Menu utama tiap role, diurutkan dari role paling luas. Kunci = `key` di Navigation.
     *
     * @var array<string, array<int, string>>
     */
    /** Zona waktu sekolah (Kisaran, WIB) untuk tanggal & sapaan di dashboard. */
    private const SCHOOL_TIMEZONE = 'Asia/Jakarta';

    private const ROLE_SHORTCUTS = [
        'operator' => ['students', 'gtk-guru', 'users', 'campus-3d', 'executive-dashboard', 'logs'],
        'admin_sistem' => ['users', 'login-cards', 'school-settings', 'logs'],
        'ketua_yayasan' => ['executive-dashboard', 'management-reports', 'finance-reports', 'arrears', 'staff-attendance-recap', 'campus-3d'],
        'kepala_sekolah' => ['executive-dashboard', 'campus-3d', 'management-reports', 'student-affairs', 'finance-reports', 'staff-attendance-recap'],
        'waka' => ['schedules', 'journals', 'grades', 'report-cards', 'calendar', 'campus-3d'],
        'penjamin_mutu' => ['journals', 'report-cards', 'grade-weights', 'staff-attendance-recap', 'documents', 'campus-3d'],
        'waka_sarpras' => ['inventories', 'rooms', 'damage-reports', 'lab-items', 'campus-3d'],
        'koor_ekskul' => ['extracurriculars', 'student-affairs', 'students', 'campus-3d'],
        'waka_kesiswaan' => ['student-affairs', 'extracurriculars', 'achievements', 'scholarships', 'discipline', 'campus-3d'],
        'bendahara' => ['cashier', 'invoices', 'payments', 'arrears', 'finance-reports'],
        'tata_usaha' => ['letters', 'services-manage', 'letter-codes', 'documents', 'students'],
        'kepegawaian' => ['staff-attendance-recap', 'gtk-guru', 'gtk-tendik'],
        'bk' => ['counseling', 'discipline', 'student-notes', 'bk-letters', 'campus-3d'],
        'kajur' => ['lab-items', 'lab-requests', 'campus-3d'],
        'pustakawan' => ['library-check-in', 'library-loans', 'library-books', 'library-visits'],
        'bkk' => ['internships', 'industry-partners', 'alumni'],
        'wali_kelas' => ['homeroom', 'attendances', 'student-notes', 'report-cards'],
        'guru' => ['attendances', 'journals', 'grades', 'materials', 'extracurriculars', 'campus-3d'],
        'murid' => ['learn-tasks', 'learn-materials', 'learn-quizzes', 'services', 'campus-3d'],
        'orang_tua' => ['parent-children', 'parent-invoices', 'campus-3d'],
        'komite_sekolah' => ['calendar', 'documents', 'campus-3d'],
    ];

    /**
     * Pintasan dashboard: menu utama dari role user, hanya yang lolos aturan sidebar.
     *
     * @return array<int, array{label: string, href: string, key: string}>
     */
    private function quickLinks(User $user): array
    {
        $available = collect(Navigation::for($user))
            ->flatMap(fn (array $group) => $group['items'])
            ->flatMap(fn (array $item) => isset($item['children']) ? $item['children'] : [$item])
            ->reject(fn (array $item) => $item['key'] === 'dashboard')
            ->keyBy('key');

        $keys = collect(self::ROLE_SHORTCUTS)
            ->filter(fn (array $keys, string $role) => $user->hasRole($role))
            ->flatten()
            ->unique()
            ->filter(fn (string $key) => $available->has($key));

        $items = $keys->isNotEmpty()
            ? $keys->map(fn (string $key) => $available->get($key))
            : $available;

        return $items->take(6)
            ->map(fn (array $item) => ['label' => $item['title'], 'href' => $item['href'], 'key' => $item['key']])
            ->values()
            ->all();
    }

    /**
     * Rentang semester aktif untuk penggaris semester di dashboard.
     *
     * @return array{start: string, end: string}|null
     */
    private function semester(?AcademicYear $academicYear): ?array
    {
        if ($academicYear?->start_date === null || $academicYear->end_date === null) {
            return null;
        }

        return [
            'start' => $academicYear->start_date->toDateString(),
            'end' => $academicYear->end_date->toDateString(),
        ];
    }

    /**
     * Agenda kalender sepanjang semester aktif (atau 60 hari ke depan bila semester belum diatur),
     * hanya yang boleh dilihat pengguna.
     *
     * @return array<int, array{id: int, title: string, category: string, start: string, end: string}>
     */
    private function calendarEvents(User $user, ?AcademicYear $academicYear): array
    {
        $from = $academicYear?->start_date?->toDateString() ?? now()->toDateString();
        $to = $academicYear?->end_date?->toDateString() ?? now()->addDays(60)->toDateString();

        return CalendarEvent::query()
            ->overlapping($from, $to)
            ->visibleTo($user)
            ->orderBy('start_date')
            ->limit(60)
            ->get()
            ->map(fn (CalendarEvent $event) => [
                'id' => $event->id,
                'title' => $event->title,
                'category' => $event->category,
                'start' => $event->start_date->toDateString(),
                'end' => $event->end_date->toDateString(),
            ])
            ->all();
    }

    private function quickActions(User $user): array
    {
        $actions = [];

        if ($user->hasPermissionTo('students.create')) {
            $actions[] = ['title' => 'Tambah Siswa', 'href' => '/students?create=1'];
        }

        if ($user->hasPermissionTo('teachers.create')) {
            $actions[] = ['title' => 'Tambah Guru', 'href' => '/teachers?create=1'];
        }

        if ($user->hasPermissionTo('users.create')) {
            $actions[] = ['title' => 'Buat Akun', 'href' => '/users?create=1'];
        }

        if ($user->hasPermissionTo('classes.view')) {
            $actions[] = ['title' => 'Lihat Kelas', 'href' => '/classes'];
        }

        if ($user->hasPermissionTo('logs.view')) {
            $actions[] = ['title' => 'Audit Log', 'href' => '/logs'];
        }

        return $actions;
    }
}
