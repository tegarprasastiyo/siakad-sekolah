<?php

namespace App\Services;

use App\Models\Major;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\StudyGroup;
use App\Support\SpreadsheetValues as Val;

/**
 * Impor kelas (SchoolClass) dan jurusan (Major) dari berkas Dapodik.
 *
 * Nama rombel diambil dari berkas Peserta Didik ("Rombel Saat Ini"), program
 * keahlian lengkap diambil dari berkas Rekap Pembelajaran bila tersedia.
 * Jurusan dicocokkan ke data Major yang sudah ada (tepat / tumpang tindih kata),
 * baru dibuat jika tidak ada yang cocok.
 *
 * @phpstan-type ImportResult array{majors_created: int, majors_matched: int, classes_created: int, classes_updated: int, skipped: int}
 */
class DapodikClassImporter
{
    /** Kapasitas bawaan tiap kelas. */
    private const CAPACITY = 40;

    /** @var array<string, array<int, string>> */
    private const PD_ALIASES = [
        'name' => ['nama', 'nama peserta didik', 'nama siswa'],
        'nis' => ['nis', 'nipd'],
        'nisn' => ['nisn'],
        'rombel' => ['rombel saat ini', 'rombel', 'nama rombel'],
    ];

    /** @var array<string, array<int, string>> */
    private const PROGRAM_ALIASES = [
        'name' => ['nama rombel', 'rombel'],
        'program_keahlian' => ['program/kompetensi keahlian', 'program kompetensi keahlian', 'program keahlian', 'kompetensi keahlian', 'jurusan'],
    ];

    public function __construct(private readonly DapodikMasterImporter $master = new DapodikMasterImporter) {}

    /**
     * Buat jurusan dan kelas dari daftar rombel pada berkas Peserta Didik.
     *
     * @return ImportResult
     */
    public function import(string $studentBinary, ?string $programBinary = null): array
    {
        $result = [
            'majors_created' => 0,
            'majors_matched' => 0,
            'classes_created' => 0,
            'classes_updated' => 0,
            'skipped' => 0,
        ];

        $programs = $programBinary !== null ? $this->programMap($programBinary) : [];

        foreach ($this->classNames($studentBinary) as $name) {
            $token = $this->programToken($name);
            $program = $programs[$token] ?? '';

            if ($token === '') {
                $result['skipped']++;

                continue;
            }

            $major = $this->resolveMajor($token, $program, $result);
            $year = $this->master->academicYear();
            $group = StudyGroup::where('name', $name)->latest('id')->first();
            $class = SchoolClass::where('name', $name)
                ->where('academic_year_id', $year->id)
                ->first();

            $homeroomId = $group !== null ? $group->teacher_id : null;
            if ($homeroomId === null) {
                $homeroomId = $class?->homeroom_teacher_id;
            }

            $data = [
                'major_id' => $major->id,
                'capacity' => self::CAPACITY,
                'homeroom_teacher_id' => $homeroomId,
            ];

            if ($class) {
                $class->update($data);
                $result['classes_updated']++;

                continue;
            }

            SchoolClass::create([
                'name' => $name,
                'academic_year_id' => $year->id,
                ...$data,
            ]);
            $result['classes_created']++;
        }

        return $result;
    }

    /**
     * Tautkan setiap murid ke kelasnya berdasarkan "Rombel Saat Ini".
     * Harap dijalankan setelah impor murid dan pembuatan kelas.
     */
    public function assignStudents(string $studentBinary): int
    {
        $assigned = 0;

        $classIds = [];
        foreach ($this->master->rows($studentBinary, self::PD_ALIASES) as $row) {
            $name = Val::text($row['name'] ?? '');
            $nis = Val::text($row['nis'] ?? '');
            $nisn = Val::text($row['nisn'] ?? '');
            $rombel = Val::text($row['rombel'] ?? '');

            if ($rombel === '' || ($nis === '' && $nisn === '')) {
                continue;
            }

            if (! array_key_exists($rombel, $classIds)) {
                $classIds[$rombel] = SchoolClass::where('name', $rombel)->latest('id')->value('id');
            }

            $classId = $classIds[$rombel];

            if ($classId === null) {
                continue;
            }

            $student = $this->findStudent($name, $nis, $nisn);

            if ($student === null || (int) $student->class_id === (int) $classId) {
                continue;
            }

            $student->update(['class_id' => $classId]);
            $assigned++;
        }

        return $assigned;
    }

