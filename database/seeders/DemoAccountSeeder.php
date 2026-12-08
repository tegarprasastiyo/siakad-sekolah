<?php

namespace Database\Seeders;

use App\Models\Guardian;
use App\Models\Major;
use App\Models\Role;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use App\Support\LabScope;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use LogicException;

class DemoAccountSeeder extends Seeder
{
    private const PASSWORD = 'password';

    public function run(): void
    {
        if (! app()->environment(['local', 'testing', 'preview'])) {
            throw new LogicException('Demo accounts may only be seeded in local, testing, or preview environments.');
        }

        $accounts = [
            ['name' => 'Admin Sistem', 'email' => 'admin@sekolah.id', 'role' => 'admin_sistem'],
            ['name' => 'Yanti Br Sitorus (Operator)', 'email' => 'operator@sekolah.id', 'role' => 'operator'],
            ['name' => 'Ahmad Fauzi (Kepala Sekolah)', 'email' => 'kepala@sekolah.id', 'role' => 'kepala_sekolah'],
            ['name' => 'Wakil Kepala Sekolah', 'email' => 'waka@sekolah.id', 'role' => 'waka'],
            ['name' => 'Hendra Saputra (Waka Kesiswaan)', 'email' => 'kesiswaan@sekolah.id', 'role' => 'waka_kesiswaan'],
            ['name' => 'Budi Santoso (Guru)', 'email' => 'guru@sekolah.id', 'role' => 'guru'],
            ['name' => 'Siti Rahmah (Wali Kelas)', 'email' => 'walikelas@sekolah.id', 'role' => 'wali_kelas'],
            ['name' => 'Fitriani Handayani (BK)', 'email' => 'bk@sekolah.id', 'role' => 'bk'],
            ['name' => 'Khairul Amri (Bendahara)', 'email' => 'bendahara@sekolah.id', 'role' => 'bendahara'],
            ['name' => 'Marbun (Tata Usaha)', 'email' => 'tu@sekolah.id', 'role' => 'tata_usaha'],
            ['name' => 'Rahma Yuni (Pustakawan)', 'email' => 'pustakawan@sekolah.id', 'role' => 'pustakawan'],
            ['name' => 'Dewi Anggraini (Kepala Jurusan)', 'email' => 'kajur@sekolah.id', 'role' => 'guru'],
            ['name' => 'Muhammad Rizki (Siswa)', 'email' => 'siswa@sekolah.id', 'role' => 'murid'],
            ['name' => 'H. Suryadi (Orang Tua)', 'email' => 'ortu@sekolah.id', 'role' => 'orang_tua'],
        ];

        foreach ($accounts as $account) {
            $user = User::updateOrCreate(
                ['email' => $account['email']],
                [
                    'name' => $account['name'],
                    'password' => Hash::make(env('DEMO_ACCOUNT_PASSWORD') ?: self::PASSWORD),
                    'email_verified_at' => now(),
                ],
            );

            $user->roles()->sync(
                Role::where('name', $account['role'])->firstOrFail()->id
            );
        }

        $budi = User::where('email', 'guru@sekolah.id')->first();
        $budiTeacher = Teacher::where('name', 'like', 'Budi Santoso%')->first();
        if ($budi !== null && $budiTeacher !== null) {
            $budi->teacher()->save($budiTeacher);
        }

        $siti = User::where('email', 'walikelas@sekolah.id')->first();
        $sitiTeacher = Teacher::where('name', 'like', 'Siti Rahmah%')->first();
        if ($siti !== null && $sitiTeacher !== null) {
            $siti->teacher()->save($sitiTeacher);
        }

        $bk = User::where('email', 'bk@sekolah.id')->first();
        $bkTeacher = Teacher::where('name', 'like', 'Fitriani Handayani%')->first();
        if ($bk !== null && $bkTeacher !== null) {
            $bk->teacher()->save($bkTeacher);
        }

        // Kepala jurusan: guru biasa yang ditunjuk sebagai kepala sebuah jurusan.
        // Role kajur ditempel otomatis oleh LabScope::syncHeadRole.
        $kajur = User::where('email', 'kajur@sekolah.id')->first();
        if ($kajur !== null) {
            $kajurTeacher = $kajur->teacher
                ?? Teacher::whereNull('user_id')->active()->orderBy('id')->first()
                ?? Teacher::create(['name' => 'Dewi Anggraini, S.Pd.', 'gender' => 'P', 'position' => 'Kepala Jurusan']);
            $kajur->teacher()->save($kajurTeacher);

            $major = Major::where('head_teacher_id', $kajurTeacher->id)->first()
                ?? Major::whereNull('head_teacher_id')->orderBy('id')->first();
            $major?->update(['head_teacher_id' => $kajurTeacher->id]);
            LabScope::syncHeadRole($kajurTeacher->fresh());
        }

        $siswa = User::where('email', 'siswa@sekolah.id')->first();
        $student = Student::orderBy('nis')->first();
        if ($siswa !== null && $student !== null) {
            $siswa->student()->save($student);
        }

        $ortu = User::where('email', 'ortu@sekolah.id')->first();
        $guardian = Guardian::where('name', 'H. Suryadi')->first();
        if ($ortu !== null && $guardian !== null) {
            $ortu->guardian()->save($guardian);
        }
    }
}
