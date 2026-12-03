<?php

namespace App\Http\Controllers;

use App\Models\News;
use Inertia\Inertia;
use Inertia\Response;

class PublicNewsController extends Controller
{
    public function index(): Response
    {
        $news = News::query()
            ->published()
            ->latestFirst()
            ->paginate(9)
            ->withQueryString()
            ->through(fn (News $item): array => $item->toCard());

        return Inertia::render('berita/index', [
            'news' => $news,
        ]);
    }

    public function show(News $news): Response
    {
        abort_unless(
            $news->is_published
                && ($news->published_at === null || $news->published_at->isPast()),
            404,
        );

        $related = News::query()
            ->published()
            ->where('id', '!=', $news->id)
            ->latestFirst()
            ->limit(3)
            ->get()
            ->map(fn (News $item): array => $item->toCard())
            ->all();

        return Inertia::render('berita/show', [
            'article' => [
                ...$news->toCard(),
                'body' => $news->body,
                'author' => $news->author?->only(['id', 'name']),
            ],
            'related' => $related,
        ]);
    }
}
