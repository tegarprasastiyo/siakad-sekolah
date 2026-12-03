<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\Major;
use App\Models\PmbApplication;
use App\Models\SchoolSetting;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PmbController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('pmb/index', [
            'majors' => Major::orderBy('name')
                ->get(['id', 'code', 'name', 'description', 'pmb_image_path'])
                ->map(fn (Major $major): array => [
                    'id' => $major->id,
                    'code' => $major->code,
                    'name' => $major->name,
                    'description' => $major->description,
                    'pmb_image_url' => $major->pmb_image_path
                        ? Storage::disk('public')->url($major->pmb_image_path)
                        : null,
                ]),
            'activeYear' => AcademicYear::active()->first(['id', 'name']),
            'pmbInfo' => $this->pmbInfo(),
        ]);
    }

    public function brochure(): Response|StreamedResponse
    {
        $brochurePath = SchoolSetting::current()->pmb_brochure_path;
        if ($brochurePath && Storage::disk('public')->exists($brochurePath)) {
            $extension = strtolower(pathinfo($brochurePath, PATHINFO_EXTENSION));

            return Storage::disk('public')->response(
                $brochurePath,
                'brosur-pmb.'.$extension,
                [],
                'inline',
            );
        }

        return Inertia::render('pmb/brosur', [
            'majors' => Major::orderBy('name')->get(['id', 'code', 'name', 'description']),
            'activeYear' => AcademicYear::active()->first(['id', 'name']),
            'pmbInfo' => $this->pmbInfo(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        abort_unless($this->registrationOpen(), 403, 'Pendaftaran PMB sedang ditutup.');

        if ($request->filled('website')) {
            return redirect()->route('pmb.landing');
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'gender' => ['required', Rule::in(['L', 'P'])],
            'nisn' => ['nullable', 'string', 'max:30', 'unique:pmb_applications,nisn'],
            'birth_place' => ['required', 'string', 'max:100'],
            'birth_date' => ['required', 'date', 'before:today'],
            'phone' => ['required', 'string', 'max:30'],
            'address' => ['required', 'string', 'max:500'],
            'previous_school' => ['nullable', 'string', 'max:255'],
            'major_id' => ['required', 'exists:majors,id'],
            'guardian_name' => ['required', 'string', 'max:255'],
            'guardian_phone' => ['required', 'string', 'max:30'],
            'guardian_relation' => ['required', Rule::in(['ortu', 'wali'])],
            'photo' => ['required', 'image', 'max:2048'],
            'kk' => ['required', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'],
            'akta' => ['required', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'],
            'rapor' => ['required', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'],
        ]);

        $application = DB::transaction(function () use ($data, $request): PmbApplication {
            $attributes = Arr::except($data, ['photo', 'kk', 'akta', 'rapor']);

            return PmbApplication::create([
                ...$attributes,
                'registration_number' => PmbApplication::generateRegistrationNumber(),
                'academic_year_id' => AcademicYear::active()->value('id'),
                'photo_path' => $request->file('photo')->store('pmb', PmbApplication::DOCUMENT_DISK),
                'kk_path' => $request->file('kk')->store('pmb', PmbApplication::DOCUMENT_DISK),
                'akta_path' => $request->file('akta')->store('pmb', PmbApplication::DOCUMENT_DISK),
                'rapor_path' => $request->file('rapor')->store('pmb', PmbApplication::DOCUMENT_DISK),
                'submitted_at' => now(),
            ]);
        });

        ActivityLogger::log(
            'create',
            "Menerima pendaftaran PMB {$application->registration_number} atas nama {$application->name}",
            $application,
            'pmb',
        );

        return redirect()
            ->route('pmb.success')
            ->with('registration_number', $application->registration_number);
    }

    public function status(): Response
    {
        return Inertia::render('pmb/status', [
            'result' => null,
            'query' => ['registration_number' => ''],
            'error' => null,
        ]);
    }

    public function check(Request $request): Response
    {
        $data = $request->validate([
            'registration_number' => ['required', 'string', 'max:30'],
            'phone' => ['required', 'string', 'max:30'],
        ]);

        $application = PmbApplication::with(['major:id,code,name'])
            ->where('registration_number', $data['registration_number'])
            ->where('phone', $data['phone'])
            ->first();

        return Inertia::render('pmb/status', [
            'result' => $application === null ? null : [
                'registration_number' => $application->registration_number,
                'name' => $application->name,
                'major' => $application->major,
                'status' => $application->status,
                'review_note' => $application->review_note,
                'submitted_at' => $application->submitted_at,
                'reviewed_at' => $application->reviewed_at,
                'proof_url' => $application->proofUrl(),
            ],
            'query' => ['registration_number' => $data['registration_number']],
            'error' => $application === null
                ? 'Data pendaftaran tidak ditemukan. Periksa kembali nomor pendaftaran dan nomor HP yang didaftarkan.'
                : null,
        ]);
    }

    public function success(Request $request): RedirectResponse|Response
    {
        $number = (string) $request->session()->get('registration_number', '');

        $application = $number !== ''
            ? PmbApplication::with('major:id,code,name')->where('registration_number', $number)->first()
            : null;

        if ($application === null) {
            return redirect()->route('pmb.landing');
        }

        return Inertia::render('pmb/terima', [
            'application' => [
                'registration_number' => $application->registration_number,
                'name' => $application->name,
                'major' => $application->major,
            ],
            'proof_url' => $application->proofUrl(),
        ]);
    }

    public function verify(PmbApplication $application): Response
    {
        $application->load('major:id,code,name');

        return Inertia::render('pmb/verifikasi', [
            'application' => [
                'registration_number' => $application->registration_number,
                'name' => $application->name,
                'gender' => $application->gender,
                'major' => $application->major,
                'status' => $application->status,
                'submitted_at' => $application->submitted_at,
                'reviewed_at' => $application->reviewed_at,
            ],
            'proof_url' => $application->proofUrl(),
        ]);
    }

    /** @return array<string, mixed> */
    private function pmbInfo(): array
    {
        $setting = SchoolSetting::current();

        return [
            'openDate' => $setting->pmb_open_date?->format('Y-m-d'),
            'closeDate' => $setting->pmb_close_date?->format('Y-m-d'),
            'quota' => $setting->pmb_quota,
            'fee' => $setting->pmb_fee,
            'requirements' => $setting->pmb_requirements ?? [],
            'contactName' => $setting->pmb_contact_name,
            'contactPhone' => $setting->pmb_contact_phone ?: $setting->phone,
            'contactEmail' => $setting->pmb_contact_email ?: $setting->email,
            'isOpen' => $this->registrationOpen(),
        ];
    }

    private function registrationOpen(): bool
    {
        $setting = SchoolSetting::current();
        $today = now()->startOfDay();

        $withinDates = ($setting->pmb_open_date === null || $today->greaterThanOrEqualTo($setting->pmb_open_date->startOfDay()))
            && ($setting->pmb_close_date === null || $today->lessThanOrEqualTo($setting->pmb_close_date->startOfDay()));
        $quotaQuery = PmbApplication::query()->whereIn('status', ['pending', 'diterima']);
        $activeYearId = AcademicYear::active()->value('id');
        if ($activeYearId !== null) {
            $quotaQuery->where('academic_year_id', $activeYearId);
        } else {
            $quotaQuery->whereYear('submitted_at', now()->year);
        }
        $underQuota = $setting->pmb_quota === null || $quotaQuery->count() < $setting->pmb_quota;

        return $withinDates && $underQuota;
    }
}
