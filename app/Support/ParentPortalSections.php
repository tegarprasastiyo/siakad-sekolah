<?php

namespace App\Support;

use App\Models\AcademicYear;
use App\Models\DisciplinaryRecord;
use App\Models\Invoice;
use App\Models\ReportCard;
use App\Models\Student;

/**
 * Bagian tambahan portal orang tua dari modul lain (kedisiplinan, rapor, tagihan).
 * Setiap modul menambahkan ringkasannya di sini agar halaman "Anak Saya" tetap satu pintu.
 * Catatan konseling sengaja tidak pernah ditampilkan ke orang tua (BK-05).
 */
final class ParentPortalSections
{
    /** @return array<string, mixed> */
    public static function for(Student $child): array
    {
        $year = AcademicYear::active()->orderByDesc('start_date')->first();

        return array_filter([
            'discipline' => self::discipline($child, $year),
            'report_cards' => self::reportCards($child),
            'invoices' => self::invoices($child),
        ], fn ($section) => $section !== null);
    }

    /** @return array<string, mixed> Tagihan terbuka, urut jatuh tempo terdekat. */
    private static function invoices(Student $child): array
    {
        $open = Invoice::where('student_id', $child->id)->open()->orderBy('due_date')->get();

        return [
            'outstanding' => (int) $open->sum(fn (Invoice $invoice) => $invoice->remaining()),
            'items' => $open->take(5)->map(fn (Invoice $invoice) => [
                'id' => $invoice->id,
                'title' => $invoice->title,
                'due_date' => $invoice->due_date->toDateString(),
                'total' => $invoice->netAmount(),
                'paid' => $invoice->paid_amount,
                'status' => $invoice->isOverdue() ? 'Terlambat' : $invoice->statusLabel(),
            ])->values()->all(),
            'url' => '/anak-saya/tagihan?anak='.$child->id,
        ];
    }

    /** @return array<int, array<string, mixed>> Hanya rapor yang sudah final. */
    private static function reportCards(Student $child): array
    {
        return ReportCard::with('academicYear:id,name,semester')
            ->where('student_id', $child->id)
            ->where('status', 'final')
            ->orderByDesc('academic_year_id')
            ->get()
            ->map(fn (ReportCard $card) => [
                'id' => $card->id,
                'label' => 'Rapor '.($card->academicYear?->name ?? '').' — semester '.($card->academicYear?->semester ?? ''),
                'url' => '/anak-saya/rapor/'.$card->id,
            ])
            ->values()
            ->all();
    }

    /** @return array<string, mixed> */
    private static function discipline(Student $child, ?AcademicYear $year): array
    {
        $records = DisciplinaryRecord::with('violationType:id,name')
            ->where('student_id', $child->id)
            ->when($year, fn ($query) => $query->where('academic_year_id', $year->id))
            ->orderByDesc('occurred_on')
            ->orderByDesc('id')
            ->get();

        return [
            'points' => (int) $records->sum('points'),
            'records' => $records->take(20)->map(fn (DisciplinaryRecord $record) => [
                'id' => $record->id,
                'date' => $record->occurred_on->toDateString(),
                'violation' => $record->violationType?->name ?? '—',
                'points' => $record->points,
                'action_taken' => $record->action_taken,
            ])->values()->all(),
        ];
    }
}
