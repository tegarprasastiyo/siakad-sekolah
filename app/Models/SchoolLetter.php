<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SchoolLetter extends Model
{
    protected $fillable = [
        'type', 'agenda_number', 'letter_number', 'sequence_number', 'classification_code', 'letter_date', 'received_sent_date',
        'counterparty', 'subject', 'status', 'notes', 'attachment_path', 'attachment_name',
        'template_key', 'letter_data', 'created_by',
    ];

    protected function casts(): array
    {
        return [
            'letter_date' => 'date',
            'received_sent_date' => 'date',
            'letter_data' => 'array',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
