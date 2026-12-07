<?php

namespace App\Support;

use App\Models\Staff;
use App\Models\Student;
use App\Models\Teacher;

/**
 * Mengenali anggota perpustakaan dari kode di kartu: NIS/NISN siswa aktif,
 * NIP/NUPTK guru aktif, atau NIP tendik aktif.
 */
final class LibraryMember
{
    /**
     * @return array{member_type: string, student_id: ?int, teacher_id: ?int, staff_id: ?int, name: string, detail: ?string}|null
     */
    public static function resolve(string $code): ?array
    {
        $code = trim($code);
        if ($code === '') {
            return null;
        }

        $student = Student::query()->active()->with('schoolClass:id,name')
            ->where(fn ($query) => $query->where('nis', $code)->orWhere('nisn', $code))
            ->first();
        if ($student !== null) {
            return self::row('siswa', $student->name, $student->schoolClass?->name ?? 'Siswa', studentId: $student->id);
        }

        $teacher = Teacher::query()->active()
            ->where(fn ($query) => $query->where('nip', $code)->orWhere('nuptk', $code))
            ->first();
        if ($teacher !== null) {
            return self::row('guru', $teacher->name, 'Guru', teacherId: $teacher->id);
        }

        $staff = Staff::query()->where('status', 'aktif')->where('nip', $code)->first();
        if ($staff !== null) {
            return self::row('tendik', $staff->name, $staff->position ?: 'Tendik', staffId: $staff->id);
        }

        return null;
    }

    /** @return array{member_type: string, student_id: ?int, teacher_id: ?int, staff_id: ?int, name: string, detail: ?string} */
    private static function row(string $type, string $name, ?string $detail, ?int $studentId = null, ?int $teacherId = null, ?int $staffId = null): array
    {
        return [
            'member_type' => $type,
            'student_id' => $studentId,
            'teacher_id' => $teacherId,
            'staff_id' => $staffId,
            'name' => $name,
            'detail' => $detail,
        ];
    }
}
