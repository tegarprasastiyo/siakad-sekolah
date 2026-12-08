<?php

use App\Http\Controllers\AcademicYearController;
use App\Http\Controllers\ActivityLogController;
use App\Http\Controllers\AlumniController;
use App\Http\Controllers\AnnouncementController;
use App\Http\Controllers\ArrearsController;
use App\Http\Controllers\AssignmentController;
use App\Http\Controllers\AttendanceController;
use App\Http\Controllers\CalendarController;
use App\Http\Controllers\Campus3dController;
use App\Http\Controllers\CashierController;
use App\Http\Controllers\ClassController;
use App\Http\Controllers\CounselingController;
use App\Http\Controllers\DamageReportController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DisciplineController;
use App\Http\Controllers\DocumentController;
use App\Http\Controllers\ExecutiveDashboardController;
use App\Http\Controllers\ExtracurricularController;
use App\Http\Controllers\FeeTypeController;
use App\Http\Controllers\FinanceReportController;
use App\Http\Controllers\ForcePasswordController;
use App\Http\Controllers\GradeController;
use App\Http\Controllers\GradeWeightController;
use App\Http\Controllers\GtkController;
use App\Http\Controllers\GuardianController;
use App\Http\Controllers\HomeroomController;
use App\Http\Controllers\IndustryPartnerController;
use App\Http\Controllers\InternshipController;
use App\Http\Controllers\InventoryController;
use App\Http\Controllers\InvoiceController;
use App\Http\Controllers\LabItemController;
use App\Http\Controllers\LabRequestController;
use App\Http\Controllers\LandingController;
use App\Http\Controllers\LearningController;
use App\Http\Controllers\LetterCodeController;
use App\Http\Controllers\LetterSettingController;
use App\Http\Controllers\LetterTemplateController;
use App\Http\Controllers\LibraryBookController;
use App\Http\Controllers\LibraryLoanController;
use App\Http\Controllers\LibraryVisitController;
use App\Http\Controllers\LoginCardController;
use App\Http\Controllers\MajorController;
use App\Http\Controllers\ManagementReportController;
use App\Http\Controllers\MaterialController;
use App\Http\Controllers\MessageController;
use App\Http\Controllers\MidtransNotificationController;
use App\Http\Controllers\NewsController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\OnlinePaymentController;
use App\Http\Controllers\OrganizationStructureController;
use App\Http\Controllers\ParentInvoiceController;
use App\Http\Controllers\ParentPortalController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\PmbAdminController;
use App\Http\Controllers\PmbController;
use App\Http\Controllers\PromotionController;
use App\Http\Controllers\PublicNewsController;
use App\Http\Controllers\QuizController;
use App\Http\Controllers\ReportCardController;
use App\Http\Controllers\RoomController;
use App\Http\Controllers\ScheduleController;
use App\Http\Controllers\ScholarshipController;
use App\Http\Controllers\SchoolLetterController;
use App\Http\Controllers\SchoolSettingController;
use App\Http\Controllers\ServiceRequestController;
use App\Http\Controllers\StaffAttendanceController;
use App\Http\Controllers\StaffController;
use App\Http\Controllers\StudentAchievementController;
use App\Http\Controllers\StudentAffairsController;
use App\Http\Controllers\StudentController;
use App\Http\Controllers\StudentNoteController;
use App\Http\Controllers\StudentQuizController;
use App\Http\Controllers\StudyGroupController;
use App\Http\Controllers\SubjectController;
use App\Http\Controllers\SubmissionController;
use App\Http\Controllers\TeacherController;
use App\Http\Controllers\TeachingJournalController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\ViolationTypeController;
use Illuminate\Foundation\Http\Middleware\ValidateCsrfToken;
use Illuminate\Support\Facades\Route;

Route::get('/', [LandingController::class, 'index'])->name('home');

Route::get('berita', [PublicNewsController::class, 'index'])->name('news.index');
Route::get('berita/{news}', [PublicNewsController::class, 'show'])->name('news.show');
Route::get('organization-photo/{filename}', [OrganizationStructureController::class, 'showPhoto'])
    ->where('filename', '[A-Za-z0-9._-]+')
    ->name('organization-structure.photo.show');

// KEU-05: verifikasi kwitansi dari QR; tautan bertanda tangan, tanpa login.
Route::get('kwitansi/gabungan/verifikasi', [PaymentController::class, 'verifyBatch'])
    ->middleware(['signed', 'throttle:30,1'])
    ->name('receipts.verify-batch');
Route::get('kwitansi/{payment}/verifikasi', [PaymentController::class, 'verify'])
    ->middleware(['signed', 'throttle:30,1'])
    ->name('receipts.verify');

// LS-04: verifikasi surat dari QR; tautan bertanda tangan, tanpa login.
Route::get('surat/{letter}/verifikasi', [SchoolLetterController::class, 'verify'])
    ->middleware(['signed', 'throttle:30,1'])
    ->name('letters.verify');

// KU-09: webhook Midtrans. Tanpa sesi/CSRF; keaslian dicek lewat signature_key di controller.
Route::post('midtrans/notifikasi', MidtransNotificationController::class)
    ->withoutMiddleware([ValidateCsrfToken::class])
    ->middleware('throttle:120,1')
    ->name('midtrans.notification');

Route::prefix('pmb')->name('pmb.')->group(function () {
    Route::get('/', [PmbController::class, 'index'])->name('landing');
    Route::get('/brosur', [PmbController::class, 'brochure'])->name('brochure');
    Route::post('/', [PmbController::class, 'store'])->middleware('throttle:10,1')->name('store');
    Route::get('/status', [PmbController::class, 'status'])->name('status');
    Route::post('/status', [PmbController::class, 'check'])->middleware('throttle:10,1')->name('check');
    Route::get('/terima', [PmbController::class, 'success'])->name('success');
    Route::get('/verifikasi/{application}', [PmbController::class, 'verify'])
        ->middleware('signed')
        ->name('verify');
});

