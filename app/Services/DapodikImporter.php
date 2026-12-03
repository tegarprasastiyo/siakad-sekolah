<?php

namespace App\Services;

use App\Enums\StudyGroupType;
use App\Models\AcademicYear;
use App\Models\StudyGroup;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\TeachingAssignment;
use App\Support\SpreadsheetValues;
use App\Support\XlsxReader;
use Illuminate\Support\Facades\DB;

/**
 * Impor "Rekap Pembelajaran" hasil unduhan Dapodik (.xlsx).
 * Berfungsi tanpa ekstensi zip: membaca central directory ZIP (deflate) secara manual.
 */
class DapodikImporter
{
    private const HEADER_MAP = [
        'Jenis Rombel' => 'jenis_rombel',
        'Tingkat' => 'tingkat',
        'Nama Rombel' => 'nama_rombel',
        'Kurikulum' => 'kurikulum',
        'Program/Kompetensi Keahlian' => 'program_keahlian',
        'Nama PTK' => 'nama_ptk',
        'NUPTK' => 'nuptk',
        'PTK Induk' => 'ptk_induk',
        'Kepegawaian' => 'kepegawaian',
        'Nama Matpel' => 'nama_matpel',
        'Kode Matpel' => 'kode_matpel',
        'JJM' => 'jjm',
        'Jml Siswa' => 'jml_siswa',
        'Tgl SK Mengajar' => 'tgl_sk',
        'SK Mengajar' => 'sk_mengajar',
        'Status di Kurikulum' => 'status_kurikulum',
    ];

    /**
     * @return array{rombel_created: int, rombel_updated: int, subject_created: int, teacher_created: int, assignment_created: int, assignment_updated: int, skipped: int}
     */
    public function import(string $xlsxBinary): array
    {
        $rows = $this->parse($xlsxBinary);

        if (count($rows) === 0) {
            return [
                'rombel_created' => 0,
                'rombel_updated' => 0,
                'subject_created' => 0,
                'teacher_created' => 0,
                'assignment_created' => 0,
                'assignment_updated' => 0,
                'skipped' => 0,
            ];
        }

        return DB::transaction(function () use ($rows) {
            $result = [
                'rombel_created' => 0,
                'rombel_updated' => 0,
                'subject_created' => 0,
                'teacher_created' => 0,
                'assignment_created' => 0,
                'assignment_updated' => 0,
                'skipped' => 0,
            ];

            $year = AcademicYear::firstOrCreate(
                ['name' => '2026/2027', 'semester' => 'ganjil'],
                ['is_active' => true],
            );

            $seenGroups = [];

            foreach ($rows as $row) {
                $namaRombel = $this->text($row['nama_rombel'] ?? '');
                if ($namaRombel === '') {
                    $result['skipped']++;

                    continue;
                }

                $type = StudyGroupType::fromDapodik($this->text($row['jenis_rombel'] ?? ''));

                $groupData = [
                    'dapodik_jenis_rombel' => $this->text($row['jenis_rombel'] ?? '') ?: null,
                    'tingkat' => $this->text($row['tingkat'] ?? '') ?: null,
                    'kurikulum' => $this->text($row['kurikulum'] ?? '') ?: null,
                    'program_keahlian' => $this->text($row['program_keahlian'] ?? '') ?: null,
                    'jumlah_siswa' => $this->intOrNull($row['jml_siswa'] ?? null),
                ];

                $group = StudyGroup::where('name', $namaRombel)
                    ->where('type', $type->value)
                    ->where('academic_year_id', $year->id)
                    ->first();

                $wasNew = false;
                if ($group) {
                    $group->update($groupData);
                } else {
                    $group = StudyGroup::create(array_merge($groupData, [
                        'name' => $namaRombel,
                        'type' => $type,
                        'academic_year_id' => $year->id,
                        'is_active' => true,
                    ]));
                    $wasNew = true;
                }

                if (! isset($seenGroups[$group->id])) {
                    $seenGroups[$group->id] = true;
                    if ($wasNew) {
                        $result['rombel_created']++;
                    } else {
                        $result['rombel_updated']++;
                    }
                }

                $namaMatpel = $this->text($row['nama_matpel'] ?? '');
                $kodeMatpel = $this->text($row['kode_matpel'] ?? '');

                if ($kodeMatpel === '' && $namaMatpel === '') {
                    $result['skipped']++;

                    continue;
                }

                $subject = null;
                if ($kodeMatpel !== '') {
                    $subject = Subject::where('code', $kodeMatpel)->first();
                }
                if ($subject === null && $namaMatpel !== '') {
                    $subject = Subject::where('name', $namaMatpel)->first();
                }
                if ($subject === null) {
                    $subject = Subject::create([
                        'code' => $kodeMatpel !== '' ? $kodeMatpel : $this->makeSubjectCode($namaMatpel),
                        'name' => $namaMatpel !== '' ? $namaMatpel : $kodeMatpel,
                        'category' => 'umum',
                    ]);
                    $result['subject_created']++;
                }

                $namaPtk = $this->text($row['nama_ptk'] ?? '');
                $nuptk = $this->text($row['nuptk'] ?? '');

                $teacher = null;
                if ($namaPtk !== '') {
                    if ($nuptk !== '') {
                        $teacher = Teacher::where('nuptk', $nuptk)->first();
                    }
                    if ($teacher === null) {
                        $teacher = Teacher::where('name', $namaPtk)->first();
                    }
                    if ($teacher === null) {
                        $teacher = Teacher::firstOrCreate(
                            ['name' => $namaPtk],
                            [
                                'gender' => 'L',
                                'nuptk' => $nuptk ?: null,
                                'employment_status' => 'honorer',
                                'status' => 'aktif',
                            ],
                        );
                        $result['teacher_created']++;
                    } elseif ($nuptk !== '' && $teacher->nuptk === null) {
                        $teacher->update(['nuptk' => $nuptk]);
                    }
                }

                $assignment = TeachingAssignment::where('study_group_id', $group->id)
                    ->where('subject_id', $subject->id)
                    ->first();

                $assignmentData = [
                    'teacher_id' => $teacher?->id,
                    'subject_code' => $kodeMatpel ?: null,
                    'nuptk' => $nuptk ?: null,
                    'ptk_induk' => $this->text($row['ptk_induk'] ?? '') ?: null,
                    'kepegawaian' => $this->text($row['kepegawaian'] ?? '') ?: null,
                    'jjm' => $this->intOrNull($row['jjm'] ?? null),
                    'student_count' => $this->intOrNull($row['jml_siswa'] ?? null),
                    'sk_date' => $this->normalizeDate($row['tgl_sk'] ?? null),
                    'sk_number' => $this->text($row['sk_mengajar'] ?? '') ?: null,
                    'curriculum_status' => $this->text($row['status_kurikulum'] ?? '') ?: null,
                ];

                if ($assignment) {
                    $assignment->update($assignmentData);
                    $result['assignment_updated']++;
                } else {
                    TeachingAssignment::create(array_merge($assignmentData, [
                        'study_group_id' => $group->id,
                        'subject_id' => $subject->id,
                    ]));
                    $result['assignment_created']++;
                }
            }

            return $result;
        });
    }

