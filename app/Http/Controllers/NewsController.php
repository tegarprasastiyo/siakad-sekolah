<?php

namespace App\Http\Controllers;

use App\Models\News;
use App\Services\ActivityLogger;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class NewsController extends Controller
{
    /**
     * @return array<string, mixed>
     */
    private function rules(bool $creating): array
    {
        return [
            'title' => ['required', 'string', 'max:200'],
            'slug' => ['nullable', 'string', 'max:200'],
            'category' => ['nullable', 'string', 'max:80'],
            'excerpt' => ['nullable', 'string', 'max:500'],
            'body' => ['nullable', 'string'],
            'cover' => [
                'nullable',
                'file',
                'mimetypes:image/jpeg,image/png,image/webp',
                'max:4096',
            ],
            'remove_cover' => ['nullable', 'in:0,1'],
            'is_published' => ['nullable', 'boolean'],
            'published_at' => ['nullable', 'date'],
        ];
    }

    public function index(Request $request): Response
    {
        $user = $request->user();

        $news = News::query()
            ->with('author:id,name')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (News $item): array => [
                ...$item->toCard(),
                'body' => $item->body,
                'is_published' => $item->is_published,
                'is_public' => $item->is_published
                    && ($item->published_at === null || $item->published_at->isPast()),
                'author' => $item->author?->only(['id', 'name']),
                'url' => '/berita/'.$item->slug,
            ]);

        $categories = News::query()
            ->whereNotNull('category')
            ->distinct()
            ->orderBy('category')
            ->pluck('category')
            ->values();

        return Inertia::render('settings/berita', [
            'news' => $news,
            'categories' => $categories,
            'can' => [
                'create' => $user?->hasPermissionTo('settings.update') ?? false,
                'update' => $user?->hasPermissionTo('settings.update') ?? false,
                'delete' => $user?->hasPermissionTo('settings.update') ?? false,
            ],
        ]);
    }

    public function preview(News $news): Response
    {
        return Inertia::render('berita/show', [
            'article' => [
                ...$news->toCard(),
                'body' => $news->body,
                'author' => $news->author?->only(['id', 'name']),
            ],
            'related' => [],
            'isPreview' => true,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate($this->rules(true));

        $news = new News;
        $news->slug = $this->uniqueSlug($data['slug'] ?? $data['title']);
        $news->fill([
            ...$this->payload($data),
            'author_id' => $request->user()?->id,
        ]);
        $news->cover_path = $this->storeCover($request, null);
        $news->save();

        ActivityLogger::log('create', "Menambah berita {$news->title}", $news, 'news');

        return redirect()->back()->with('success', 'Berita berhasil disimpan.');
    }

    public function update(Request $request, News $news): RedirectResponse
    {
        $data = $request->validate($this->rules(false));

        $news->fill($this->payload($data));

        $slug = $data['slug'] ?? null;

        if (is_string($slug) && trim($slug) !== '') {
            $news->slug = $this->uniqueSlug($slug, $news->id);
        }

        $news->cover_path = $this->storeCover($request, $news->cover_path);

        $news->save();

        ActivityLogger::log('update', "Memperbarui berita {$news->title}", $news, 'news');

        return redirect()->back()->with('success', 'Berita berhasil diperbarui.');
    }

    public function destroy(News $news): RedirectResponse
    {
        if ($news->cover_path) {
            Storage::disk('public')->delete($news->cover_path);
        }

        $news->delete();

        ActivityLogger::log('delete', 'Menghapus berita', null, 'news');

        return redirect()->back()->with('success', 'Berita berhasil dihapus.');
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function payload(array $data): array
    {
        $isPublished = (bool) ($data['is_published'] ?? false);
        $publishedAt = $data['published_at'] ?? null;

        if ($isPublished) {
            if (is_string($publishedAt) && trim($publishedAt) === '') {
                $publishedAt = now();
            } elseif ($publishedAt === null) {
                $publishedAt = now();
            }
        } else {
            $publishedAt = null;
        }

        return [
            'title' => $data['title'],
            'category' => $data['category'] ?? null,
            'excerpt' => $data['excerpt'] ?? null,
            'body' => $data['body'] ?? null,
            'is_published' => $isPublished,
            'published_at' => $publishedAt,
        ];
    }

    /**
     * Ganti / hapus gambar sampul sesuai request dan kembalikan path tersimpan.
     */
    private function storeCover(Request $request, ?string $current): ?string
    {
        $file = $request->file('cover');

        if ($file instanceof UploadedFile) {
            if ($current) {
                Storage::disk('public')->delete($current);
            }

            $stored = $file->store('news', 'public');

            return is_string($stored) ? $stored : null;
        }

        if ($request->boolean('remove_cover') && $current) {
            Storage::disk('public')->delete($current);

            return null;
        }

        return $current;
    }

    /**
     * Buat slug unik (abaikan record yang sedang diperbarui).
     */
    private function uniqueSlug(string $source, ?int $ignoreId = null): string
    {
        $base = Str::slug($source);

        if ($base === '') {
            $base = 'berita';
        }

        $slug = $base;
        $counter = 1;

        while (
            News::query()
                ->where('slug', $slug)
                ->when(
                    $ignoreId !== null,
                    fn (Builder $query): Builder => $query->where('id', '!=', $ignoreId),
                )
                ->exists()
        ) {
            $slug = $base.'-'.(++$counter);
        }

        return $slug;
    }
}
