<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class News extends Model
{
    protected $fillable = [
        'title', 'slug', 'category', 'excerpt', 'body', 'cover_path',
        'author_id', 'is_published', 'published_at',
    ];

    protected $casts = [
        'is_published' => 'boolean',
        'published_at' => 'datetime',
    ];

    protected $appends = ['cover_url'];

    public function getRouteKeyName(): string
    {
        return 'slug';
    }

    /**
     * URL publik gambar sampul (relatif ke /storage).
     *
     * @return Attribute<string|null, never>
     */
    protected function coverUrl(): Attribute
    {
        return Attribute::make(
            get: fn (): ?string => $this->cover_path ? '/storage/'.$this->cover_path : null,
        );
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    /**
     * Berita yang tampil di situs publik (sudah diterbitkan & tanggalnya tiba).
     *
     * @param  Builder<News>  $query
     * @return Builder<News>
     */
    public function scopePublished(Builder $query): Builder
    {
        return $query
            ->where('is_published', true)
            ->where(function (Builder $q): void {
                $q->whereNull('published_at')->orWhere('published_at', '<=', now());
            });
    }

    /**
     * Urutan terbaru berdasarkan tanggal terbit (fallback ke created_at), stabil dengan id.
     *
     * @param  Builder<News>  $query
     * @return Builder<News>
     */
    public function scopeLatestFirst(Builder $query): Builder
    {
        return $query
            ->orderByRaw('COALESCE(published_at, created_at) DESC')
            ->orderByDesc('id');
    }

    /**
     * Perkiraan waktu baca (menit) berdasarkan jumlah kata isi berita.
     */
    public function readingTime(): int
    {
        $text = trim(strip_tags((string) $this->body));
        $words = $text === '' ? 0 : count(preg_split('/\s+/', $text) ?: []);

        return max(1, (int) ceil($words / 200));
    }

    /**
     * Bentuk ringkas berita untuk kartu di daftar/beranda.
     *
     * @return array<string, mixed>
     */
    public function toCard(): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'slug' => $this->slug,
            'category' => $this->category,
            'excerpt' => $this->excerpt,
            'cover_url' => $this->cover_url,
            'published_at' => $this->published_at?->toDateString(),
            'created_at' => $this->created_at?->toDateString(),
            'reading_time' => $this->readingTime(),
        ];
    }
}
