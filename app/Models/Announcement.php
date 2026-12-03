<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Announcement extends Model
{
    public const AUDIENCE_ALL = 'all';

    public const AUDIENCE_ROLE = 'role';

    public const AUDIENCE_CLASS = 'class';

    protected $fillable = [
        'title', 'content', 'audience_type', 'role_id', 'class_id',
        'published_at', 'created_by',
    ];

    protected function casts(): array
    {
        return [
            'published_at' => 'date',
        ];
    }

    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }

    public function schoolClass(): BelongsTo
    {
        return $this->belongsTo(SchoolClass::class, 'class_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function isPublished(): bool
    {
        return $this->published_at === null || $this->published_at->lte(now()->toDateString());
    }

    public function audienceLabel(): string
    {
        return match ($this->audience_type) {
            self::AUDIENCE_ROLE => 'Role: '.($this->role?->label ?? '-'),
            self::AUDIENCE_CLASS => 'Kelas: '.($this->schoolClass?->name ?? '-'),
            default => 'Semua warga sekolah',
        };
    }
}
