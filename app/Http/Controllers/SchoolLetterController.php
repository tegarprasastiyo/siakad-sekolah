<?php

namespace App\Http\Controllers;

use App\Models\AcademicYear;
use App\Models\DisciplinaryRecord;
use App\Models\LetterTemplate;
use App\Models\SchoolLetter;
use App\Models\SchoolSetting;
use App\Models\ServiceRequest;
use App\Models\Student;
use App\Models\Teacher;
use App\Services\ActivityLogger;
use App\Support\StudentCareScope;
use App\Support\TataUsahaScope;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SchoolLetterController extends Controller
{
    private const REQUIRED_FREE_TOKENS = [
        'hari_tanggal', 'waktu', 'tempat', 'keperluan', 'pelanggaran',
        'isi_perjanjian', 'sanksi', 'isi_pernyataan', 'jam_kembali',
    ];

    public function index(Request $request): Response
    {
        $user = $request->user();
        $query = TataUsahaScope::letters(
            SchoolLetter::query()->with('creator:id,name'),
            $user,
        )->latest('letter_date')->latest('id');
        $search = trim((string) $request->query('search', ''));
        $type = (string) $request->query('type', '');
        $status = (string) $request->query('status', '');

        if ($search !== '') {
            $query->where(fn ($q) => $q
                ->where('agenda_number', 'like', "%{$search}%")
                ->orWhere('letter_number', 'like', "%{$search}%")
                ->orWhere('counterparty', 'like', "%{$search}%")
                ->orWhere('subject', 'like', "%{$search}%"));
        }
        if (in_array($type, ['masuk', 'keluar'], true)) {
            $query->where('type', $type);
        }
        if (in_array($status, ['baru', 'diproses', 'selesai', 'draft', 'terkirim'], true)) {
            $query->where('status', $status);
        }

        return Inertia::render('letters/index', [
            'letters' => $query->paginate(15)->withQueryString()->through(fn (SchoolLetter $letter) => [
                ...$letter->toArray(),
                'attachment_url' => $letter->attachment_path ? route('letters.attachment', $letter) : null,
            ]),
            'filters' => compact('search', 'type', 'status'),
            'summary' => [
                'masuk' => TataUsahaScope::letters(SchoolLetter::query(), $user)->where('type', 'masuk')->count(),
                'keluar' => TataUsahaScope::letters(SchoolLetter::query(), $user)->where('type', 'keluar')->count(),
                'perlu_tindak_lanjut' => TataUsahaScope::letters(SchoolLetter::query(), $user)
                    ->where('type', 'masuk')->whereIn('status', ['baru', 'diproses'])->count(),
            ],
            'can' => [
                'create' => $request->user()->hasPermissionTo('letters.create'),
                'update' => $request->user()->hasPermissionTo('letters.update'),
                'delete' => $request->user()->hasPermissionTo('letters.delete'),
            ],
        ]);
    }

    public function compose(Request $request): Response
    {
        $setting = SchoolSetting::current();
        $serviceRequest = null;
        if ($request->filled('layanan') && $request->user()->hasPermissionTo('service_requests.process')) {
            $serviceRequest = ServiceRequest::with('student.schoolClass:id,name')
                ->whereKey((int) $request->query('layanan'))
                ->whereIn('status', ['diajukan', 'diproses'])
                ->whereNull('school_letter_id')
                ->first();
        }
        $requestStudent = $serviceRequest?->student;
        $templates = LetterTemplate::query()->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'code', 'name', 'description', 'subject_template', 'body_template'])
            ->when($request->query('kategori') === 'bk', fn ($all) => $all->filter(fn (LetterTemplate $template) => str_starts_with($template->code, 'bk_'))->values());
        $bkPrefill = $serviceRequest === null ? $this->bkPrefill($request, $templates) : null;
        $requestStudent ??= $bkPrefill['student'] ?? null;
        $headmaster = $setting->headmaster
            ? Teacher::query()->where('name', $setting->headmaster)->first()
            : null;
        // YEAR() hanya ada di MySQL; SQLite (tes) memakai strftime.
        $yearSql = SchoolLetter::query()->getConnection()->getDriverName() === 'sqlite' ? "strftime('%Y', letter_date)" : 'YEAR(letter_date)';

        return Inertia::render('letters/compose', [
            'templates' => $templates,
            'sequence_counts' => SchoolLetter::query()->where('type', 'keluar')->whereNotNull('template_key')->selectRaw("{$yearSql} as year, COUNT(*) as total")->groupByRaw($yearSql)->pluck('total', 'year'),
            'students' => $requestStudent ? [[
                'id' => $requestStudent->id,
                'name' => $requestStudent->name,
                'nis' => $requestStudent->nis,
                'class_name' => $requestStudent->schoolClass?->name,
            ]] : [],
            'prefill' => $serviceRequest ? [
                'service_request_id' => $serviceRequest->id,
                'template_code' => ServiceRequest::LETTER_TEMPLATES[$serviceRequest->type] ?? null,
                'student_id' => (string) $serviceRequest->student_id,
                'purpose' => $serviceRequest->purpose,
            ] : ($bkPrefill ? $bkPrefill['prefill'] : null),
            'school' => [
                'name' => $setting->school_name,
                'npsn' => $setting->npsn,
                'address' => $setting->address,
                'city' => $setting->city,
                'logo_url' => $setting->logo_path ? '/storage/'.$setting->logo_path : null,
                'letterhead_image_url' => $setting->letterhead_image_url,
                'letterhead_name' => $setting->letterhead_name,
                'letterhead_address' => $setting->letterhead_address,
                'letterhead_legal' => $setting->letterhead_legal,
                'headmaster' => $setting->headmaster,
                'headmaster_nuptk' => $headmaster?->nuptk,
                'active_year' => AcademicYear::query()->active()->orderByDesc('start_date')->value('name'),
            ],
        ]);
    }

    public function studentLookup(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));
        if (strlen($search) < 2) {
            return response()->json([]);
        }

        $students = Student::query()
            ->active()
            ->where(fn ($query) => $query
                ->where('name', 'like', "%{$search}%")
                ->orWhere('nis', 'like', "%{$search}%"))
            ->with('schoolClass:id,name,major_id')
            ->orderBy('name')
            ->limit(30)
            ->get(['id', 'class_id', 'nis', 'name'])
            ->map(fn (Student $student) => [
                'id' => $student->id,
                'name' => $student->name,
                'nis' => $student->nis,
                'class_name' => $student->schoolClass?->name,
            ])->values();

        return response()->json($students);
    }

    public function printDigital(Request $request, SchoolLetter $letter): Response
    {
        TataUsahaScope::assertLetter($request->user(), $letter);
        abort_unless($letter->template_key && is_array($letter->letter_data), 404);

        return Inertia::render('letters/print', self::printProps($letter));
    }

    /**
     * Data cetak surat digital; surat yang sudah terbit membawa tautan verifikasi bertanda tangan (LS-04).
     *
     * @return array<string, mixed>
     */
    public static function printProps(SchoolLetter $letter, ?string $backUrl = null): array
    {
        abort_unless($letter->template_key && is_array($letter->letter_data), 404);
        $setting = SchoolSetting::current();

        return [
            'backUrl' => $backUrl,
            'verify_url' => $letter->status === 'terkirim'
                ? URL::signedRoute('letters.verify', ['letter' => $letter->id])
                : null,
            'letter' => [
                'id' => $letter->id,
                'number' => $letter->letter_number,
                'date' => $letter->letter_date->format('Y-m-d'),
                'status' => $letter->status,
                ...$letter->letter_data,
            ],
            'school' => [
                'name' => $setting->school_name,
                'npsn' => $setting->npsn,
                'address' => $setting->address,
                'city' => $setting->city,
                'logo_url' => $setting->logo_path ? '/storage/'.$setting->logo_path : null,
                'letterhead_image_url' => $setting->letterhead_image_url,
                'letterhead_name' => $setting->letterhead_name,
                'letterhead_address' => $setting->letterhead_address,
                'letterhead_legal' => $setting->letterhead_legal,
            ],
        ];
    }

    /** Halaman publik dari QR surat: hanya nomor, tanggal, perihal, dan status terbit. */
    public function verify(SchoolLetter $letter): Response
    {
        return Inertia::render('letters/verify', [
            'school' => SchoolSetting::current()->school_name,
            'valid' => $letter->status === 'terkirim' && $letter->template_key !== null,
            'letter' => $letter->status === 'terkirim' ? [
                'number' => $letter->letter_number,
                'date' => $letter->letter_date?->toDateString(),
                'subject' => $letter->subject,
            ] : null,
        ]);
    }

    public function markIssued(Request $request, SchoolLetter $letter): RedirectResponse
    {
        TataUsahaScope::assertLetter($request->user(), $letter);
        abort_unless($letter->template_key, 404);
        $letter->update(['status' => 'terkirim', 'received_sent_date' => $letter->letter_date]);
        ActivityLogger::log('update', "Menandai surat {$letter->letter_number} telah diterbitkan", $letter, 'letters');

        return back()->with('success', 'Surat ditandai sudah diterbitkan.');
    }

    public function storeDigital(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'template_code' => ['required', 'string', Rule::exists('letter_templates', 'code')->where('is_active', true)],
            'student_id' => ['nullable', 'integer', 'exists:students,id'],
            'guardian_id' => ['nullable', 'integer', 'exists:guardians,id'],
            'letter_date' => ['required', 'date'],
            'paper_size' => ['required', Rule::in(['legal', 'a4'])],
            'numbering_mode' => ['required', Rule::in(['automatic', 'manual'])],
            'classification_code' => ['required', 'string', Rule::in(['400.3.5.01', '400.3.5.02', '400.3.5.03', '400.3.5.06', '400.3.5.08', '400.3.5.09', '400.3.5.10', '400.3.5.12', '400.3.5.15', '400.3.11.1', '400.3.11.2', '400.3.11.3'])],
            'unit_code' => ['required', 'string', 'max:80'],
            'manual_number' => ['nullable', 'required_if:numbering_mode,manual', 'string', 'max:100', Rule::unique('school_letters', 'letter_number')],
            'purpose' => ['nullable', 'string', 'max:500'],
            'signer_name' => ['required', 'string', 'max:255'],
            'signer_title' => ['required', 'string', 'max:150'],
            'values' => ['nullable', 'array'],
            'values.*' => ['nullable', 'string', 'max:2000'],
            'service_request_id' => ['nullable', 'integer', 'exists:service_requests,id'],
        ]);
        if (! empty($data['service_request_id']) && ! $request->user()->hasPermissionTo('service_requests.process')) {
            abort(403);
        }
        if (! empty($data['service_request_id'])) {
            $linked = ServiceRequest::find($data['service_request_id']);
            if ($linked === null || ! $linked->isOpen() || $linked->school_letter_id !== null || (int) ($data['student_id'] ?? 0) !== $linked->student_id) {
                throw ValidationException::withMessages(['student_id' => 'Surat untuk pengajuan layanan harus memakai siswa pemohon, dan pengajuan masih terbuka.']);
            }
        }

        $template = LetterTemplate::query()->where('code', $data['template_code'])->where('is_active', true)->firstOrFail();
        preg_match_all('/{{\s*([a-zA-Z0-9_]+)\s*}}/', $template->subject_template.' '.$template->body_template, $matches);
        $tokens = array_values(array_unique($matches[1]));
        $studentFields = ['nama_siswa', 'nis', 'nisn', 'jenis_kelamin', 'tempat_lahir', 'tanggal_lahir', 'kelas', 'program_keahlian', 'alamat_siswa', 'nama_wali', 'alamat_wali'];
        $requiresStudent = array_intersect($tokens, $studentFields) !== [];
        if ($requiresStudent && empty($data['student_id'])) {
            throw ValidationException::withMessages(['student_id' => 'Pilih siswa untuk format surat ini.']);
        }
        $student = $requiresStudent
            ? Student::query()->active()->with(['schoolClass.major', 'schoolClass.academicYear', 'guardians'])->findOrFail($data['student_id'])
            : null;
        $guardian = $student && isset($data['guardian_id'])
            ? $student->guardians->firstWhere('id', (int) $data['guardian_id'])
            : $student?->guardians->first();
        if ($student && isset($data['guardian_id']) && $guardian === null) {
            throw ValidationException::withMessages(['guardian_id' => 'Orang tua/wali tersebut tidak terhubung dengan siswa yang dipilih.']);
        }
        $setting = SchoolSetting::current();
        $studentYear = $student?->schoolClass?->academicYear?->name ?? AcademicYear::query()->active()->orderByDesc('start_date')->value('name');
        $values = [
            'nama_siswa' => $student?->name ?? '', 'nis' => $student?->nis ?? '', 'nisn' => $student?->nisn ?? '',
            'jenis_kelamin' => $student ? ($student->gender === 'P' ? 'Perempuan' : 'Laki-laki') : '',
            'tempat_lahir' => $student?->birth_place ?? '', 'tanggal_lahir' => $student?->birth_date?->format('d/m/Y') ?? '',
            'kelas' => $student?->schoolClass?->name ?? '', 'program_keahlian' => $student?->schoolClass?->major?->name ?? '',
            'alamat_siswa' => $student?->address ?? '', 'nama_wali' => $guardian?->name ?? '', 'alamat_wali' => $guardian?->address ?? '',
            'nama_sekolah' => $setting->school_name, 'tahun_pelajaran' => $studentYear ?? '',
            'keperluan' => $data['purpose'] ?? '', 'hari_tanggal' => '', 'waktu' => '', 'tempat' => '',
            'nama_petugas' => '', 'jabatan_petugas' => '', 'uraian_tugas' => '',
            'pelanggaran' => '', 'isi_perjanjian' => '', 'sanksi' => '', 'isi_pernyataan' => '', 'jam_kembali' => '',
            'nama_penandatangan' => $data['signer_name'], 'jabatan_penandatangan' => $data['signer_title'],
            'tanggal_surat' => Carbon::parse($data['letter_date'])->format('d/m/Y'),
        ];
        foreach (($data['values'] ?? []) as $key => $value) {
            if (array_key_exists($key, $values)) {
                $values[$key] = trim((string) $value);
            }
        }
        // Isian bebas pada format BK wajib diisi: surat perjanjian/pernyataan tanpa isi tidak sah.
        $missing = array_filter(
            array_intersect($tokens, self::REQUIRED_FREE_TOKENS),
            fn (string $token) => ($token === 'keperluan' ? trim((string) ($data['purpose'] ?? '')) : $values[$token]) === '',
        );
        if (str_starts_with($template->code, 'bk_') && $missing !== []) {
            throw ValidationException::withMessages(array_combine(
                array_map(fn (string $token) => $token === 'keperluan' ? 'purpose' : "values.{$token}", $missing),
                array_map(fn () => 'Wajib diisi.', $missing),
            ));
        }
        $render = fn (string $text) => preg_replace_callback('/{{\s*([a-zA-Z0-9_]+)\s*}}/', fn ($match) => $values[$match[1]] ?? '', $text);
        $subject = $render($template->subject_template);
        $body = $render($template->body_template);
        $numberingSequence = null;
        if ($data['numbering_mode'] === 'manual') {
            $number = trim($data['manual_number']);
        } else {
            $numberingSequence = SchoolLetter::query()->where('type', 'keluar')->whereNotNull('template_key')->whereYear('letter_date', Carbon::parse($data['letter_date'])->year)->count() + 1;
            do {
                $number = sprintf('%03d / %s / %s / %s / %s', $numberingSequence++, $data['classification_code'], trim($data['unit_code']), $this->romanMonth((int) Carbon::parse($data['letter_date'])->format('n')), Carbon::parse($data['letter_date'])->format('Y'));
            } while (SchoolLetter::query()->where('letter_number', $number)->exists());
            $numberingSequence--;
        }

        $year = $studentYear
            ?? ((int) Carbon::parse($data['letter_date'])->format('Y')).'/'.((int) Carbon::parse($data['letter_date'])->format('Y') + 1);

        $letter = SchoolLetter::create([
            'type' => 'keluar',
            'template_key' => $template->code,
            'letter_number' => $number,
            'letter_date' => $data['letter_date'],
            'counterparty' => $student?->name ?? ($values['nama_petugas'] ?: 'Umum'),
            'subject' => $subject,
            'status' => 'draft',
            'created_by' => $request->user()->id,
            'letter_data' => [
                'school_name' => $setting->school_name,
                'template_name' => $template->name,
                'template_key' => $template->code,
                'paper_size' => $data['paper_size'],
                'rendered_subject' => $subject,
                'rendered_body' => $body,
                'numbering' => [
                    'mode' => $data['numbering_mode'],
                    'classification_code' => $data['classification_code'],
                    'unit_code' => trim($data['unit_code']),
                    'sequence' => $numberingSequence,
                ],
                'school_npsn' => $setting->npsn,
                'school_address' => $setting->address,
                'school_city' => $setting->city,
                'school_logo_url' => $setting->logo_path ? '/storage/'.$setting->logo_path : null,
                'letterhead_name' => $setting->letterhead_name,
                'letterhead_address' => $setting->letterhead_address,
                'letterhead_legal' => $setting->letterhead_legal,
                'student' => $student && ($template->code === 'keterangan_aktif' || str_starts_with($template->code, 'bk_')) ? [
                    'name' => $student->name,
                    'nis' => $student->nis,
                    'nisn' => $student->nisn,
                    'gender' => $student->gender === 'P' ? 'Perempuan' : 'Laki-laki',
                    'birth_place' => $student->birth_place,
                    'birth_date' => $student->birth_date?->format('Y-m-d'),
                    'class_name' => $student->schoolClass?->name,
                    'major_name' => $student->schoolClass?->major?->name,
                    'address' => $student->address,
                ] : null,
                'guardian' => ($guardian || $values['nama_wali'] || $values['alamat_wali']) ? [
                    'name' => $values['nama_wali'] ?: $guardian?->name,
                    'relation' => $guardian?->pivot?->relation,
                    'address' => $values['alamat_wali'] ?: $guardian?->address,
                ] : null,
                'academic_year' => $year,
                'purpose' => $data['purpose'],
                'signer_name' => $data['signer_name'],
                'signer_title' => $data['signer_title'],
                'signer_nuptk' => $setting->headmaster === $data['signer_name']
                    ? Teacher::query()->where('name', $data['signer_name'])->value('nuptk')
                    : null,
            ],
        ]);

        ActivityLogger::log('create', "Membuat {$template->name} ({$number})", $letter, 'letters');

        if (! empty($data['service_request_id'])) {
            try {
                ServiceRequestController::attachLetter((int) $data['service_request_id'], $letter, $student?->id, $request->user());
            } catch (ValidationException $e) {
                // Pengajuan berubah di antara pemeriksaan awal dan penautan: jangan tinggalkan surat yatim.
                $letter->delete();
                throw $e;
            }
        }

        return redirect()->route('letters.digital.print', $letter);
    }

    /**
     * Isian awal dari halaman BK: ?templat=bk_...&siswa=ID[&pelanggaran=ID catatan kedisiplinan].
     *
     * @param  Collection<int, LetterTemplate>  $templates
     * @return array{student: Student|null, prefill: array<string, mixed>}|null
     */
    private function bkPrefill(Request $request, Collection $templates): ?array
    {
        $code = (string) $request->query('templat', '');
        if (! str_starts_with($code, 'bk_') || ! $templates->contains('code', $code)) {
            return null;
        }

        $user = $request->user();
        $studentId = (string) $request->query('siswa', '');
        $student = ctype_digit($studentId)
            ? Student::query()->active()->with('schoolClass:id,name')->find((int) $studentId)
            : null;

        $values = [];
        $recordId = (string) $request->query('pelanggaran', '');
        if ($student !== null && ctype_digit($recordId) && $user->hasPermissionTo('discipline.view')) {
            StudentCareScope::assert(StudentCareScope::disciplineStudentIds($user), $student->id);
            $record = DisciplinaryRecord::with('violationType:id,name')->where('student_id', $student->id)->find((int) $recordId);
            if ($record !== null) {
                $values['pelanggaran'] = ($record->violationType?->name ?? 'Pelanggaran tata tertib')
                    .' pada '.$record->occurred_on->locale('id')->translatedFormat('j F Y')
                    .($record->description ? ': '.$record->description : '');
            }
        }

        $isCounselor = $user->hasRole('bk');

        return [
            'student' => $student,
            'prefill' => [
                'service_request_id' => null,
                'template_code' => $code,
                'student_id' => $student ? (string) $student->id : '',
                'purpose' => $code === 'bk_panggilan' ? 'pembinaan dan konsultasi mengenai ananda' : '',
                'values' => $values,
                'signer_name' => $isCounselor ? $user->name : null,
                'signer_title' => $isCounselor ? 'Guru Bimbingan dan Konseling' : null,
            ],
        ];
    }

    private function romanMonth(int $month): string
    {
        return [1 => 'I', 2 => 'II', 3 => 'III', 4 => 'IV', 5 => 'V', 6 => 'VI', 7 => 'VII', 8 => 'VIII', 9 => 'IX', 10 => 'X', 11 => 'XI', 12 => 'XII'][$month] ?? 'I';
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        $data['created_by'] = $request->user()->id;
        $this->storeAttachment($request, $data);
        $letter = SchoolLetter::create($data);
        ActivityLogger::log('create', "Mencatat surat {$letter->type}: {$letter->subject}", $letter, 'letters');

        return back()->with('success', 'Surat berhasil dicatat.');
    }

    public function update(Request $request, SchoolLetter $letter): RedirectResponse
    {
        TataUsahaScope::assertLetter($request->user(), $letter);
        $data = $this->validated($request);
        $this->storeAttachment($request, $data, $letter);
        if ($request->boolean('remove_attachment') && ! $request->hasFile('attachment')) {
            Storage::disk('local')->delete($letter->attachment_path);
            $data['attachment_path'] = null;
            $data['attachment_name'] = null;
        }
        $letter->update($data);
        ActivityLogger::log('update', "Memperbarui surat {$letter->type}: {$letter->subject}", $letter, 'letters');

        return back()->with('success', 'Data surat berhasil diperbarui.');
    }

    public function destroy(Request $request, SchoolLetter $letter): RedirectResponse
    {
        TataUsahaScope::assertLetter($request->user(), $letter);
        Storage::disk('local')->delete($letter->attachment_path);
        $letter->delete();
        ActivityLogger::log('delete', 'Menghapus data surat', null, 'letters');

        return back()->with('success', 'Data surat berhasil dihapus.');
    }

    public function attachment(Request $request, SchoolLetter $letter): StreamedResponse
    {
        TataUsahaScope::assertLetter($request->user(), $letter);
        abort_if(! $letter->attachment_path || ! Storage::disk('local')->exists($letter->attachment_path), 404);

        return Storage::disk('local')->download($letter->attachment_path, $letter->attachment_name ?? basename($letter->attachment_path));
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'type' => ['required', Rule::in(['masuk', 'keluar'])],
            'agenda_number' => ['nullable', 'string', 'max:50'],
            'letter_number' => ['nullable', 'string', 'max:100'],
            'letter_date' => ['required', 'date'],
            'received_sent_date' => ['nullable', 'date'],
            'counterparty' => ['required', 'string', 'max:255'],
            'subject' => ['required', 'string', 'max:255'],
            'status' => ['required', Rule::in(['baru', 'diproses', 'selesai', 'draft', 'terkirim'])],
            'notes' => ['nullable', 'string', 'max:5000'],
            'attachment' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:10240'],
            'remove_attachment' => ['nullable', 'boolean'],
        ]);
    }

    private function storeAttachment(Request $request, array &$data, ?SchoolLetter $letter = null): void
    {
        if (! $request->hasFile('attachment')) {
            unset($data['attachment'], $data['remove_attachment']);

            return;
        }

        if ($letter?->attachment_path) {
            Storage::disk('local')->delete($letter->attachment_path);
        }
        $file = $request->file('attachment');
        $data['attachment_path'] = $file->store('school-letters', 'local');
        $data['attachment_name'] = $file->getClientOriginalName();
        unset($data['attachment'], $data['remove_attachment']);
    }
}
