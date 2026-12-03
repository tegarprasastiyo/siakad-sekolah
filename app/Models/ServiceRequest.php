<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $student_id
 * @property int|null $requested_by
 * @property string $type
 * @property string $purpose
 * @property string|null $details
 * @property string $status
 * @property string|null $response_note
 * @property int|null $school_letter_id
 * @property Carbon|null $processed_at
 * @property Carbon|null $completed_at
 */
class ServiceRequest extends Model
{
    public const TYPES = [
        'keterangan_aktif' => 'Surat keterangan aktif',
        'legalisir' => 'Legalisir dokumen',
        'izin' => 'Surat izin',
        'lainnya' => 'Layanan lainnya',
    ];

    public const STATUS_LABELS = [
        'diajukan' => 'Diajukan',
        'diproses' => 'Diproses',
        'selesai' => 'Selesai',
        'ditolak' => 'Ditolak',
    ];

    /** Jenis yang langsung dibuatkan dari format Surat Digital dengan kode yang sama. */
    public const LETTER_TEMPLATES = ['keterangan_aktif' => 'keterangan_aktif'];

    protected $fillable = ['student_id', 'requested_by', 'type', 'purpose', 'details'];

    protected function casts(): array
    {
        return [
            'processed_at' => 'datetime',
            'completed_at' => 'datetime',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by');
    }

    public function handler(): BelongsTo
    {
        return $this->belongsTo(User::class, 'handled_by');
    }

    public function letter(): BelongsTo
    {
        return $this->belongsTo(SchoolLetter::class, 'school_letter_id');
    }

    public function isOpen(): bool
    {
        return in_array($this->status, ['diajukan', 'diproses'], true);
    }
}
