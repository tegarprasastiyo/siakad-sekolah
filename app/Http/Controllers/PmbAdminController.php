<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\Major;
use App\Models\PmbApplication;
use App\Models\SchoolClass;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Services\PmbConverter;
use App\Support\TataUsahaScope;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PmbAdminController extends Controller
{
    public function index(Request $request): Response
    {
        $query = TataUsahaScope::pmbApplications(
            PmbApplication::query()->with('major:id,code,name'),
            $request->user(),
        )->latest('submitted_at');

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where(fn ($q) => $q
                ->where('name', 'like', "%{$search}%")
                ->orWhere('registration_number', 'like', "%{$search}%")
                ->orWhere('phone', 'like', "%{$search}%")
                ->orWhere('nisn', 'like', "%{$search}%"));
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        if ($majorId = $request->query('major_id')) {
            $query->where('major_id', $majorId);
        }

        $applications = $query->paginate(15)->withQueryString();

        $applications->through(
            fn (PmbApplication $application) => $application
                ->setAttribute('proof_url', $application->proofUrl()),
        );

        return Inertia::render('pmb/admin', [
            'applications' => $applications,
            'filters' => [
                'search' => $search,
                'status' => $status ?? '',
                'major_id' => $majorId ?? '',
            ],
            'majors' => Major::orderBy('name')->get(['id', 'code', 'name']),
        ]);
    }

    public function show(Request $request, PmbApplication $application): Response
    {
        TataUsahaScope::assertPmbApplication($request->user(), $application);
        $application->load(['major:id,code,name', 'reviewer:id,name', 'assignee:id,name', 'academicYear:id,name', 'student:id,name,nis,class_id', 'student.schoolClass:id,name']);
        $canConvert = $request->user()->hasPermissionTo('pmb.convert') && $application->status === 'diterima' && $application->student_id === null;
        $canAssign = $request->user()->hasPermissionTo('pmb.assign');
        $activeYearId = AcademicYear::active()->orderByDesc('start_date')->value('id');

        $documents = [];

        foreach (array_keys(PmbApplication::DOCUMENT_COLUMNS) as $type) {
            $documents[$type] = $application->documentPath($type) !== null
                ? route('pmb.admin.document', [$application, $type])
                : null;
        }

        return Inertia::render('pmb/admin-detail', [
            'application' => $application,
            'documents' => $documents,
            'proof_url' => $application->proofUrl(),
            'assignees' => $canAssign
                ? User::query()->whereHas('roles', fn ($roles) => $roles->where('name', 'tata_usaha'))
                    ->orderBy('name')->get(['id', 'name'])
                : [],
            'conversion' => [
                'student' => $application->student ? [
                    'id' => $application->student->id,
                    'name' => $application->student->name,
                    'nis' => $application->student->nis,
                    'class_name' => $application->student->schoolClass?->name,
                ] : null,
                'converted_at' => $application->converted_at?->toDateTimeString(),
                // Kelas jurusan pilihan pendaftar didahulukan.
                'classOptions' => $canConvert
                    ? SchoolClass::orderByRaw('CASE WHEN major_id = ? THEN 0 ELSE 1 END', [$application->major_id])->orderBy('name')->get(['id', 'name'])
                        ->map(fn (SchoolClass $class) => ['value' => (string) $class->id, 'label' => $class->name])
                    : [],
            ],
            'can' => [
                'convert' => $canConvert,
                'assign' => $canAssign
                    && $activeYearId !== null
                    && (int) $application->academic_year_id === (int) $activeYearId
                    && $application->status === 'pending'
                    && $application->reviewed_by === null,
                'review' => $request->user()->hasPermissionTo('pmb.update'),
                'delete' => $request->user()->hasPermissionTo('pmb.delete'),
            ],
        ]);
    }

    public function assign(Request $request, PmbApplication $application): RedirectResponse
    {
        $activeYearId = AcademicYear::active()->orderByDesc('start_date')->value('id');
        abort_unless(
            $activeYearId !== null
                && (int) $application->academic_year_id === (int) $activeYearId
                && $application->status === 'pending'
                && $application->reviewed_by === null,
            404,
        );

        $data = $request->validate([
            'assigned_to' => ['nullable', 'integer', 'exists:users,id'],
        ]);
        $assignee = null;
        if (! empty($data['assigned_to'])) {
            $assignee = User::query()
                ->whereKey($data['assigned_to'])
                ->whereHas('roles', fn ($roles) => $roles->where('name', 'tata_usaha'))
                ->first();

            if ($assignee === null) {
                throw ValidationException::withMessages([
                    'assigned_to' => 'Pilih akun yang memiliki peran Tata Usaha.',
                ]);
            }
        }

        $application->update(['assigned_to' => $assignee?->id]);
        ActivityLogger::log(
            'update',
            $assignee === null
                ? "Membatalkan penugasan PMB {$application->registration_number}"
                : "Menugaskan PMB {$application->registration_number} kepada {$assignee->name}",
            $application,
            'pmb',
        );

        return back()->with('success', 'Penugasan PMB diperbarui.');
    }

    public function document(Request $request, PmbApplication $application, string $type): StreamedResponse
    {
        TataUsahaScope::assertPmbApplication($request->user(), $application);
        $path = $application->documentPath($type);

        abort_if($path === null, 404);
        abort_unless(Storage::disk(PmbApplication::DOCUMENT_DISK)->exists($path), 404);

        return Storage::disk(PmbApplication::DOCUMENT_DISK)->response($path);
    }

    public function review(Request $request, PmbApplication $application): RedirectResponse
    {
        TataUsahaScope::assertPmbApplication($request->user(), $application);

        if ($application->student_id !== null) {
            return redirect()->back()->with('error', 'Pendaftar sudah dijadikan siswa; status tidak bisa diubah lagi.');
        }
        $data = $request->validate([
            'status' => ['required', Rule::in(['pending', 'diterima', 'ditolak'])],
            'review_note' => ['nullable', 'required_if:status,ditolak', 'string', 'max:1000'],
        ]);

        $application->update([
            'status' => $data['status'],
            'review_note' => $data['review_note'] ?? null,
            'reviewed_by' => Auth::id(),
            'reviewed_at' => now(),
        ]);

        ActivityLogger::log(
            'update',
            "Meninjau pendaftaran PMB {$application->registration_number} menjadi status {$application->status}",
            $application,
            'pmb',
        );

        return redirect()->back()->with('success', "Status {$application->registration_number} diperbarui menjadi {$application->status}.");
    }

    /** PMB-01: pendaftar diterima menjadi siswa + akun murid + akun orang tua. */
    public function convert(Request $request, PmbApplication $application, PmbConverter $converter): RedirectResponse
    {
        $data = $request->validate([
            'nis' => ['required', 'string', 'max:30', 'unique:students,nis'],
            'class_id' => ['required', 'integer', 'exists:classes,id'],
        ]);

        $student = $converter->convert($application, trim($data['nis']), (int) $data['class_id']);

        ActivityLogger::log('create', "Menjadikan pendaftar {$application->registration_number} sebagai siswa {$student->name} (NIS {$student->nis})", $student, 'pmb');

        return redirect()->back()->with('success', "{$student->name} kini terdaftar sebagai siswa. Kartu login murid dan orang tua bisa dicetak dari menu Kartu Login.");
    }

    public function destroy(Request $request, PmbApplication $application): RedirectResponse
    {
        TataUsahaScope::assertPmbApplication($request->user(), $application);

        if ($application->student_id !== null) {
            return redirect()->back()->with('error', 'Pendaftar sudah dijadikan siswa; data pendaftaran disimpan sebagai riwayat.');
        }
        foreach ($application->documentPaths() as $path) {
            Storage::disk(PmbApplication::DOCUMENT_DISK)->delete($path);
        }

        $application->delete();

        ActivityLogger::log(
            'delete',
            "Menghapus pendaftaran PMB {$application->registration_number} atas nama {$application->name}",
            null,
            'pmb',
        );

        return redirect()->route('pmb.admin.index')->with('success', 'Data pendaftaran dihapus.');
    }
}
