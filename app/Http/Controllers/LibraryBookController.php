<?php

namespace App\Http\Controllers;

use App\Models\LibraryBook;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Perpustakaan: katalog buku beserta jumlah eksemplar yang tersedia.
 */
class LibraryBookController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $category = trim((string) $request->query('kategori', ''));

        $books = LibraryBook::query()
            ->withCount('activeLoans')
            ->when($search !== '', fn ($query) => $query->where(fn ($inner) => $inner
                ->where('title', 'like', "%{$search}%")
                ->orWhere('code', 'like', "%{$search}%")
                ->orWhere('author', 'like', "%{$search}%")
                ->orWhere('isbn', 'like', "%{$search}%")))
            ->when($category !== '', fn ($query) => $query->where('category', $category))
            ->orderBy('title')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (LibraryBook $book) => [
                ...$book->only(['id', 'code', 'title', 'author', 'publisher', 'published_year', 'isbn', 'category', 'shelf', 'copies', 'notes']),
                'on_loan' => (int) $book->active_loans_count,
                'available' => max(0, $book->copies - (int) $book->active_loans_count),
            ]);

        return Inertia::render('library/books', [
            'books' => $books,
            'filters' => ['search' => $search, 'kategori' => $category],
            'categories' => LibraryBook::query()->whereNotNull('category')->distinct()->orderBy('category')->pluck('category')
                ->map(fn (string $name) => ['value' => $name, 'label' => $name]),
            'totals' => [
                'titles' => LibraryBook::query()->count(),
                'copies' => (int) LibraryBook::query()->sum('copies'),
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $book = LibraryBook::create($this->validated($request));
        ActivityLogger::log('create', "Menambahkan buku {$book->title} ({$book->code})", $book, 'library');

        return redirect()->back()->with('success', 'Buku ditambahkan ke katalog.');
    }

    public function update(Request $request, LibraryBook $book): RedirectResponse
    {
        $data = $this->validated($request, $book);
        $onLoan = $book->activeLoans()->count();
        if ($data['copies'] < $onLoan) {
            throw ValidationException::withMessages(['copies' => "Sedang dipinjam {$onLoan} eksemplar; jumlah eksemplar tidak boleh kurang dari itu."]);
        }

        $book->update($data);
        ActivityLogger::log('update', "Memperbarui buku {$book->title} ({$book->code})", $book, 'library');

        return redirect()->back()->with('success', 'Data buku diperbarui.');
    }

    public function destroy(LibraryBook $book): RedirectResponse
    {
        if ($book->loans()->exists()) {
            return redirect()->back()->with('error', 'Buku ini punya riwayat peminjaman, jadi tidak bisa dihapus.');
        }

        $book->delete();
        ActivityLogger::log('delete', "Menghapus buku {$book->title} ({$book->code})", null, 'library');

        return redirect()->back()->with('success', 'Buku dihapus dari katalog.');
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, ?LibraryBook $book = null): array
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:50', 'regex:/^[A-Za-z0-9.\-\/]+$/', Rule::unique('library_books', 'code')->ignore($book?->id)],
            'title' => ['required', 'string', 'max:255'],
            'author' => ['nullable', 'string', 'max:150'],
            'publisher' => ['nullable', 'string', 'max:150'],
            'published_year' => ['nullable', 'integer', 'between:1800,'.(now()->year + 1)],
            'isbn' => ['nullable', 'string', 'max:20', 'regex:/^[0-9Xx\-\s]+$/'],
            'category' => ['nullable', 'string', 'max:100'],
            'shelf' => ['nullable', 'string', 'max:50'],
            'copies' => ['required', 'integer', 'between:1,9999'],
            'notes' => ['nullable', 'string', 'max:500'],
        ], [
            'code.regex' => 'Kode buku hanya boleh huruf, angka, titik, garis miring, dan tanda hubung.',
            'isbn.regex' => 'ISBN hanya boleh angka, X, spasi, dan tanda hubung.',
        ]);
        $data['code'] = strtoupper(trim($data['code']));
        $data['copies'] = (int) $data['copies'];

        return $data;
    }
}
