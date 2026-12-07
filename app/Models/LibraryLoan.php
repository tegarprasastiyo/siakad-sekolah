<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LibraryLoan extends Model
{
    public const STATUSES = ['dipinjam' => 'Dipinjam', 'terlambat' => 'Terlambat', 'kembali' => 'Sudah kembali'];

    protected $fillable = [
        'library_book_id', 'member_type', 'student_id', 'teacher_id', 'staff_id',
        'borrower_name', 'borrower_detail', 'borrowed_on', 'due_on', 'returned_on',
        'notes', 'lent_by', 'received_by',
    ];

    protected function casts(): array
    {
        return ['borrowed_on' => 'date', 'due_on' => 'date', 'returned_on' => 'date'];
    }

    public function book(): BelongsTo
    {
        return $this->belongsTo(LibraryBook::class, 'library_book_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function scopeOpen(Builder $query): Builder
    {
        return $query->whereNull('returned_on');
    }

    public function scopeOverdue(Builder $query): Builder
    {
        return $query->whereNull('returned_on')->where('due_on', '<', now()->toDateString());
    }

    public function status(): string
    {
        if ($this->returned_on !== null) {
            return 'kembali';
        }

        return $this->due_on->lt(today()) ? 'terlambat' : 'dipinjam';
    }
}
