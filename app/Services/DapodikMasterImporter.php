<?php

namespace App\Services;

use App\Enums\StudyGroupType;
use App\Models\AcademicYear;
use App\Models\Staff;
use App\Models\Student;
use App\Models\StudyGroup;
use App\Models\Teacher;
use App\Support\SpreadsheetValues as Val;
use App\Support\XlsxReader;

/**
 * Impor data master Dapodik hasil menu "Unduh Data": PTK, Peserta Didik,
 * Rombel, dan Anggota Rombel. Pemetaan kolom toleran terhadap variasi label
 * header (case-insensitive, tanpa spasi/tanda baca).
 */
class DapodikMasterImporter
{
    /** @var array<string, array<int, string>> */
    private const PTK_ALIASES = [
        'name' => ['nama', 'nama ptk', 'nama gtk', 'nama guru', 'nama ptk/gtk'],
        'nuptk' => ['nuptk'],
        'nip' => ['nip'],
        'gender' => ['jenis kelamin', 'jk', 'l/p', 'lp', 'kelamin'],
        'birth_place' => ['tempat lahir'],
        'birth_date' => ['tanggal lahir', 'tgl lahir', 'tanggal lahir (dd-mm-yyyy)'],
        'position' => ['jenis ptk', 'jenis gtk', 'jabatan'],
        'employment_status' => ['status kepegawaian', 'kepegawaian', 'status pegawai'],
        'phone' => ['no telepon', 'nomor telepon', 'telepon', 'no hp', 'hp', 'no telp'],
        'address' => ['alamat jalan', 'alamat', 'alamat lengkap'],
    ];

    /** @var array<string, array<int, string>> */
    private const STUDENT_ALIASES = [
        'nis' => ['nis', 'nipd', 'nis lokal', 'nomor induk', 'no induk'],
        'nisn' => ['nisn'],
        'name' => ['nama', 'nama peserta didik', 'nama siswa', 'nama murid'],
        'gender' => ['jenis kelamin', 'jk', 'l/p', 'lp', 'kelamin'],
        'birth_place' => ['tempat lahir'],
        'birth_date' => ['tanggal lahir', 'tgl lahir'],
        'phone' => ['no telepon', 'nomor telepon', 'telepon', 'no hp', 'hp'],
        'address' => ['alamat jalan', 'alamat', 'alamat lengkap'],
        'status' => ['status'],
        'entrance_year' => ['tahun masuk'],
        'rombel' => ['rombel saat ini', 'rombel', 'nama rombel'],
    ];

    /** @var array<string, array<int, string>> */
    private const ROMBEL_ALIASES = [
        'name' => ['nama rombel', 'rombel'],
        'tingkat' => ['tingkat'],
        'kurikulum' => ['kurikulum'],
        'program_keahlian' => ['program/kompetensi keahlian', 'program kompetensi keahlian', 'program keahlian', 'kompetensi keahlian', 'jurusan'],
        'jenis_rombel' => ['jenis rombel'],
        'jumlah_siswa' => ['jumlah siswa', 'jml siswa', 'jml. siswa'],
        'wali' => ['nama wali kelas', 'wali kelas', 'nama wali'],
    ];

    /** @var array<string, array<int, string>> */
    private const MEMBER_ALIASES = [
        'rombel' => ['nama rombel', 'rombel'],
        'nis' => ['nis', 'nipd'],
        'nisn' => ['nisn'],
        'name' => ['nama', 'nama peserta didik', 'nama siswa'],
    ];

    /**
     * @return array{teacher_created: int, teacher_updated: int, staff_created: int, staff_updated: int, skipped: int}
     */
    public function importPtk(string $binary, bool $asGuruOnly = false): array
    {
        $rows = $this->rows($binary, self::PTK_ALIASES);

        $result = [
            'teacher_created' => 0,
            'teacher_updated' => 0,
            'staff_created' => 0,
            'staff_updated' => 0,
            'skipped' => 0,
        ];

        foreach ($rows as $row) {
            $name = Val::text($row['name'] ?? '');

            if ($name === '') {
                $result['skipped']++;

                continue;
            }

            $position = Val::text($row['position'] ?? '');
            $nip = Val::text($row['nip'] ?? '');
            $nuptk = Val::text($row['nuptk'] ?? '');
            $gender = Val::gender($row['gender'] ?? null);
            $birthPlace = Val::text($row['birth_place'] ?? '') ?: null;
            $birthDate = Val::dateOrNull($row['birth_date'] ?? null);
            $employment = Val::employmentStatus($row['employment_status'] ?? null);
            $phone = Val::text($row['phone'] ?? '') ?: null;
            $address = Val::text($row['address'] ?? '') ?: null;

            if (! $asGuruOnly && ! $this->isGuru($position)) {
                $staff = $this->findStaff($name, $nip);

                $data = [
                    'name' => $name,
                    'nip' => $nip ?: null,
                    'gender' => $gender,
                    'position' => $position ?: null,
                    'phone' => $phone,
                    'address' => $address,
                    'employment_status' => $employment,
                    'status' => 'aktif',
                ];

                if ($staff) {
                    $staff->update($data);
                    $result['staff_updated']++;
                } else {
                    Staff::create($data);
                    $result['staff_created']++;
                }

                continue;
            }

            $teacher = $this->findTeacher($name, $nip, $nuptk);

            $data = [
                'name' => $name,
                'nip' => $nip ?: null,
                'nuptk' => $nuptk ?: null,
                'gender' => $gender,
                'birth_place' => $birthPlace,
                'birth_date' => $birthDate,
                'phone' => $phone,
                'address' => $address,
                'position' => $position ?: null,
                'employment_status' => $employment,
                'status' => 'aktif',
            ];

            if ($teacher) {
                $teacher->update($data);
                $result['teacher_updated']++;
            } else {
                Teacher::create($data);
                $result['teacher_created']++;
            }
        }

        return $result;
    }

