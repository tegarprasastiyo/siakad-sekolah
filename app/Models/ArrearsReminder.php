<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ArrearsReminder extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['student_id', 'sent_by', 'total_outstanding', 'recipients'];

    protected function casts(): array
    {
        return [
            'total_outstanding' => 'integer',
            'recipients' => 'integer',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }
}
