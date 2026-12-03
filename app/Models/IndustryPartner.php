<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class IndustryPartner extends Model
{
    protected $fillable = [
        'name', 'sector', 'address', 'contact_person', 'phone', 'email',
        'mou_number', 'mou_until', 'is_active', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'mou_until' => 'date:Y-m-d',
            'is_active' => 'boolean',
        ];
    }

    public function internships(): HasMany
    {
        return $this->hasMany(Internship::class);
    }

    public function alumni(): HasMany
    {
        return $this->hasMany(Alumnus::class);
    }
}
