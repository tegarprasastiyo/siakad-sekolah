<?php

namespace App\Http\Controllers;

use App\Models\SchoolLetter;
use App\Models\ServiceRequest;
use App\Models\Student;
use App\Models\User;
use App\Notifications\PortalNotice;
use App\Services\ActivityLogger;
use App\Support\GuardianScope;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * LS-01..03: murid/orang tua mengajukan layanan; TU memproses dengan Surat Digital;
 * pemohon dikabari setiap perubahan status dan bisa mengunduh surat yang sudah terbit.
 */
class ServiceRequestController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $students = $this->ownStudents($user);

        $requests = ServiceRequest::with(['student:id,name', 'letter:id,status'])
            ->whereIn('student_id', $students->pluck('id'))
            ->latest()
            ->limit(50)
            ->get()
            ->map(fn (ServiceRequest $item) => $this->present($item, forRequester: true));

        return Inertia::render('services/index', [
            'students' => $students->map(fn (Student $student) => ['value' => (string) $student->id, 'label' => $student->name])->values(),
            'types' => collect(ServiceRequest::TYPES)->map(fn (string $label, string $value) => ['value' => $value, 'label' => $label])->values(),
            'requests' => $requests,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'student_id' => ['required', 'integer'],
            'type' => ['required', Rule::in(array_keys(ServiceRequest::TYPES))],
            'purpose' => ['required', 'string', 'max:500'],
            'details' => ['nullable', 'string', 'max:2000'],
        ]);

        abort_unless($this->ownStudents($user)->contains('id', (int) $data['student_id']), 403);

        $duplicate = ServiceRequest::where('student_id', $data['student_id'])
            ->where('type', $data['type'])
            ->whereIn('status', ['diajukan', 'diproses'])
            ->exists();

        if ($duplicate) {
            throw ValidationException::withMessages(['type' => 'Masih ada pengajuan jenis ini yang belum selesai.']);
        }

        $item = ServiceRequest::create([...$data, 'requested_by' => $user->id]);
        ActivityLogger::log('create', 'Mengajukan '.ServiceRequest::TYPES[$item->type], $item, 'service_requests');

        $staff = User::whereHas('roles', fn ($query) => $query->where('name', 'tata_usaha'))->get();
        if ($staff->isNotEmpty()) {
            Notification::send($staff, new PortalNotice(
                'Pengajuan layanan baru',
                ServiceRequest::TYPES[$item->type].' untuk '.$item->student?->name.'.',
                '/layanan/kelola',
                mail: false,
                category: 'layanan',
            ));
        }

        return redirect()->back()->with('success', 'Pengajuan terkirim. Anda akan dikabari setiap ada perubahan status.');
    }

    public function manage(Request $request): Response
    {
        $status = (string) $request->query('status', 'diajukan');
        $status = array_key_exists($status, ServiceRequest::STATUS_LABELS) ? $status : 'diajukan';

        $requests = ServiceRequest::with(['student:id,name,nis,class_id', 'student.schoolClass:id,name', 'requester:id,name', 'handler:id,name', 'letter:id,letter_number,status'])
            ->where('status', $status)
            ->orderBy($status === 'diajukan' ? 'created_at' : 'updated_at', $status === 'diajukan' ? 'asc' : 'desc')
            ->paginate(25)
            ->withQueryString()
            ->through(fn (ServiceRequest $item) => $this->present($item, forRequester: false));

        return Inertia::render('services/manage', [
            'requests' => $requests,
            'status' => $status,
            'counts' => collect(ServiceRequest::STATUS_LABELS)->keys()
                ->mapWithKeys(fn (string $key) => [$key => ServiceRequest::where('status', $key)->count()]),
        ]);
    }

    public function process(Request $request, ServiceRequest $serviceRequest): RedirectResponse
    {
        abort_unless($serviceRequest->status === 'diajukan', 409);

        $serviceRequest->forceFill(['status' => 'diproses', 'handled_by' => $request->user()->id, 'processed_at' => now()])->save();
        $this->notifyRequester($serviceRequest, 'sedang diproses tata usaha.');
        ActivityLogger::log('update', 'Memproses layanan #'.$serviceRequest->id, $serviceRequest, 'service_requests');

        return redirect()->back()->with('success', 'Pengajuan ditandai diproses.');
    }

    public function reject(Request $request, ServiceRequest $serviceRequest): RedirectResponse
    {
        abort_unless($serviceRequest->isOpen(), 409);
        $data = $request->validate(['reason' => ['required', 'string', 'max:500']]);

        $serviceRequest->forceFill([
            'status' => 'ditolak',
            'response_note' => $data['reason'],
            'handled_by' => $request->user()->id,
            'completed_at' => now(),
        ])->save();
        $this->notifyRequester($serviceRequest, 'ditolak: '.$data['reason']);
        ActivityLogger::log('update', 'Menolak layanan #'.$serviceRequest->id, $serviceRequest, 'service_requests');

        return redirect()->back()->with('success', 'Pengajuan ditolak.');
    }

    public function complete(Request $request, ServiceRequest $serviceRequest): RedirectResponse
    {
        abort_unless($serviceRequest->isOpen(), 409);
        $data = $request->validate(['note' => ['nullable', 'string', 'max:500']]);

        if ($serviceRequest->school_letter_id !== null && $serviceRequest->letter?->status !== 'terkirim') {
            throw ValidationException::withMessages(['note' => 'Terbitkan surat yang tertaut terlebih dahulu dari halaman cetak surat.']);
        }

        $serviceRequest->forceFill([
            'status' => 'selesai',
            'response_note' => $data['note'] ?? null,
            'handled_by' => $request->user()->id,
            'completed_at' => now(),
        ])->save();
        $this->notifyRequester($serviceRequest, $serviceRequest->school_letter_id ? 'selesai. Surat bisa diunduh dari menu Layanan.' : 'selesai.');
        ActivityLogger::log('update', 'Menyelesaikan layanan #'.$serviceRequest->id, $serviceRequest, 'service_requests');

        return redirect()->back()->with('success', 'Pengajuan selesai.');
    }

    /** Pemohon mengunduh surat yang sudah terbit untuk pengajuannya. */
    public function letter(Request $request, ServiceRequest $serviceRequest): Response
    {
        abort_unless($this->ownStudents($request->user())->contains('id', $serviceRequest->student_id), 403);
        $letter = $serviceRequest->letter;
        abort_unless($serviceRequest->status === 'selesai' && $letter !== null && $letter->status === 'terkirim', 404);

        return Inertia::render('letters/print', SchoolLetterController::printProps($letter, '/layanan'));
    }

    /**
     * Dipanggil SchoolLetterController::storeDigital saat surat dibuat dari sebuah pengajuan.
     */
    public static function attachLetter(int $serviceRequestId, SchoolLetter $letter, ?int $studentId, User $user): void
    {
        DB::transaction(function () use ($serviceRequestId, $letter, $studentId, $user) {
            $item = ServiceRequest::whereKey($serviceRequestId)->lockForUpdate()->first();

            if ($item === null || ! $item->isOpen() || ($studentId !== null && $item->student_id !== $studentId)) {
                throw ValidationException::withMessages(['service_request_id' => 'Pengajuan layanan tidak cocok dengan siswa pada surat atau sudah ditutup.']);
            }

            $item->forceFill([
                'school_letter_id' => $letter->id,
                'status' => 'diproses',
                'handled_by' => $user->id,
                'processed_at' => $item->processed_at ?? now(),
            ])->save();
        });
    }

    /** @return Collection<int, Student> */
    private function ownStudents(?User $user)
    {
        abort_if($user === null, 403);

        $students = GuardianScope::children($user)->toBase();

        if ($user->student !== null) {
            $students->push($user->student);
        }

        return $students->unique('id')->values();
    }

    /** @return array<string, mixed> */
    private function present(ServiceRequest $item, bool $forRequester): array
    {
        $downloadable = $item->status === 'selesai' && $item->letter?->status === 'terkirim';

        return [
            'id' => $item->id,
            'type' => $item->type,
            'type_label' => ServiceRequest::TYPES[$item->type] ?? $item->type,
            'purpose' => $item->purpose,
            'details' => $item->details,
            'status' => $item->status,
            'status_label' => ServiceRequest::STATUS_LABELS[$item->status] ?? $item->status,
            'response_note' => $item->response_note,
            'student' => $item->student?->only(['id', 'name', 'nis']),
            'class_name' => $item->student?->schoolClass?->name,
            'requester' => $forRequester ? null : $item->requester?->name,
            'handler' => $forRequester ? null : $item->handler?->name,
            'created_at' => $item->created_at?->toDateTimeString(),
            'letter' => $item->letter ? [
                'id' => $item->letter->id,
                'number' => $forRequester ? null : $item->letter->letter_number,
                'status' => $item->letter->status,
            ] : null,
            'compose_url' => ! $forRequester && $item->isOpen() && $item->school_letter_id === null && isset(ServiceRequest::LETTER_TEMPLATES[$item->type])
                ? '/letters/buat?layanan='.$item->id
                : null,
            'download_url' => $forRequester && $downloadable ? '/layanan/'.$item->id.'/surat' : null,
        ];
    }

    private function notifyRequester(ServiceRequest $item, string $message): void
    {
        $student = $item->student()->with(['user', 'guardians.user'])->first();
        $users = collect([$item->requester, $student?->user])
            ->merge($student?->guardians->pluck('user') ?? [])
            ->filter()
            ->unique('id');

        if ($users->isNotEmpty()) {
            Notification::send($users, new PortalNotice(
                ServiceRequest::TYPES[$item->type].' '.ServiceRequest::STATUS_LABELS[$item->status],
                ServiceRequest::TYPES[$item->type].' untuk '.$student?->name.' '.$message,
                '/layanan',
                category: 'layanan',
            ));
        }
    }
}