    /**
     * Daftar nama rombel unik (berdasarkan berkas Peserta Didik), urut tingkat.
     *
     * @return array<int, string>
     */
    private function classNames(string $studentBinary): array
    {
        $names = [];

        foreach ($this->master->rows($studentBinary, self::PD_ALIASES) as $row) {
            $name = Val::text($row['rombel'] ?? '');
            if ($name !== '') {
                $names[$name] = true;
            }
        }

        $names = array_keys($names);
        usort($names, fn (string $a, string $b) => [$this->rank($a), $a] <=> [$this->rank($b), $b]);

        return $names;
    }

    /**
     * Peta token program => nama program keahlian dari berkas Rekap Pembelajaran.
     *
     * @return array<string, string>
     */
    private function programMap(string $programBinary): array
    {
        $map = [];

        foreach ($this->master->rows($programBinary, self::PROGRAM_ALIASES) as $row) {
            $name = Val::text($row['name'] ?? '');
            $program = Val::text($row['program_keahlian'] ?? '');

            if ($name !== '' && $program !== '') {
                $map[$this->programToken($name)] = $program;
            }
        }

        return $map;
    }

    /**
     * Ambil token program dari nama rombel: buang tingkat di awal dan
     * huruf rombel di akhir, mis. "XI TATA KECANTIKAN A" => "TATA KECANTIKAN".
     */
    public function programToken(string $className): string
    {
        $parts = preg_split('/\s+/', trim($className)) ?: [];

        if ($parts === []) {
            return '';
        }

        if (count($parts) > 1 && preg_match('/^(x|xi|xii|10|11|12)$/i', (string) $parts[0])) {
            array_shift($parts);
        }

        if (count($parts) > 1 && preg_match('/^[a-z]$/i', (string) end($parts))) {
            array_pop($parts);
        }

        return strtoupper(implode(' ', $parts));
    }

    /**
     * @param  ImportResult  $result
     */
    private function resolveMajor(string $token, string $program, array &$result): Major
    {
        $program = trim($program);

        if ($program !== '' && ($major = $this->majorByName($program)) !== null) {
            $result['majors_matched']++;

            return $major;
        }

        if (($major = $this->majorByName($token)) !== null) {
            $result['majors_matched']++;

            return $major;
        }

        $words = array_values(array_filter(explode(' ', $this->normalize($token)), fn (string $word) => mb_strlen($word) >= 3));

        if ($words !== []) {
            $best = null;
            $bestScore = 0;

            foreach (Major::query()->orderBy('id')->get() as $candidate) {
                $haystack = ' '.$this->normalize($candidate->name).' ';
                $score = 0;

                foreach ($words as $word) {
                    if (str_contains($haystack, ' '.$word.' ')) {
                        $score++;
                    }
                }

                if ($score > $bestScore) {
                    $best = $candidate;
                    $bestScore = $score;
                }
            }

            if ($best !== null) {
                $result['majors_matched']++;

                return $best;
            }
        }

        $result['majors_created']++;

        return Major::create([
            'code' => $this->uniqueCode($program !== '' ? $program : $token),
            'name' => $program !== '' ? $program : ucwords(strtolower($token)),
        ]);
    }

    private function majorByName(string $name): ?Major
    {
        return Major::whereRaw('LOWER(name) = ?', [$this->normalize($name)])->first();
    }

    private function normalize(string $value): string
    {
        return (string) preg_replace('/\s+/', ' ', trim(mb_strtolower(preg_replace('/[^a-z0-9]+/i', ' ', $value))));
    }

    private function uniqueCode(string $name): string
    {
        $words = preg_split('/\s+/', trim($name)) ?: [];
        $words = array_filter($words, fn (string $word) => $word !== '');

        $code = '';
        foreach (array_slice($words, 0, 3) as $word) {
            $code .= mb_strtoupper(mb_substr($word, 0, 1));
        }

        $code = $code !== '' ? $code : 'MJR';
        $candidate = $code;
        $counter = 1;

        while (Major::where('code', $candidate)->exists()) {
            $counter++;
            $candidate = $code.$counter;
        }

        return $candidate;
    }

    private function findStudent(string $name, string $nis, string $nisn): ?Student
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

        return $name !== '' ? Student::where('name', $name)->first() : null;
    }

    private function rank(string $className): int
    {
        $first = strtoupper((string) explode(' ', trim($className))[0]);

        return match (true) {
            $first === 'X', $first === '10' => 10,
            $first === 'XI', $first === '11' => 11,
            $first === 'XII', $first === '12' => 12,
            default => 99,
        };
    }
}
