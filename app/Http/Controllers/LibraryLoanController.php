<?php

namespace App\Http\Controllers;

use App\Models\LibraryBook;
use App\Models\LibraryLoan;
use App\Services\ActivityLogger;
use App\Support\LibraryMember;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Perpustakaan: daftar peminjaman buku, pengembalian, dan perpanjangan.
 */
class LibraryLoanController extends Controller
{
    /** Batas buku yang boleh dipinjam bersamaan. */
    private const MAX_OPEN_LOANS = ['siswa' => 3, 'guru' => 10, 'tendik' => 10];

    private const MAX_LOAN_DAYS = 60;

    private const EXTEND_DAYS = 7;

    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', '');
        $today = today()->toDateString();

        $loans = LibraryLoan::query()
            ->with('book:id,code,title')
            ->when($search !== '', fn ($query) => $query->where(fn ($inner) => $inner
                ->where('borrower_name', 'like', "%{$search}%")
                ->orWhereHas('book', fn ($books) => $books->where('title', 'like', "%{$search}%")->orWhere('code', 'like', "%{$search}%"))))
            ->when($status === 'dipinjam', fn ($query) => $query->whereNull('returned_on')->where('due_on', '>=', $today))
            ->when($status === 'terlambat', fn ($query) => $query->overdue())
            ->when($status === 'kembali', fn ($query) => $query->whereNotNull('returned_on'))
            ->orderByRaw('CASE WHEN returned_on IS NULL THEN 0 ELSE 1 END')
            ->orderByRaw('CASE WHEN returned_on IS NULL THEN due_on END')
            ->orderByDesc('returned_on')
            ->orderByDesc('id')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (LibraryLoan $loan) => [
                'id' => $loan->id,
                'book' => $loan->book ? ['code' => $loan->book->code, 'title' => $loan->book->title] : null,
                'member_type' => $loan->member_type,
                'borrower_name' => $loan->borrower_name,
                'borrower_detail' => $loan->borrower_detail,
                'borrowed_on' => $loan->borrowed_on->toDateString(),
                'due_on' => $loan->due_on->toDateString(),
                'returned_on' => $loan->returned_on?->toDateString(),
                'status' => $loan->status(),
                'days_late' => $this->daysLate($loan),
                'notes' => $loan->notes,
            ]);

        return Inertia::render('library/loans', [
            'loans' => $loans,
            'filters' => ['search' => $search, 'status' => $status],
            'counts' => [
                'dipinjam' => LibraryLoan::query()->open()->count(),
                'terlambat' => LibraryLoan::query()->overdue()->count(),
                'kembali_bulan_ini' => LibraryLoan::query()->whereNotNull('returned_on')
                    ->whereBetween('returned_on', [today()->startOfMonth()->toDateString(), today()->endOfMonth()->toDateString()])->count(),
            ],
            'statuses' => RoomController::options(LibraryLoan::STATUSES),
            'books' => LibraryBook::query()->withCount('activeLoans')->orderBy('title')->get(['id', 'code', 'title', 'copies'])
                ->filter(fn (LibraryBook $book) => $book->copies > $book->active_loans_count)
                ->map(fn (LibraryBook $book) => [
                    'value' => (string) $book->id,
                    'label' => "{$book->title} — {$book->code} (tersedia ".($book->copies - $book->active_loans_count).')',
                ])->values(),
            'today' => $today,
            'default_due' => today()->addDays(self::EXTEND_DAYS)->toDateString(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'member_code' => ['required', 'string', 'max:50'],
            'library_book_id' => ['required', 'integer', 'exists:library_books,id'],
            'borrowed_on' => ['required', 'date', 'before_or_equal:today'],
            'due_on' => ['required', 'date', 'after_or_equal:borrowed_on'],
            'notes' => ['nullable', 'string', 'max:500'],
        ], [
            'member_code.required' => 'Pindai kartu atau ketik NIS/NIP peminjam.',
            'borrowed_on.before_or_equal' => 'Tanggal pinjam tidak boleh di masa depan.',
            'due_on.after_or_equal' => 'Jatuh tempo tidak boleh sebelum tanggal pinjam.',
        ]);

        if (CarbonImmutable::parse($data['borrowed_on'])->diffInDays(CarbonImmutable::parse($data['due_on'])) > self::MAX_LOAN_DAYS) {
            throw ValidationException::withMessages(['due_on' => 'Lama pinjam paling lama '.self::MAX_LOAN_DAYS.' hari.']);
        }

        $member = LibraryMember::resolve($data['member_code']);
        if ($member === null) {
            throw ValidationException::withMessages(['member_code' => 'Nomor tidak dikenali. Gunakan NIS/NISN siswa aktif atau NIP/NUPTK guru dan tendik.']);
        }

        $loan = DB::transaction(function () use ($data, $member, $request) {
            // Kunci baris buku agar dua petugas tidak meminjamkan eksemplar terakhir bersamaan.
            $book = LibraryBook::query()->lockForUpdate()->findOrFail($data['library_book_id']);
            if ($book->activeLoans()->count() >= $book->copies) {
                throw ValidationException::withMessages(['library_book_id' => 'Semua eksemplar buku ini sedang dipinjam.']);
            }

            $memberLoans = LibraryLoan::query()->open()
                ->where('member_type', $member['member_type'])
                ->where('student_id', $member['student_id'])
                ->where('teacher_id', $member['teacher_id'])
                ->where('staff_id', $member['staff_id']);
            if ((clone $memberLoans)->where('library_book_id', $book->id)->exists()) {
                throw ValidationException::withMessages(['library_book_id' => "{$member['name']} masih meminjam buku ini."]);
            }
            $limit = self::MAX_OPEN_LOANS[$member['member_type']];
            if ($memberLoans->count() >= $limit) {
                throw ValidationException::withMessages(['member_code' => "{$member['name']} sudah meminjam {$limit} buku. Kembalikan dulu salah satunya."]);
            }

            return LibraryLoan::create([
                'library_book_id' => $book->id,
                'member_type' => $member['member_type'],
                'student_id' => $member['student_id'],
                'teacher_id' => $member['teacher_id'],
                'staff_id' => $member['staff_id'],
                'borrower_name' => $member['name'],
                'borrower_detail' => $member['detail'],
                'borrowed_on' => $data['borrowed_on'],
                'due_on' => $data['due_on'],
                'notes' => $data['notes'] ?? null,
                'lent_by' => $request->user()->id,
            ]);
        });

        $loan->load('book:id,title');
        ActivityLogger::log('create', "Meminjamkan {$loan->book->title} kepada {$loan->borrower_name}", $loan, 'library');

        return redirect()->back()->with('success', "Buku dipinjamkan kepada {$loan->borrower_name}, kembali paling lambat {$loan->due_on->format('d/m/Y')}.");
    }

    public function returnBook(Request $request, LibraryLoan $loan): RedirectResponse
    {
        if ($loan->returned_on !== null) {
            return redirect()->back()->with('error', 'Buku ini sudah tercatat kembali.');
        }

        $late = $this->daysLate($loan);
        $loan->update(['returned_on' => today(), 'received_by' => $request->user()->id]);
        $loan->load('book:id,title');
        ActivityLogger::log('update', "Menerima pengembalian {$loan->book?->title} dari {$loan->borrower_name}", $loan, 'library');

        return redirect()->back()->with('success', $late > 0
            ? "Buku diterima kembali, terlambat {$late} hari."
            : 'Buku diterima kembali tepat waktu.');
    }

    public function extend(LibraryLoan $loan): RedirectResponse
    {
        if ($loan->returned_on !== null) {
            return redirect()->back()->with('error', 'Buku yang sudah kembali tidak bisa diperpanjang.');
        }

        $from = $loan->due_on->lt(today()) ? today() : $loan->due_on;
        $newDue = $from->copy()->addDays(self::EXTEND_DAYS);
        if ($loan->borrowed_on->diffInDays($newDue) > self::MAX_LOAN_DAYS) {
            return redirect()->back()->with('error', 'Lama pinjam sudah mencapai batas '.self::MAX_LOAN_DAYS.' hari.');
        }

        $loan->update(['due_on' => $newDue]);
        ActivityLogger::log('update', "Memperpanjang pinjaman {$loan->borrower_name} sampai {$newDue->format('d/m/Y')}", $loan, 'library');

        return redirect()->back()->with('success', "Pinjaman diperpanjang sampai {$newDue->format('d/m/Y')}.");
    }

    public function destroy(LibraryLoan $loan): RedirectResponse
    {
        $loan->delete();
        ActivityLogger::log('delete', "Menghapus catatan pinjaman {$loan->borrower_name} ({$loan->borrowed_on->format('d/m/Y')})", null, 'library');

        return redirect()->back()->with('success', 'Catatan peminjaman dihapus.');
    }

    private function daysLate(LibraryLoan $loan): int
    {
        $end = $loan->returned_on ?? today();

        return max(0, (int) $loan->due_on->diffInDays($end, false));
    }
}
