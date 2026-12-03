<?php

namespace App\Services;

use App\Models\Guardian;
use App\Models\PmbApplication;
use App\Models\Student;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * PMB-01: satu klik dari pendaftar diterima menjadi siswa aktif, akun murid, dan akun orang tua.
 * Akun baru memakai sandi awal acak yang wajib diganti (dicetak lewat Kartu Login).
 */
final class PmbConverter
{
    public function __construct(private LoginAccountProvisioner $accounts) {}

    public function convert(PmbApplication $application, string $nis, int $classId): Student
    {
        return DB::transaction(function () use ($application, $nis, $classId) {
            $application = PmbApplication::whereKey($application->id)->lockForUpdate()->firstOrFail();

            if ($application->status !== 'diterima') {
                throw ValidationException::withMessages(['nis' => 'Hanya pendaftar berstatus diterima yang bisa dijadikan siswa.']);
            }

            if ($application->student_id !== null) {
                throw ValidationException::withMessages(['nis' => 'Pendaftar ini sudah dijadikan siswa.']);
            }

            $student = Student::create([
                'name' => $application->name,
                'nis' => $nis,
                'nisn' => $application->nisn,
                'gender' => $application->gender,
                'birth_place' => $application->birth_place,
                'birth_date' => $application->birth_date,
                'phone' => $application->phone,
                'address' => $application->address,
                'status' => 'aktif',
                'class_id' => $classId,
                'entrance_year' => (int) ($application->submitted_at?->format('Y') ?? now()->format('Y')),
            ]);

            $studentUser = $this->accounts->accountFor($student, 'murid');
            $student->forceFill(['user_id' => $studentUser->id])->save();

            if (filled($application->guardian_name)) {
                $guardian = Guardian::create([
                    'name' => $application->guardian_name,
                    'phone' => $application->guardian_phone,
                    'address' => $application->address,
                ]);
                $guardianUser = $this->accounts->accountFor($guardian, 'orang_tua', 'wali-'.$student->nis);
                $guardian->forceFill(['user_id' => $guardianUser->id])->save();
                $guardian->students()->attach($student->id, [
                    'relation' => $application->guardian_relation === 'wali' ? 'wali' : 'orang tua',
                ]);
            }

            $application->forceFill(['student_id' => $student->id, 'converted_at' => now()])->save();

            return $student;
        });
    }
}
