<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LibraryVisit extends Model
{
    public const MEMBER_TYPES = ['siswa' => 'Siswa', 'guru' => 'Guru', 'tendik' => 'Tendik', 'tamu' => 'Tamu'];

    public const PURPOSES = [
        'Membaca' => 'Membaca',
        'Meminjam / mengembalikan buku' => 'Meminjam / mengembalikan buku',
        'Mengerjakan tugas' => 'Mengerjakan tugas',
        'Mencari referensi' => 'Mencari referensi',
        'Lainnya' => 'Lainnya',
    ];

    protected $fillable = [
        'member_type', 'student_id', 'teacher_id', 'staff_id', 'name', 'detail',
        'purpose', 'method', 'visited_at', 'recorded_by',
    ];

    protected function casts(): array
    {
        return ['visited_at' => 'datetime'];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function recorder(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}
