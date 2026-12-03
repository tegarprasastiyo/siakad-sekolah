<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * @property int $id
 * @property string $title
 * @property string $category
 * @property string|null $description
 * @property string $audience
 * @property string $file_path
 * @property string $original_name
 * @property string $mime_type
 * @property int $size
 */
class Document extends Model
{
    public const DISK = 'local';

    public const CATEGORIES = [
        'kurikulum' => 'Kurikulum',
        'sk' => 'Surat keputusan',
        'sop' => 'SOP',
        'peraturan' => 'Peraturan & tata tertib',
        'administrasi' => 'Administrasi',
        'keuangan' => 'Keuangan',
        'kesiswaan' => 'Kesiswaan',
        'lainnya' => 'Lainnya',
    ];

    public const AUDIENCES = [
        'gtk' => 'Semua GTK',
        'semua' => 'Semua pengguna (termasuk murid & orang tua)',
        'peran' => 'Peran tertentu',
    ];

    /** Jenis yang aman ditampilkan langsung di peramban. */
    public const PREVIEWABLE = ['application/pdf', 'image/jpeg', 'image/png'];

    protected $fillable = ['title', 'category', 'description', 'audience'];

    protected $hidden = ['file_path'];

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class);
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        if ($user->hasPermissionTo('documents.manage')) {
            return $query;
        }

        $roleIds = $user->roles()->pluck('roles.id');
        $isStaff = $user->roles()->whereIn('name', StaffAttendance::GTK_ROLES)->exists();

        return $query->where(function (Builder $visible) use ($roleIds, $isStaff) {
            $visible->where('audience', 'semua')
                ->when($isStaff, fn (Builder $q) => $q->orWhere('audience', 'gtk'))
                ->orWhere(fn (Builder $q) => $q->where('audience', 'peran')
                    ->whereHas('roles', fn (Builder $roles) => $roles->whereIn('roles.id', $roleIds)));
        });
    }

    public function isPreviewable(): bool
    {
        return in_array($this->mime_type, self::PREVIEWABLE, true);
    }
}
