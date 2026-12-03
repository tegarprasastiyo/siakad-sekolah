<?php

namespace Database\Seeders;

use App\Models\AcademicYear;
use App\Models\Guardian;
use App\Models\Major;
use App\Models\SchoolClass;
use App\Models\SchoolSetting;
use App\Models\Staff;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Teacher;
use Illuminate\Database\Seeder;

class SchoolDataSeeder extends Seeder
{
    public function run(): void
    {
        SchoolSetting::updateOrCreate([], [
            'school_name' => 'SMKS As Syifa Kisaran',
            'npsn' => '12345678',
            'address' => 'Jl. Pendidikan No. 1, Kisaran',
            'city' => 'Asahan, Sumatera Utara',
            'phone' => '0621-000000',
            'email' => 'info@smksassyifa.sch.id',
            'website' => 'https://smksassyifa.sch.id',
            'headmaster' => 'Drs. H. Ahmad Fauzi, M.Pd',
        ]);

        $activeYear = AcademicYear::updateOrCreate(
            ['name' => '2026/2027'],
            ['semester' => 'ganjil', 'is_active' => true, 'start_date' => '2026-07-13', 'end_date' => '2026-12-18'],
        );

        AcademicYear::updateOrCreate(
            ['name' => '2025/2026'],
            ['semester' => 'genap', 'is_active' => false, 'start_date' => '2026-01-05', 'end_date' => '2026-06-20'],
        );

        $majors = [
            ['code' => 'TKJ', 'name' => 'Teknik Komputer dan Jaringan', 'description' => 'Mempelajari konfigurasi jaringan, administrasi sistem, dan perawatan perangkat keras.'],
            ['code' => 'RPL', 'name' => 'Rekayasa Perangkat Lunak', 'description' => 'Mempelajari pemrograman, basis data, dan pengembangan aplikasi.'],
            ['code' => 'AKL', 'name' => 'Akuntansi dan Keuangan Lembaga', 'description' => 'Mempelajari akuntansi dasar, perpajakan, dan pengelolaan keuangan lembaga.'],
        ];

        foreach ($majors as $major) {
            Major::updateOrCreate(['code' => $major['code']], $major);
        }

        $subjects = [
            ['code' => 'MTK', 'name' => 'Matematika', 'category' => 'umum'],
            ['code' => 'BIN', 'name' => 'Bahasa Indonesia', 'category' => 'umum'],
            ['code' => 'BIG', 'name' => 'Bahasa Inggris', 'category' => 'umum'],
            ['code' => 'PAI', 'name' => 'Pendidikan Agama dan Budi Pekerti', 'category' => 'umum'],
            ['code' => 'PPK', 'name' => 'Pendidikan Pancasila dan Kewarganegaraan', 'category' => 'umum'],
            ['code' => 'SEJ', 'name' => 'Sejarah Indonesia', 'category' => 'umum'],
            ['code' => 'PJK', 'name' => 'Pendidikan Jasmani, Olahraga, dan Kesehatan', 'category' => 'umum'],
            ['code' => 'INF', 'name' => 'Informatika', 'category' => 'umum'],
            ['code' => 'DSN', 'name' => 'Dasar Desain Grafis', 'category' => 'umum'],
            ['code' => 'ASJ', 'name' => 'Administrasi Sistem Jaringan', 'category' => 'jurusan'],
            ['code' => 'KJN', 'name' => 'Konfigurasi Jaringan', 'category' => 'jurusan'],
            ['code' => 'PBO', 'name' => 'Pemrograman Berorientasi Objek', 'category' => 'jurusan'],
            ['code' => 'WEB', 'name' => 'Pemrograman Web dan Perangkat Bergerak', 'category' => 'jurusan'],
            ['code' => 'BDT', 'name' => 'Basis Data', 'category' => 'jurusan'],
            ['code' => 'AKD', 'name' => 'Akuntansi Dasar', 'category' => 'jurusan'],
            ['code' => 'AKM', 'name' => 'Akuntansi Menengah', 'category' => 'jurusan'],
        ];

        foreach ($subjects as $subject) {
            Subject::updateOrCreate(['code' => $subject['code']], $subject + ['credits' => null]);
        }

        $teachers = [
            ['nip' => '197803122005011003', 'name' => 'Ahmad Fauzi, S.Pd', 'gender' => 'L', 'position' => 'Kepala Sekolah', 'employment_status' => 'pns'],
            ['nip' => '198205172008012006', 'name' => 'Siti Rahmah, S.Pd', 'gender' => 'P', 'position' => 'Wali Kelas XI TKJ 1', 'employment_status' => 'pns'],
            ['nip' => '198511092010011012', 'name' => 'Budi Santoso, S.Kom', 'gender' => 'L', 'position' => 'Guru RPL', 'employment_status' => 'pns'],
            ['nip' => '198707242014012008', 'name' => 'Dewi Lestari, S.Pd', 'gender' => 'P', 'position' => 'Guru Bahasa', 'employment_status' => 'pppk'],
            ['nip' => null, 'name' => 'Rizky Pratama, S.T', 'gender' => 'L', 'position' => 'Guru TKJ', 'employment_status' => 'honorer'],
            ['nip' => null, 'name' => 'Nur Aisyah, S.Ak', 'gender' => 'P', 'position' => 'Guru AKL', 'employment_status' => 'honorer'],
            ['nip' => null, 'name' => 'Hendra Gunawan, S.Pd', 'gender' => 'L', 'position' => 'Guru PJOK', 'employment_status' => 'honorer'],
            ['nip' => null, 'name' => 'Fitriani Handayani, S.Pd', 'gender' => 'P', 'position' => 'Guru BK', 'employment_status' => 'honorer'],
        ];

        $teacherModels = [];
        foreach ($teachers as $teacher) {
            $teacherModels[] = Teacher::updateOrCreate(['nip' => $teacher['nip']], $teacher + [
                'status' => 'aktif',
                'birth_place' => 'Kisaran',
                'birth_date' => '1985-01-01',
                'phone' => '0812-0000-0001',
                'address' => 'Kisaran, Asahan',
            ]);
        }

        $staffs = [
            ['nip' => '198005052006041009', 'name' => 'Marbun, S.E', 'gender' => 'L', 'position' => 'Kepala Tata Usaha', 'employment_status' => 'pns'],
            ['nip' => null, 'name' => 'Yanti Br Sitorus', 'gender' => 'P', 'position' => 'Operator Sekolah', 'employment_status' => 'honorer'],
            ['nip' => null, 'name' => 'Khairul Amri', 'gender' => 'L', 'position' => 'Bendahara', 'employment_status' => 'honorer'],
        ];

        foreach ($staffs as $staff) {
            Staff::updateOrCreate(['nip' => $staff['nip']], $staff + ['status' => 'aktif']);
        }

        $classDefs = [
            ['name' => 'X TKJ 1', 'major' => 'TKJ', 'homeroom' => 4],
            ['name' => 'X TKJ 2', 'major' => 'TKJ', 'homeroom' => 7],
            ['name' => 'XI TKJ 1', 'major' => 'TKJ', 'homeroom' => 1],
            ['name' => 'XII TKJ 1', 'major' => 'TKJ', 'homeroom' => 4],
            ['name' => 'X RPL 1', 'major' => 'RPL', 'homeroom' => 2],
            ['name' => 'XI RPL 1', 'major' => 'RPL', 'homeroom' => 2],
            ['name' => 'X AKL 1', 'major' => 'AKL', 'homeroom' => 5],
            ['name' => 'XI AKL 1', 'major' => 'AKL', 'homeroom' => 5],
        ];

        $classModels = [];
        foreach ($classDefs as $def) {
            $classModels[$def['name']] = SchoolClass::updateOrCreate(
                ['name' => $def['name'], 'academic_year_id' => $activeYear->id],
                [
                    'major_id' => Major::where('code', $def['major'])->firstOrFail()->id,
                    'homeroom_teacher_id' => $teacherModels[$def['homeroom'] - 1]->id,
                    'capacity' => 40,
                ],
            );
        }

        $studentNames = [
            'Muhammad Rizki', 'Aulia Rahma', 'Fajar Nugroho', 'Intan Permata',
            'Dimas Saputra', 'Nabila Zahra', 'Andi Pratama', 'Salsabila Ayu',
            'Rangga Wijaya', 'Putri Ramadhani', 'Bagus Hermawan', 'Zahra Aulia',
            'Yusuf Maulana', 'Citra Dewi', 'Ilham Akbar', 'Rani Puspita',
            'Galih Ramadhan', 'Nadia Safitri', 'Arif Setiawan', 'Laila Hasanah',
            'Reza Firmansyah', 'Mega Wulandari', 'Hafiz Alfarizi', 'Tiara Sari',
        ];

        $classNames = array_keys($classModels);
        $genderPool = ['L', 'P'];

        foreach ($studentNames as $index => $name) {
            $class = $classNames[$index % count($classModels)];

            Student::updateOrCreate(
                ['nis' => sprintf('2026%03d', $index + 1)],
                [
                    'class_id' => $classModels[$class]->id,
                    'nisn' => sprintf('009%07d', $index + 1),
                    'name' => $name,
                    'gender' => $genderPool[$index % 2],
                    'birth_place' => 'Kisaran',
                    'birth_date' => sprintf('2010-%02d-%02d', ($index % 12) + 1, ($index % 27) + 1),
                    'phone' => null,
                    'address' => 'Kisaran, Asahan',
                    'status' => 'aktif',
                    'entrance_year' => 2026,
                ],
            );
        }

        $guardians = [
            ['name' => 'H. Suryadi', 'gender' => 'L', 'phone' => '0813-1111-2222'],
            ['name' => 'Hj. Marlina', 'gender' => 'P', 'phone' => '0813-3333-4444'],
            ['name' => 'Suparman', 'gender' => 'L', 'phone' => '0813-5555-6666'],
            ['name' => 'Rohaya Situmorang', 'gender' => 'P', 'phone' => '0813-7777-8888'],
            ['name' => 'Zulkarnain', 'gender' => 'L', 'phone' => '0813-9999-0000'],
            ['name' => 'Endang Sulastri', 'gender' => 'P', 'phone' => '0813-2222-3333'],
        ];

        $students = Student::orderBy('nis')->get();

        foreach ($guardians as $index => $guardian) {
            $record = Guardian::updateOrCreate(['phone' => $guardian['phone']], [
                'name' => $guardian['name'],
                'gender' => $guardian['gender'],
                'address' => 'Kisaran, Asahan',
            ]);

            $student = $students[$index] ?? $students->last();

            if ($student !== null) {
                $record->students()->syncWithoutDetaching([$student->id => ['relation' => 'orang tua']]);
            }
        }
    }
}
