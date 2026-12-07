<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Major extends Model
{
    protected $fillable = ['code', 'name', 'description', 'pmb_image_path', 'head_teacher_id'];

    /** Kepala Jurusan (kajur). */
    public function headTeacher(): BelongsTo
    {
        return $this->belongsTo(Teacher::class, 'head_teacher_id');
    }

    public function classes(): HasMany
    {
        return $this->hasMany(SchoolClass::class);
    }
}