Route::middleware('auth')->group(function () {
    Route::get('ganti-sandi', [ForcePasswordController::class, 'edit'])->name('password.force');
    Route::put('ganti-sandi', [ForcePasswordController::class, 'update'])->middleware('throttle:6,1')->name('password.force.update');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::get('struktur-organisasi', [OrganizationStructureController::class, 'index'])->name('organization-structure');
    Route::middleware('permission:organization_structure.update')->post('struktur-organisasi', [OrganizationStructureController::class, 'update'])->name('organization-structure.update');
    Route::middleware('permission:organization_structure.update')->post('struktur-organisasi/foto', [OrganizationStructureController::class, 'updatePhoto'])->name('organization-structure.photo');
    Route::middleware('permission:organization_structure.update')->delete('struktur-organisasi/foto', [OrganizationStructureController::class, 'removePhoto'])->name('organization-structure.photo.delete');

    Route::middleware('role:operator,kepala_sekolah,ketua_yayasan')->group(function () {
        Route::get('reports/management', [ManagementReportController::class, 'index'])->name('reports.management');
        Route::get('reports/management/export', [ManagementReportController::class, 'export'])->name('reports.management.export');
        Route::get('reports/eksekutif', [ExecutiveDashboardController::class, 'index'])->name('reports.executive');
    });

    Route::get('reports/dashboard-3d', [Campus3dController::class, 'index'])->name('reports.campus-3d');

    Route::middleware('permission:students.view')->get('students', [StudentController::class, 'index'])->name('students.index');
    Route::middleware('permission:students.create')->post('students', [StudentController::class, 'store'])->name('students.store');
    Route::middleware('permission:students.update')->put('students/{student}', [StudentController::class, 'update'])->name('students.update');
    Route::middleware('permission:students.delete')->delete('students/{student}', [StudentController::class, 'destroy'])->name('students.destroy');

    Route::middleware('permission:teachers.view')->get('teachers', [TeacherController::class, 'index'])->name('teachers.index');
    Route::middleware('permission:teachers.create')->post('teachers', [TeacherController::class, 'store'])->name('teachers.store');
    Route::middleware('permission:teachers.update')->put('teachers/{teacher}', [TeacherController::class, 'update'])->name('teachers.update');
    Route::middleware('permission:teachers.delete')->delete('teachers/{teacher}', [TeacherController::class, 'destroy'])->name('teachers.destroy');

    Route::middleware('permission:staff.view')->get('staff', [StaffController::class, 'index'])->name('staff.index');
    Route::middleware('permission:staff.create')->post('staff', [StaffController::class, 'store'])->name('staff.store');
    Route::middleware('permission:staff.update')->put('staff/{staff}', [StaffController::class, 'update'])->name('staff.update');
    Route::middleware('permission:staff.delete,teachers.create')->post('staff/{staff}/jadikan-guru', [StaffController::class, 'moveToTeacher'])->name('staff.move-to-teacher');
    Route::middleware('permission:staff.delete')->delete('staff/{staff}', [StaffController::class, 'destroy'])->name('staff.destroy');

    Route::middleware('permission:teachers.view')->get('gtk/non-aktif', [GtkController::class, 'nonAktif'])->name('gtk.non-aktif');
    Route::post('gtk/non-aktif/activate', [GtkController::class, 'activate'])->name('gtk.non-aktif.activate');

    Route::middleware('permission:classes.view')->get('classes', [ClassController::class, 'index'])->name('classes.index');
    Route::middleware('permission:classes.create')->post('classes', [ClassController::class, 'store'])->name('classes.store');
    Route::middleware('permission:classes.update')->put('classes/{class}', [ClassController::class, 'update'])->name('classes.update');
    Route::middleware('permission:classes.delete')->delete('classes/{class}', [ClassController::class, 'destroy'])->name('classes.destroy');

    Route::middleware('permission:study_groups.view')->get('study-groups/{type}', [StudyGroupController::class, 'index'])->name('study-groups.index');
    Route::middleware('permission:study_groups.view')->get('study-groups/{studyGroup}/pembelajaran', [StudyGroupController::class, 'teaching'])->name('study-groups.teaching');
    Route::middleware('permission:study_groups.create')->post('study-groups', [StudyGroupController::class, 'store'])->name('study-groups.store');
    Route::middleware('permission:study_groups.create')->post('study-groups/import', [StudyGroupController::class, 'import'])->name('study-groups.import');
    Route::middleware('permission:study_groups.create')->post('pembelajaran', [StudyGroupController::class, 'storeTeaching'])->name('study-groups.teaching.store');
    Route::middleware('permission:study_groups.update')->put('study-groups/{studyGroup}', [StudyGroupController::class, 'update'])->name('study-groups.update');
    Route::middleware('permission:study_groups.update')->put('study-groups/{studyGroup}/members', [StudyGroupController::class, 'members'])->name('study-groups.members');
    Route::middleware('permission:study_groups.update')->put('pembelajaran/{teachingAssignment}', [StudyGroupController::class, 'updateTeaching'])->name('study-groups.teaching.update');
    Route::middleware('permission:study_groups.delete')->delete('study-groups/{studyGroup}', [StudyGroupController::class, 'destroy'])->name('study-groups.destroy');
    Route::middleware('permission:study_groups.delete')->delete('pembelajaran/{teachingAssignment}', [StudyGroupController::class, 'destroyTeaching'])->name('study-groups.teaching.destroy');

    Route::middleware('permission:majors.view')->get('majors', [MajorController::class, 'index'])->name('majors.index');
    Route::middleware('permission:majors.create')->post('majors', [MajorController::class, 'store'])->name('majors.store');
    Route::middleware('permission:majors.update')->put('majors/{major}', [MajorController::class, 'update'])->name('majors.update');
    Route::middleware('permission:majors.delete')->delete('majors/{major}', [MajorController::class, 'destroy'])->name('majors.destroy');

    Route::middleware('permission:subjects.view')->get('subjects', [SubjectController::class, 'index'])->name('subjects.index');
    Route::middleware('permission:subjects.create')->post('subjects', [SubjectController::class, 'store'])->name('subjects.store');
    Route::middleware('permission:subjects.update')->put('subjects/{subject}', [SubjectController::class, 'update'])->name('subjects.update');
    Route::middleware('permission:subjects.delete')->delete('subjects/{subject}', [SubjectController::class, 'destroy'])->name('subjects.destroy');

    Route::middleware('permission:academic_years.view')->get('academic-years', [AcademicYearController::class, 'index'])->name('academic-years.index');
    Route::middleware('permission:academic_years.create')->post('academic-years', [AcademicYearController::class, 'store'])->name('academic-years.store');
    Route::middleware('permission:academic_years.update')->put('academic-years/{academicYear}', [AcademicYearController::class, 'update'])->name('academic-years.update');
    Route::middleware('permission:academic_years.delete')->delete('academic-years/{academicYear}', [AcademicYearController::class, 'destroy'])->name('academic-years.destroy');

    Route::middleware('permission:parent_portal.view')->get('anak-saya', [ParentPortalController::class, 'index'])->name('parent.children');

    Route::middleware('permission:homeroom.view')->get('wali-kelas', [HomeroomController::class, 'index'])->name('homeroom.index');
    Route::middleware(['permission:homeroom.message', 'throttle:5,1'])->post('wali-kelas/{class}/pesan-orang-tua', [HomeroomController::class, 'messageParents'])->name('homeroom.message');

    Route::middleware('permission:student_notes.view')->get('catatan-siswa', [StudentNoteController::class, 'index'])->name('student-notes.index');
    Route::middleware('permission:student_notes.create')->post('catatan-siswa', [StudentNoteController::class, 'store'])->name('student-notes.store');
    Route::middleware('permission:student_notes.update')->put('catatan-siswa/{studentNote}', [StudentNoteController::class, 'update'])->name('student-notes.update');
    Route::middleware('permission:student_notes.delete')->delete('catatan-siswa/{studentNote}', [StudentNoteController::class, 'destroy'])->name('student-notes.destroy');

    Route::middleware('permission:grade_weights.view')->get('bobot-nilai', [GradeWeightController::class, 'index'])->name('grade-weights.index');
    Route::middleware('permission:grade_weights.update')->put('bobot-nilai/{subject}', [GradeWeightController::class, 'update'])->name('grade-weights.update');

    Route::middleware('permission:calendar.view')->get('kalender', [CalendarController::class, 'index'])->name('calendar.index');
    Route::middleware('permission:calendar.create')->post('kalender', [CalendarController::class, 'store'])->name('calendar.store');
    Route::middleware('permission:calendar.update')->put('kalender/{calendarEvent}', [CalendarController::class, 'update'])->name('calendar.update');
    Route::middleware('permission:calendar.delete')->delete('kalender/{calendarEvent}', [CalendarController::class, 'destroy'])->name('calendar.destroy');

    Route::middleware('permission:promotions.process')->get('kenaikan-kelas', [PromotionController::class, 'index'])->name('promotions.index');
    Route::middleware(['permission:promotions.process', 'throttle:10,1'])->post('kenaikan-kelas', [PromotionController::class, 'store'])->name('promotions.store');

    Route::middleware('permission:report_cards.view')->get('rapor', [ReportCardController::class, 'index'])->name('report-cards.index');
    Route::middleware('permission:report_cards.update')->post('rapor/kelas/{class}/susun', [ReportCardController::class, 'generate'])->name('report-cards.generate');
    Route::middleware('permission:report_cards.update')->post('rapor/kelas/{class}/finalisasi', [ReportCardController::class, 'finalizeClass'])->name('report-cards.finalize');
    Route::middleware('permission:report_cards.view')->get('rapor/kelas/{class}/cetak', [ReportCardController::class, 'printClass'])->name('report-cards.print-class');
    Route::middleware('permission:report_cards.view')->get('rapor/{reportCard}', [ReportCardController::class, 'edit'])->name('report-cards.edit');
    Route::middleware('permission:report_cards.update')->put('rapor/{reportCard}', [ReportCardController::class, 'update'])->name('report-cards.update');
    Route::middleware('permission:report_cards.unlock')->post('rapor/{reportCard}/buka-kunci', [ReportCardController::class, 'unlock'])->name('report-cards.unlock');
    Route::middleware('permission:report_cards.view')->get('rapor/{reportCard}/cetak', [ReportCardController::class, 'print'])->name('report-cards.print');
    Route::middleware('permission:parent_portal.view')->get('anak-saya/rapor/{reportCard}', [ReportCardController::class, 'parentPrint'])->name('parent.report-card');

    Route::middleware('permission:counseling.view')->get('bk/konseling', [CounselingController::class, 'index'])->name('counseling.index');
    Route::middleware('permission:counseling.create')->post('bk/konseling', [CounselingController::class, 'store'])->name('counseling.store');
    Route::middleware('permission:counseling.update')->put('bk/konseling/{counselingRecord}', [CounselingController::class, 'update'])->name('counseling.update');
    Route::middleware('permission:counseling.delete')->delete('bk/konseling/{counselingRecord}', [CounselingController::class, 'destroy'])->name('counseling.destroy');

    Route::middleware('permission:discipline.view')->get('bk/kedisiplinan', [DisciplineController::class, 'index'])->name('discipline.index');
    Route::middleware('permission:discipline.create')->post('bk/kedisiplinan', [DisciplineController::class, 'store'])->name('discipline.store');
    Route::middleware('permission:discipline.update')->put('bk/kedisiplinan/{disciplinaryRecord}', [DisciplineController::class, 'update'])->name('discipline.update');
    Route::middleware('permission:discipline.delete')->delete('bk/kedisiplinan/{disciplinaryRecord}', [DisciplineController::class, 'destroy'])->name('discipline.destroy');

    Route::middleware('permission:violation_types.view')->get('bk/jenis-pelanggaran', [ViolationTypeController::class, 'index'])->name('violation-types.index');
    Route::middleware('permission:violation_types.create')->post('bk/jenis-pelanggaran', [ViolationTypeController::class, 'store'])->name('violation-types.store');
    Route::middleware('permission:violation_types.update')->put('bk/jenis-pelanggaran/{violationType}', [ViolationTypeController::class, 'update'])->name('violation-types.update');
    Route::middleware('permission:violation_types.delete')->delete('bk/jenis-pelanggaran/{violationType}', [ViolationTypeController::class, 'destroy'])->name('violation-types.destroy');

    // Layanan siswa (LS-01..04)
    Route::middleware('permission:service_requests.create')->get('layanan', [ServiceRequestController::class, 'index'])->name('services.index');
    Route::middleware(['permission:service_requests.create', 'throttle:5,1'])->post('layanan', [ServiceRequestController::class, 'store'])->name('services.store');
    Route::middleware('permission:service_requests.process')->get('layanan/kelola', [ServiceRequestController::class, 'manage'])->name('services.manage');
    Route::middleware('permission:service_requests.process')->post('layanan/{serviceRequest}/proses', [ServiceRequestController::class, 'process'])->name('services.process');
    Route::middleware('permission:service_requests.process')->post('layanan/{serviceRequest}/tolak', [ServiceRequestController::class, 'reject'])->name('services.reject');
    Route::middleware('permission:service_requests.process')->post('layanan/{serviceRequest}/selesai', [ServiceRequestController::class, 'complete'])->name('services.complete');
    Route::middleware('permission:service_requests.create')->get('layanan/{serviceRequest}/surat', [ServiceRequestController::class, 'letter'])->name('services.letter');

    // Presensi GTK (AK-03)
    Route::middleware('permission:staff_attendance.self')->get('presensi-gtk', [StaffAttendanceController::class, 'index'])->name('staff-attendance.index');
    Route::middleware(['permission:staff_attendance.self', 'throttle:10,1'])->post('presensi-gtk/masuk', [StaffAttendanceController::class, 'checkIn'])->name('staff-attendance.check-in');
    Route::middleware(['permission:staff_attendance.self', 'throttle:10,1'])->post('presensi-gtk/pulang', [StaffAttendanceController::class, 'checkOut'])->name('staff-attendance.check-out');
    Route::middleware('permission:staff_attendance.view')->get('presensi-gtk/rekap', [StaffAttendanceController::class, 'recap'])->name('staff-attendance.recap');
    Route::middleware(['permission:staff_attendance.view', 'throttle:10,1'])->get('presensi-gtk/rekap/ekspor', [StaffAttendanceController::class, 'export'])->name('staff-attendance.export');
    Route::middleware('permission:staff_attendance.manage')->post('presensi-gtk/catat', [StaffAttendanceController::class, 'record'])->name('staff-attendance.record');

    // Keuangan (KEU-01..06)
    Route::middleware('permission:fee_types.view')->get('keuangan/jenis-biaya', [FeeTypeController::class, 'index'])->name('fee-types.index');
    Route::middleware('permission:fee_types.create')->post('keuangan/jenis-biaya', [FeeTypeController::class, 'store'])->name('fee-types.store');
    Route::middleware('permission:fee_types.update')->put('keuangan/jenis-biaya/{feeType}', [FeeTypeController::class, 'update'])->name('fee-types.update');
    Route::middleware('permission:fee_types.delete')->delete('keuangan/jenis-biaya/{feeType}', [FeeTypeController::class, 'destroy'])->name('fee-types.destroy');
    Route::middleware('permission:invoices.view')->get('keuangan/tagihan', [InvoiceController::class, 'index'])->name('invoices.index');
    Route::middleware(['permission:invoices.create', 'throttle:20,1'])->post('keuangan/tagihan/buat-massal', [InvoiceController::class, 'generate'])->name('invoices.generate');
    Route::middleware('permission:invoices.view')->get('keuangan/tagihan/{invoice}', [InvoiceController::class, 'show'])->name('invoices.show');
    Route::middleware('permission:invoices.update')->put('keuangan/tagihan/{invoice}', [InvoiceController::class, 'update'])->name('invoices.update');
    Route::middleware('permission:invoices.update')->post('keuangan/tagihan/{invoice}/batalkan', [InvoiceController::class, 'cancel'])->name('invoices.cancel');
    Route::middleware('permission:payments.create')->post('keuangan/tagihan/{invoice}/pembayaran', [PaymentController::class, 'store'])->name('payments.store');
    Route::middleware('permission:payments.view')->get('keuangan/pembayaran', [PaymentController::class, 'index'])->name('payments.index');
    Route::middleware('permission:payments.verify')->post('keuangan/pembayaran/{payment}/terima', [PaymentController::class, 'accept'])->name('payments.accept');
    Route::middleware('permission:payments.verify')->post('keuangan/pembayaran/{payment}/tolak', [PaymentController::class, 'reject'])->name('payments.reject');
    // Bukti & kwitansi: bendahara/kepala sekolah atau orang tua siswa terkait (dicek di controller).
    Route::get('keuangan/pembayaran/{payment}/bukti', [PaymentController::class, 'proof'])->name('payments.proof');
    Route::get('kwitansi/gabungan', [PaymentController::class, 'combined'])->name('payments.receipt-combined');
    Route::get('kwitansi/{payment}', [PaymentController::class, 'receipt'])->whereNumber('payment')->name('payments.receipt');
    Route::middleware('permission:payments.create')->get('keuangan/kasir', [CashierController::class, 'index'])->name('cashier.index');
    Route::middleware(['permission:payments.create', 'throttle:30,1'])->post('keuangan/kasir/{student}', [CashierController::class, 'store'])->name('cashier.store');
    Route::middleware('permission:arrears.view')->get('keuangan/tunggakan', [ArrearsController::class, 'index'])->name('arrears.index');
    Route::middleware(['permission:arrears.view', 'throttle:10,1'])->get('keuangan/tunggakan/ekspor', [ArrearsController::class, 'export'])->name('arrears.export');
    Route::middleware(['permission:arrears.manage', 'throttle:10,1'])->post('keuangan/tunggakan/ingatkan', [ArrearsController::class, 'remind'])->name('arrears.remind');
    Route::middleware(['permission:arrears.manage', 'throttle:10,1'])->post('keuangan/tunggakan/surat', [ArrearsController::class, 'issue'])->name('arrears.issue');
    Route::middleware('permission:arrears.view')->get('keuangan/tunggakan/surat', [ArrearsController::class, 'letters'])->name('arrears.letters');
    Route::middleware('permission:finance_reports.view')->get('keuangan/laporan', [FinanceReportController::class, 'index'])->name('finance-reports.index');
    Route::middleware(['permission:finance_reports.view', 'throttle:10,1'])->get('keuangan/laporan/ekspor', [FinanceReportController::class, 'export'])->name('finance-reports.export');
    Route::middleware('permission:parent_portal.view')->get('anak-saya/tagihan', [ParentInvoiceController::class, 'index'])->name('parent.invoices');
    Route::middleware(['permission:parent_portal.view', 'throttle:10,1'])->post('anak-saya/tagihan/{invoice}/bayar', [ParentInvoiceController::class, 'store'])->name('parent.invoices.pay');
    Route::middleware(['permission:parent_portal.view', 'throttle:10,1'])->post('anak-saya/tagihan/{invoice}/bayar-online', [OnlinePaymentController::class, 'store'])->name('parent.invoices.pay-online');

    Route::middleware('permission:users.view')->get('users', [UserController::class, 'index'])->name('users.index');
    Route::middleware('permission:users.create')->post('users', [UserController::class, 'store'])->name('users.store');
    Route::middleware('permission:users.update')->put('users/{user}', [UserController::class, 'update'])->name('users.update');
    Route::middleware('permission:users.delete')->delete('users/{user}', [UserController::class, 'destroy'])->name('users.destroy');

    Route::middleware('permission:login_cards.view')->get('kartu-login', [LoginCardController::class, 'index'])->name('login-cards.index');
    Route::middleware('permission:login_cards.view')->get('kartu-login/cetak', [LoginCardController::class, 'print'])->name('login-cards.print');
    Route::middleware('permission:login_cards.view')->get('kartu-login/csv', [LoginCardController::class, 'csv'])->name('login-cards.csv');
    Route::middleware(['permission:users.update', 'throttle:30,1'])->post('kartu-login/{user}/reset', [LoginCardController::class, 'resetPassword'])->name('login-cards.reset');

    Route::middleware('permission:settings.view')->get('settings/school', [SchoolSettingController::class, 'edit'])->name('school.edit');
    Route::middleware('permission:settings.update')->put('settings/school', [SchoolSettingController::class, 'update'])->name('school.update');
    Route::middleware('permission:settings.update')->post('settings/school/letterhead', [SchoolSettingController::class, 'uploadLetterhead'])->name('school.letterhead.upload');
    Route::middleware('permission:settings.view')->get('settings/website', [SchoolSettingController::class, 'website'])->name('website.edit');
    Route::middleware('permission:settings.update')->put('settings/website', [SchoolSettingController::class, 'updateWebsite'])->name('website.update');
    Route::middleware('permission:settings.view')->get('settings/website-media', [SchoolSettingController::class, 'media'])->name('website.media');
    Route::middleware('permission:settings.update')->put('settings/website-media', [SchoolSettingController::class, 'updateMedia'])->name('website.media.update');
    Route::middleware('permission:settings.view')->get('settings/pmb', [SchoolSettingController::class, 'pmb'])->name('settings.pmb');
    Route::middleware('permission:settings.update')->put('settings/pmb', [SchoolSettingController::class, 'updatePmb'])->name('settings.pmb.update');
    Route::middleware('permission:settings.update')->post('settings/pmb/brochure', [SchoolSettingController::class, 'updatePmbBrochure'])->name('settings.pmb.brochure.update');
    Route::middleware('permission:settings.update')->post('settings/pmb/major-photo', [SchoolSettingController::class, 'updatePmbMajorPhoto'])->name('settings.pmb.major-photo.update');

    Route::middleware('permission:settings.view')->get('settings/berita', [NewsController::class, 'index'])->name('settings.berita.index');
    Route::middleware('permission:settings.view')->get('settings/berita/{news}/preview', [NewsController::class, 'preview'])->name('settings.berita.preview');
    Route::middleware('permission:settings.update')->post('settings/berita', [NewsController::class, 'store'])->name('settings.berita.store');
    Route::middleware('permission:settings.update')->put('settings/berita/{news}', [NewsController::class, 'update'])->name('settings.berita.update');
    Route::middleware('permission:settings.update')->delete('settings/berita/{news}', [NewsController::class, 'destroy'])->name('settings.berita.destroy');

    Route::middleware('permission:schedules.view')->get('schedules', [ScheduleController::class, 'index'])->name('schedules.index');
    Route::middleware('permission:schedules.create')->post('schedules', [ScheduleController::class, 'store'])->name('schedules.store');
    Route::middleware('permission:schedules.update')->put('schedules/{schedule}', [ScheduleController::class, 'update'])->name('schedules.update');
    Route::middleware('permission:schedules.delete')->delete('schedules/{schedule}', [ScheduleController::class, 'destroy'])->name('schedules.destroy');

    Route::middleware('permission:attendances.view')->get('attendances', [AttendanceController::class, 'index'])->name('attendances.index');
    Route::middleware('permission:attendances.create')->post('attendances', [AttendanceController::class, 'store'])->name('attendances.store');
    Route::middleware('permission:attendances.delete')->delete('attendances/{attendance}', [AttendanceController::class, 'destroy'])->name('attendances.destroy');

    Route::middleware('permission:materials.view')->get('materials', [MaterialController::class, 'index'])->name('materials.index');
    Route::middleware('permission:materials.create')->post('materials', [MaterialController::class, 'store'])->name('materials.store');
    Route::middleware('permission:materials.update')->put('materials/{material}', [MaterialController::class, 'update'])->name('materials.update');
    Route::middleware('permission:materials.delete')->delete('materials/{material}', [MaterialController::class, 'destroy'])->name('materials.destroy');

    Route::middleware('permission:assignments.view')->get('assignments', [AssignmentController::class, 'index'])->name('assignments.index');
    Route::middleware('permission:assignments.create')->post('assignments', [AssignmentController::class, 'store'])->name('assignments.store');
    Route::middleware('permission:assignments.update')->put('assignments/{assignment}', [AssignmentController::class, 'update'])->name('assignments.update');
    Route::middleware('permission:assignments.delete')->delete('assignments/{assignment}', [AssignmentController::class, 'destroy'])->name('assignments.destroy');
    Route::middleware('permission:submissions.view')->get('assignments/{assignment}/submissions', [AssignmentController::class, 'submissions'])->name('assignments.submissions');

    Route::middleware('permission:materials.view')->group(function () {
        Route::get('belajar', [LearningController::class, 'index'])->name('learn.index');
        Route::get('belajar/tugas', [LearningController::class, 'tasks'])->name('learn.tasks');
        Route::get('belajar/materi', [LearningController::class, 'materials'])->name('learn.materials');
    });

    // Pusat dokumen (P2)
    Route::middleware('permission:documents.view')->group(function () {
        Route::get('dokumen', [DocumentController::class, 'index'])->name('documents.index');
        Route::get('dokumen/{document}/lihat', [DocumentController::class, 'preview'])->name('documents.preview');
        Route::get('dokumen/{document}/unduh', [DocumentController::class, 'download'])->name('documents.download');
    });
    Route::middleware(['permission:documents.manage', 'throttle:20,1'])->group(function () {
        Route::post('dokumen', [DocumentController::class, 'store'])->name('documents.store');
        Route::put('dokumen/{document}', [DocumentController::class, 'update'])->name('documents.update');
        Route::delete('dokumen/{document}', [DocumentController::class, 'destroy'])->name('documents.destroy');
    });

    // Sarpras (P2): ruang, inventaris, laporan kerusakan
    Route::middleware('permission:facilities.view')->group(function () {
        Route::get('sarpras/ruang', [RoomController::class, 'index'])->name('rooms.index');
        Route::get('sarpras/inventaris', [InventoryController::class, 'index'])->name('inventories.index');
    });
    Route::middleware(['permission:facilities.manage', 'throttle:60,1'])->group(function () {
        Route::post('sarpras/ruang', [RoomController::class, 'store'])->name('rooms.store');
        Route::put('sarpras/ruang/{room}', [RoomController::class, 'update'])->name('rooms.update');
        Route::delete('sarpras/ruang/{room}', [RoomController::class, 'destroy'])->name('rooms.destroy');
        Route::post('sarpras/inventaris', [InventoryController::class, 'store'])->name('inventories.store');
        Route::put('sarpras/inventaris/{inventory}', [InventoryController::class, 'update'])->name('inventories.update');
        Route::delete('sarpras/inventaris/{inventory}', [InventoryController::class, 'destroy'])->name('inventories.destroy');
        Route::put('sarpras/kerusakan/{damageReport}', [DamageReportController::class, 'update'])->name('damage-reports.update');
    });
    Route::middleware('permission:damage_reports.create')->group(function () {
        Route::get('sarpras/kerusakan', [DamageReportController::class, 'index'])->name('damage-reports.index');
        Route::middleware('throttle:10,1')->post('sarpras/kerusakan', [DamageReportController::class, 'store'])->name('damage-reports.store');
        Route::delete('sarpras/kerusakan/{damageReport}', [DamageReportController::class, 'destroy'])->name('damage-reports.destroy');
    });

    // BKK (P2): mitra industri, PKL, alumni
    Route::middleware('permission:bkk.view')->group(function () {
        Route::get('bkk/mitra', [IndustryPartnerController::class, 'index'])->name('industry-partners.index');
        Route::get('bkk/pkl', [InternshipController::class, 'index'])->name('internships.index');
        Route::get('bkk/alumni', [AlumniController::class, 'index'])->name('alumni.index');
    });
    Route::middleware(['permission:bkk.manage', 'throttle:60,1'])->group(function () {
        Route::post('bkk/mitra', [IndustryPartnerController::class, 'store'])->name('industry-partners.store');
        Route::put('bkk/mitra/{partner}', [IndustryPartnerController::class, 'update'])->name('industry-partners.update');
        Route::delete('bkk/mitra/{partner}', [IndustryPartnerController::class, 'destroy'])->name('industry-partners.destroy');
        Route::post('bkk/pkl', [InternshipController::class, 'store'])->name('internships.store');
        Route::put('bkk/pkl/{internship}', [InternshipController::class, 'update'])->name('internships.update');
        Route::delete('bkk/pkl/{internship}', [InternshipController::class, 'destroy'])->name('internships.destroy');
        Route::post('bkk/alumni', [AlumniController::class, 'store'])->name('alumni.store');
        Route::post('bkk/alumni/tarik', [AlumniController::class, 'sync'])->name('alumni.sync');
        Route::put('bkk/alumni/{alumnus}', [AlumniController::class, 'update'])->name('alumni.update');
        Route::delete('bkk/alumni/{alumnus}', [AlumniController::class, 'destroy'])->name('alumni.destroy');
    });

    // Inventaris alat lab per jurusan (kajur) + pengajuan kebutuhan lab
    Route::middleware('permission:lab_inventory.view')->group(function () {
        Route::get('lab/alat', [LabItemController::class, 'index'])->name('lab.items.index');
        Route::get('lab/alat/{item}', [LabItemController::class, 'show'])->whereNumber('item')->name('lab.items.show');
        Route::get('lab/alat/{item}/label', [LabItemController::class, 'labels'])->whereNumber('item')->name('lab.items.labels');
        Route::get('lab/u/{code}', [LabItemController::class, 'scan'])->where('code', '[A-Za-z0-9\-]+')->name('lab.units.scan');
        Route::get('lab/pengajuan', [LabRequestController::class, 'index'])->name('lab.requests.index');
        Route::get('lab/pengajuan/ekspor', [LabRequestController::class, 'export'])->name('lab.requests.export');
    });
    Route::middleware(['permission:lab_inventory.manage', 'throttle:60,1'])->group(function () {
        Route::post('lab/alat', [LabItemController::class, 'store'])->name('lab.items.store');
        Route::put('lab/alat/{item}', [LabItemController::class, 'update'])->name('lab.items.update');
        Route::delete('lab/alat/{item}', [LabItemController::class, 'destroy'])->name('lab.items.destroy');
        Route::post('lab/alat/{item}/terima', [LabItemController::class, 'receive'])->name('lab.items.receive');
        Route::put('lab/unit/{unit}', [LabItemController::class, 'updateUnit'])->name('lab.units.update');
        Route::delete('lab/unit/{unit}', [LabItemController::class, 'destroyUnit'])->name('lab.units.destroy');
        Route::post('lab/pengajuan', [LabRequestController::class, 'store'])->name('lab.requests.store');
        Route::delete('lab/pengajuan/{labRequest}', [LabRequestController::class, 'destroy'])->name('lab.requests.destroy');
    });
    // Keputusan dicek di controller: setuju/tolak butuh lab_requests.decide, "terpenuhi" boleh oleh pengelola lab.
    Route::middleware(['permission:lab_inventory.view', 'throttle:60,1'])->post('lab/pengajuan/{labRequest}/status', [LabRequestController::class, 'decide'])->name('lab.requests.decide');

    // Perpustakaan: katalog, absen digital & buku tamu, peminjaman
    Route::middleware('permission:library.view')->group(function () {
        Route::get('perpustakaan/buku', [LibraryBookController::class, 'index'])->name('library.books.index');
        Route::get('perpustakaan/pengunjung', [LibraryVisitController::class, 'index'])->name('library.visits.index');
        Route::get('perpustakaan/pengunjung/ekspor', [LibraryVisitController::class, 'export'])->name('library.visits.export');
        Route::get('perpustakaan/peminjaman', [LibraryLoanController::class, 'index'])->name('library.loans.index');
    });
    Route::middleware('permission:library.manage')->get('perpustakaan/absen', [LibraryVisitController::class, 'checkInPage'])->name('library.check-in');
    // Absen digital dipindai beruntun di meja perpustakaan, jadi batasnya lebih longgar.
    Route::middleware(['permission:library.manage', 'throttle:240,1'])->post('perpustakaan/absen', [LibraryVisitController::class, 'checkIn'])->name('library.check-in.store');
    Route::middleware(['permission:library.manage', 'throttle:60,1'])->group(function () {
        Route::post('perpustakaan/buku', [LibraryBookController::class, 'store'])->name('library.books.store');
        Route::put('perpustakaan/buku/{book}', [LibraryBookController::class, 'update'])->name('library.books.update');
        Route::delete('perpustakaan/buku/{book}', [LibraryBookController::class, 'destroy'])->name('library.books.destroy');
        Route::post('perpustakaan/pengunjung', [LibraryVisitController::class, 'store'])->name('library.visits.store');
        Route::delete('perpustakaan/pengunjung/{visit}', [LibraryVisitController::class, 'destroy'])->name('library.visits.destroy');
        Route::post('perpustakaan/peminjaman', [LibraryLoanController::class, 'store'])->name('library.loans.store');
        Route::post('perpustakaan/peminjaman/{loan}/kembali', [LibraryLoanController::class, 'returnBook'])->name('library.loans.return');
        Route::post('perpustakaan/peminjaman/{loan}/perpanjang', [LibraryLoanController::class, 'extend'])->name('library.loans.extend');
        Route::delete('perpustakaan/peminjaman/{loan}', [LibraryLoanController::class, 'destroy'])->name('library.loans.destroy');
    });

    // Kesiswaan (Waka Kesiswaan): rekap, ekskul & OSIS, prestasi, beasiswa/PIP
    Route::middleware('permission:student_affairs.view')->group(function () {
        Route::get('kesiswaan', [StudentAffairsController::class, 'index'])->name('student-affairs.index');
        Route::get('kesiswaan/prestasi', [StudentAchievementController::class, 'index'])->name('student-affairs.achievements.index');
        Route::get('kesiswaan/prestasi/ekspor', [StudentAchievementController::class, 'export'])->name('student-affairs.achievements.export');
        Route::get('kesiswaan/beasiswa', [ScholarshipController::class, 'index'])->name('student-affairs.scholarships.index');
        Route::get('kesiswaan/beasiswa/ekspor', [ScholarshipController::class, 'export'])->name('student-affairs.scholarships.export');
    });
    Route::middleware('permission:extracurriculars.view')->group(function () {
        Route::get('kesiswaan/ekskul', [ExtracurricularController::class, 'index'])->name('student-affairs.extracurriculars.index');
        Route::get('kesiswaan/ekskul/{extracurricular}', [ExtracurricularController::class, 'show'])->name('student-affairs.extracurriculars.show');
    });
    Route::middleware(['permission:extracurriculars.assess', 'throttle:60,1'])->group(function () {
        Route::post('kesiswaan/anggota-ekskul', [ExtracurricularController::class, 'storeMember'])->name('student-affairs.extracurriculars.members.store');
        Route::put('kesiswaan/anggota-ekskul/{member}', [ExtracurricularController::class, 'updateMember'])->name('student-affairs.extracurriculars.members.update');
        Route::delete('kesiswaan/anggota-ekskul/{member}', [ExtracurricularController::class, 'destroyMember'])->name('student-affairs.extracurriculars.members.destroy');
    });
    Route::middleware(['permission:student_affairs.manage', 'throttle:60,1'])->group(function () {
        Route::post('kesiswaan/ekskul', [ExtracurricularController::class, 'store'])->name('student-affairs.extracurriculars.store');
        Route::put('kesiswaan/ekskul/{extracurricular}', [ExtracurricularController::class, 'update'])->name('student-affairs.extracurriculars.update');
        Route::delete('kesiswaan/ekskul/{extracurricular}', [ExtracurricularController::class, 'destroy'])->name('student-affairs.extracurriculars.destroy');
        Route::post('kesiswaan/prestasi', [StudentAchievementController::class, 'store'])->name('student-affairs.achievements.store');
        Route::put('kesiswaan/prestasi/{achievement}', [StudentAchievementController::class, 'update'])->name('student-affairs.achievements.update');
        Route::delete('kesiswaan/prestasi/{achievement}', [StudentAchievementController::class, 'destroy'])->name('student-affairs.achievements.destroy');
        Route::post('kesiswaan/beasiswa', [ScholarshipController::class, 'store'])->name('student-affairs.scholarships.store');
        Route::put('kesiswaan/beasiswa/{scholarship}', [ScholarshipController::class, 'update'])->name('student-affairs.scholarships.update');
        Route::delete('kesiswaan/beasiswa/{scholarship}', [ScholarshipController::class, 'destroy'])->name('student-affairs.scholarships.destroy');
    });

    // Kuis daring (AK-04)
    Route::middleware('permission:quizzes.view')->group(function () {
        Route::get('kuis', [QuizController::class, 'index'])->name('quizzes.index');
        Route::get('kuis/{quiz}', [QuizController::class, 'show'])->name('quizzes.show');
    });
    Route::middleware('permission:quizzes.manage')->group(function () {
        Route::post('kuis', [QuizController::class, 'store'])->name('quizzes.store');
        Route::put('kuis/{quiz}', [QuizController::class, 'update'])->name('quizzes.update');
        Route::delete('kuis/{quiz}', [QuizController::class, 'destroy'])->name('quizzes.destroy');
        Route::post('kuis/{quiz}/terbit', [QuizController::class, 'publish'])->name('quizzes.publish');
        Route::post('kuis/{quiz}/soal', [QuizController::class, 'storeQuestion'])->name('quizzes.questions.store');
        Route::put('kuis/soal/{question}', [QuizController::class, 'updateQuestion'])->name('quizzes.questions.update');
        Route::delete('kuis/soal/{question}', [QuizController::class, 'destroyQuestion'])->name('quizzes.questions.destroy');
        Route::put('kuis/jawaban/{answer}', [QuizController::class, 'review'])->name('quizzes.answers.review');
        Route::post('kuis/{quiz}/kirim-nilai', [QuizController::class, 'pushGrades'])->name('quizzes.grades');
    });
    Route::middleware('permission:quizzes.take')->group(function () {
        Route::get('belajar/kuis', [StudentQuizController::class, 'index'])->name('learn.quizzes.index');
        Route::post('belajar/kuis/{quiz}/mulai', [StudentQuizController::class, 'start'])->middleware('throttle:10,1')->name('learn.quizzes.start');
        Route::get('belajar/kuis/{quiz}', [StudentQuizController::class, 'take'])->name('learn.quizzes.take');
        Route::put('belajar/kuis/{quiz}/jawaban', [StudentQuizController::class, 'save'])->middleware('throttle:60,1')->name('learn.quizzes.save');
        Route::post('belajar/kuis/{quiz}/kumpul', [StudentQuizController::class, 'submit'])->middleware('throttle:10,1')->name('learn.quizzes.submit');
    });

    Route::middleware('permission:submissions.create')->post('submissions', [SubmissionController::class, 'store'])->name('submissions.store');
    Route::middleware('permission:submissions.update')->put('submissions/{submission}', [SubmissionController::class, 'update'])->name('submissions.update');

    Route::middleware('permission:grades.view')->get('grades', [GradeController::class, 'index'])->name('grades.index');
    Route::middleware('permission:grades.create')->post('grades', [GradeController::class, 'store'])->name('grades.store');

    Route::middleware('permission:journals.view')->get('journals', [TeachingJournalController::class, 'index'])->name('journals.index');
    Route::middleware('permission:journals.create')->post('journals', [TeachingJournalController::class, 'store'])->name('journals.store');
    Route::middleware('permission:journals.update')->put('journals/{journal}', [TeachingJournalController::class, 'update'])->name('journals.update');
    Route::middleware('permission:journals.delete')->delete('journals/{journal}', [TeachingJournalController::class, 'destroy'])->name('journals.destroy');

    Route::middleware('permission:logs.view')->get('logs', [ActivityLogController::class, 'index'])->name('logs.index');

    Route::middleware('permission:letters.view')->get('letters', [SchoolLetterController::class, 'index'])->name('letters.index');
    Route::middleware('permission:letter_templates.view')->get('letters/format', [LetterTemplateController::class, 'index'])->name('letters.templates');
    Route::middleware('permission:letter_templates.create')->post('letters/format', [LetterTemplateController::class, 'store'])->name('letters.templates.store');
    Route::middleware('permission:letter_templates.update')->put('letters/format/{template}', [LetterTemplateController::class, 'update'])->name('letters.templates.update');
    Route::middleware('permission:letter_templates.delete')->delete('letters/format/{template}', [LetterTemplateController::class, 'destroy'])->name('letters.templates.destroy');
    // Pusat surat TU: kode surat, pengaturan TTD/stempel digital, dan buku agenda.
    Route::middleware('permission:letter_templates.view')->get('letters/kode', [LetterCodeController::class, 'index'])->name('letters.codes');
    Route::middleware('permission:letter_templates.create')->post('letters/kode', [LetterCodeController::class, 'store'])->name('letters.codes.store');
    Route::middleware('permission:letter_templates.update')->put('letters/kode/{code}', [LetterCodeController::class, 'update'])->name('letters.codes.update');
    Route::middleware('permission:letter_templates.delete')->delete('letters/kode/{code}', [LetterCodeController::class, 'destroy'])->name('letters.codes.destroy');
    Route::middleware('permission:letter_templates.update')->group(function () {
        Route::get('letters/pengaturan', [LetterSettingController::class, 'edit'])->name('letters.settings');
        Route::put('letters/pengaturan', [LetterSettingController::class, 'update'])->name('letters.settings.update');
        Route::post('letters/pengaturan/kop', [LetterSettingController::class, 'uploadLetterhead'])->middleware('throttle:20,1')->name('letters.settings.letterhead');
        Route::delete('letters/pengaturan/kop', [LetterSettingController::class, 'removeLetterhead'])->name('letters.settings.letterhead.remove');
        Route::post('letters/pengaturan/{kind}', [LetterSettingController::class, 'upload'])->whereIn('kind', ['ttd', 'stempel'])->middleware('throttle:20,1')->name('letters.settings.upload');
        Route::delete('letters/pengaturan/{kind}', [LetterSettingController::class, 'remove'])->whereIn('kind', ['ttd', 'stempel'])->name('letters.settings.remove');
        Route::get('letters/pengaturan/{kind}/gambar', [LetterSettingController::class, 'asset'])->whereIn('kind', ['ttd', 'stempel'])->name('letters.settings.asset');
    });
    Route::middleware('permission:letters.view')->get('letters/ekspor', [SchoolLetterController::class, 'export'])->name('letters.export');
    Route::middleware('permission:letters.view')->get('letters/{letter}/tanda-tangan/{kind}', [SchoolLetterController::class, 'signatureImage'])->whereIn('kind', ['ttd', 'stempel'])->name('letters.signature-image');
    Route::middleware('permission:letters.create')->get('letters/buat', [SchoolLetterController::class, 'compose'])->name('letters.digital.create');
    Route::middleware(['permission:letters.create', 'throttle:60,1'])->get('letters/siswa', [SchoolLetterController::class, 'studentLookup'])->name('letters.student-lookup');
    Route::middleware('permission:letters.create')->post('letters/buat', [SchoolLetterController::class, 'storeDigital'])->name('letters.digital.store');
    Route::middleware('permission:letters.view')->get('letters/{letter}/cetak', [SchoolLetterController::class, 'printDigital'])->name('letters.digital.print');
    Route::middleware('permission:letters.update')->post('letters/{letter}/terbit', [SchoolLetterController::class, 'markIssued'])->name('letters.digital.issue');
    Route::middleware('permission:letters.create')->post('letters', [SchoolLetterController::class, 'store'])->name('letters.store');
    Route::middleware('permission:letters.update')->put('letters/{letter}', [SchoolLetterController::class, 'update'])->name('letters.update');
    Route::middleware('permission:letters.delete')->delete('letters/{letter}', [SchoolLetterController::class, 'destroy'])->name('letters.destroy');
    Route::middleware('permission:letters.view')->get('letters/{letter}/lampiran', [SchoolLetterController::class, 'attachment'])->name('letters.attachment');

    Route::middleware('permission:messages.view')->get('messages', [MessageController::class, 'index'])->name('messages.index');
    Route::middleware('permission:messages.create')->post('messages', [MessageController::class, 'store'])->name('messages.store');
    Route::post('messages/{message}/read', [MessageController::class, 'read'])->name('messages.read');
    Route::middleware('permission:messages.delete')->delete('messages/{message}', [MessageController::class, 'destroy'])->name('messages.destroy');

    Route::middleware('permission:announcements.view')->get('announcements', [AnnouncementController::class, 'index'])->name('announcements.index');
    Route::middleware('permission:announcements.create')->post('announcements', [AnnouncementController::class, 'store'])->name('announcements.store');
    Route::middleware('permission:announcements.update')->put('announcements/{announcement}', [AnnouncementController::class, 'update'])->name('announcements.update');
    Route::middleware('permission:announcements.delete')->delete('announcements/{announcement}', [AnnouncementController::class, 'destroy'])->name('announcements.destroy');

    Route::middleware('permission:pmb.view')->get('pmb-admin', [PmbAdminController::class, 'index'])->name('pmb.admin.index');
    Route::middleware('permission:pmb.view')->get('pmb-admin/{application}', [PmbAdminController::class, 'show'])->name('pmb.admin.show');
    Route::middleware('permission:pmb.view')->get('pmb-admin/{application}/dokumen/{type}', [PmbAdminController::class, 'document'])->name('pmb.admin.document');
    Route::middleware('permission:pmb.assign')->patch('pmb-admin/{application}/assignment', [PmbAdminController::class, 'assign'])->name('pmb.admin.assign');
    Route::middleware('permission:pmb.update')->patch('pmb-admin/{application}/review', [PmbAdminController::class, 'review'])->name('pmb.admin.review');
    Route::middleware('permission:pmb.delete')->delete('pmb-admin/{application}', [PmbAdminController::class, 'destroy'])->name('pmb.admin.destroy');
    Route::middleware(['permission:pmb.convert', 'throttle:20,1'])->post('pmb-admin/{application}/jadikan-siswa', [PmbAdminController::class, 'convert'])->name('pmb.admin.convert');

    Route::middleware('permission:users.view')->get('guardians', [GuardianController::class, 'index'])->name('guardians.index');
    Route::middleware('permission:users.create')->post('guardians', [GuardianController::class, 'store'])->name('guardians.store');
    Route::middleware('permission:users.update')->put('guardians/{guardian}', [GuardianController::class, 'update'])->name('guardians.update');
    Route::middleware('permission:users.delete')->delete('guardians/{guardian}', [GuardianController::class, 'destroy'])->name('guardians.destroy');

    Route::get('notifications', [NotificationController::class, 'index'])->name('notifications.index');
    Route::post('notifications/read-all', [NotificationController::class, 'readAll'])->name('notifications.readAll');
    Route::post('notifications/{notification}/read', [NotificationController::class, 'read'])->name('notifications.read');
    Route::get('notifications/{notification}/open', [NotificationController::class, 'open'])->name('notifications.open');
});

require __DIR__.'/settings.php';
