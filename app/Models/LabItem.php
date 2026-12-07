<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class LabItem extends Model
{
    protected $fillable = ['room_id', 'name', 'specification', 'unit', 'required_quantity', 'notes'];

    protected function casts(): array
    {
        return ['required_quantity' => 'integer'];
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }

    public function requests(): HasMany
    {
        return $this->hasMany(LabRequest::class);
    }

    public function units(): HasMany
    {
        return $this->hasMany(LabItemUnit::class);
    }
}