    /**
     * @return array{created: int, updated: int, skipped: int, linked: int}
     */
    public function importStudents(string $binary): array
    {
        $rows = $this->rows($binary, self::STUDENT_ALIASES);

        $result = ['created' => 0, 'updated' => 0, 'skipped' => 0, 'linked' => 0];

        foreach ($rows as $row) {
            $name = Val::text($row['name'] ?? '');

            if ($name === '') {
                $result['skipped']++;

                continue;
            }

            $nis = Val::text($row['nis'] ?? '');
            $nisn = Val::text($row['nisn'] ?? '');

            if ($nis === '' && $nisn === '') {
                $result['skipped']++;

                continue;
            }

            $student = $this->findStudent($name, $nis, $nisn, Val::dateOrNull($row['birth_date'] ?? null));

            $data = [
                'nis' => $nis !== '' ? $nis : $nisn,
                'nisn' => $nisn ?: null,
                'name' => $name,
                'gender' => Val::gender($row['gender'] ?? null),
                'birth_place' => Val::text($row['birth_place'] ?? '') ?: null,
                'birth_date' => Val::dateOrNull($row['birth_date'] ?? null),
                'phone' => Val::text($row['phone'] ?? '') ?: null,
                'address' => Val::text($row['address'] ?? '') ?: null,
                'status' => $this->mapStudentStatus(Val::text($row['status'] ?? '')),
                'entrance_year' => Val::intOrNull($row['entrance_year'] ?? null),
            ];

            if ($student) {
                $student->update($data);
                $result['updated']++;
            } else {
                $student = Student::create($data);
                $result['created']++;
            }

            $rombel = Val::text($row['rombel'] ?? '');

            if ($rombel !== '') {
                $group = StudyGroup::where('name', $rombel)->latest('id')->first();

                if ($group) {
                    $group->students()->syncWithoutDetaching([$student->id]);
                    $result['linked']++;
                }
            }
        }

        return $result;
    }

    /**
     * @return array{created: int, updated: int, skipped: int}
     */
    public function importRombel(string $binary): array
    {
        $rows = $this->rows($binary, self::ROMBEL_ALIASES);

        $result = ['created' => 0, 'updated' => 0, 'skipped' => 0];

        if ($rows === []) {
            return $result;
        }

        $year = $this->academicYear();

        foreach ($rows as $row) {
            $name = Val::text($row['name'] ?? '');

            if ($name === '') {
                $result['skipped']++;

                continue;
            }

            $jenis = Val::text($row['jenis_rombel'] ?? '');
            $type = StudyGroupType::fromDapodik($jenis);

            $wali = Val::text($row['wali'] ?? '');
            $teacherId = $wali !== '' ? Teacher::where('name', $wali)->value('id') : null;

            $group = StudyGroup::where('name', $name)
                ->where('type', $type->value)
                ->where('academic_year_id', $year->id)
                ->first();

            $data = [
                'dapodik_jenis_rombel' => $jenis ?: null,
                'tingkat' => Val::text($row['tingkat'] ?? '') ?: null,
                'kurikulum' => Val::text($row['kurikulum'] ?? '') ?: null,
                'program_keahlian' => Val::text($row['program_keahlian'] ?? '') ?: null,
                'jumlah_siswa' => Val::intOrNull($row['jumlah_siswa'] ?? null),
                'teacher_id' => $teacherId,
            ];

            if ($group) {
                $group->update($data);
                $result['updated']++;
            } else {
                StudyGroup::create(array_merge($data, [
                    'name' => $name,
                    'type' => $type,
                    'academic_year_id' => $year->id,
                    'is_active' => true,
                ]));
                $result['created']++;
            }
        }

        return $result;
    }

