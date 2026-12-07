<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class LibraryBook extends Model
{
    protected $fillable = [
        'code', 'title', 'author', 'publisher', 'published_year', 'isbn',
        'category', 'shelf', 'copies', 'notes',
    ];

    protected function casts(): array
    {
        return ['published_year' => 'integer', 'copies' => 'integer'];
    }

    public function loans(): HasMany
    {
        return $this->hasMany(LibraryLoan::class);
    }

    public function activeLoans(): HasMany
    {
        return $this->loans()->whereNull('returned_on');
    }
}