    /**
     * @return array<int, array<string, string|int|float|null>>
     */
    private function parse(string $binary): array
    {
        $grid = (new XlsxReader)->read($binary);

        if ($grid === []) {
            return [];
        }

        $rows = [];
        $header = [];

        foreach ($grid as $values) {
            if ($header === []) {
                $header = $this->buildHeader($values);

                continue;
            }

            if ($this->isEmptyRow($values)) {
                continue;
            }

            $row = [];
            foreach ($header as $col => $key) {
                $row[$key] = $values[$col] ?? '';
            }

            $rows[] = $row;
        }

        return $rows;
    }

    /**
     * @param  array<int, string>  $values
     * @return array<int, string>
     */
    private function buildHeader(array $values): array
    {
        $header = [];

        foreach (self::HEADER_MAP as $label => $key) {
            foreach ($values as $col => $value) {
                if (trim((string) $value) === $label) {
                    $header[$col] = $key;
                    break;
                }
            }
        }

        return $header;
    }

    /**
     * @param  array<int, string>  $values
     */
    private function isEmptyRow(array $values): bool
    {
        foreach ($values as $value) {
            if (trim((string) $value) !== '') {
                return false;
            }
        }

        return true;
    }

    private function text(mixed $value): string
    {
        return SpreadsheetValues::text($value);
    }

    private function intOrNull(mixed $value): ?int
    {
        return SpreadsheetValues::intOrNull($value);
    }

    private function normalizeDate(mixed $value): ?string
    {
        return SpreadsheetValues::dateOrNull($value);
    }

    private function makeSubjectCode(string $name): string
    {
        $base = strtoupper((string) preg_replace('/[^A-Za-z0-9]/', '', $name));
        $base = substr($base === '' ? 'MAPEL' : $base, 0, 10);

        $code = $base;
        $i = 1;
        while (Subject::where('code', $code)->exists()) {
            $code = $base.'-'.($i++);
        }

        return $code;
    }
}