    /**
     * @return array{linked: int, group_missing: int, student_missing: int, skipped: int}
     */
    public function importAnggotaRombel(string $binary): array
    {
        $rows = $this->rows($binary, self::MEMBER_ALIASES);

        $result = ['linked' => 0, 'group_missing' => 0, 'student_missing' => 0, 'skipped' => 0];

        foreach ($rows as $row) {
            $groupName = Val::text($row['rombel'] ?? '');

            if ($groupName === '') {
                $result['skipped']++;

                continue;
            }

            $group = StudyGroup::where('name', $groupName)->latest('id')->first();

            if ($group === null) {
                $result['group_missing']++;

                continue;
            }

            $student = $this->findStudent(
                Val::text($row['name'] ?? ''),
                Val::text($row['nis'] ?? ''),
                Val::text($row['nisn'] ?? ''),
                null,
            );

            if ($student === null) {
                $result['student_missing']++;

                continue;
            }

            $group->students()->syncWithoutDetaching([$student->id]);
            $result['linked']++;
        }

        return $result;
    }

    /**
     * Baca berkas .xlsx menjadi baris terpetakan (field => nilai).
     *
     * @param  array<string, array<int, string>>  $aliases
     * @return array<int, array<string, string>>
     */
    public function rows(string $binary, array $aliases, int $minMatches = 2): array
    {
        $grid = (new XlsxReader)->read($binary);

        if ($grid === []) {
            return [];
        }

        $lookup = [];
        foreach ($aliases as $field => $labels) {
            foreach ($labels as $label) {
                $lookup[Val::normalizeLabel($label)] = $field;
            }
        }

        /** @var array<string, array<int, int>> $fieldCols */
        $fieldCols = [];
        $headerIndex = null;

        foreach ($grid as $index => $values) {
            $map = [];
            foreach ($values as $col => $value) {
                $field = $lookup[Val::normalizeLabel($value)] ?? null;
                if ($field !== null) {
                    $map[$field][] = $col;
                }
            }

            if (count($map) >= $minMatches) {
                $fieldCols = $map;
                $headerIndex = $index;
                break;
            }
        }

        if ($headerIndex === null) {
            return [];
        }

        $rows = [];
        $total = count($grid);

        for ($i = $headerIndex + 1; $i < $total; $i++) {
            $values = $grid[$i];

            if ($this->isEmptyRow($values)) {
                continue;
            }

            $row = [];
            foreach ($fieldCols as $field => $cols) {
                $row[$field] = '';
                foreach ($cols as $col) {
                    $candidate = $values[$col] ?? '';
                    if (trim((string) $candidate) !== '') {
                        $row[$field] = $candidate;
                        break;
                    }
                }
            }

            $rows[] = $row;
        }

        return $rows;
    }

    public function academicYear(): AcademicYear
    {
        return AcademicYear::where('is_active', true)->first()
            ?? AcademicYear::firstOrCreate(
                ['name' => '2026/2027', 'semester' => 'ganjil'],
                ['is_active' => true],
            );
    }

    private function isGuru(string $position): bool
    {
        return str_contains(Val::normalizeLabel($position), 'guru');
    }

    private function findTeacher(string $name, string $nip, string $nuptk): ?Teacher
    {
        if ($nuptk !== '') {
            $teacher = Teacher::where('nuptk', $nuptk)->first();
            if ($teacher) {
                return $teacher;
            }
        }

        if ($nip !== '') {
            $teacher = Teacher::where('nip', $nip)->first();
            if ($teacher) {
                return $teacher;
            }
        }

        return Teacher::where('name', $name)->first();
    }

    private function findStaff(string $name, string $nip): ?Staff
    {
        if ($nip !== '') {
            $staff = Staff::where('nip', $nip)->first();
            if ($staff) {
                return $staff;
            }
        }

        return Staff::where('name', $name)->first();
    }

    private function findStudent(string $name, string $nis, string $nisn, ?string $birthDate): ?Student
    {
        if ($nisn !== '') {
            $student = Student::where('nisn', $nisn)->first();
            if ($student) {
                return $student;
            }
        }

        if ($nis !== '') {
            $student = Student::where('nis', $nis)->first();
            if ($student) {
                return $student;
            }
        }

        if ($name !== '') {
            $query = Student::where('name', $name);
            if ($birthDate !== null) {
                $query->where('birth_date', $birthDate);
            }

            return $query->first();
        }

        return null;
    }

    private function mapStudentStatus(string $status): string
    {
        $normalized = Val::normalizeLabel($status);

        if (str_contains($normalized, 'lulus')) {
            return 'lulus';
        }

        if (str_contains($normalized, 'keluar') || str_contains($normalized, 'mutasi') || str_contains($normalized, 'pindah')) {
            return 'keluar';
        }

        return 'aktif';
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
}
