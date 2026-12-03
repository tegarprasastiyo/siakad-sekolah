<?php

namespace Tests\Unit;

use App\Support\XlsxReader;
use Tests\Support\XlsxFactory;
use Tests\TestCase;

class XlsxReaderTest extends TestCase
{
    public function test_it_reads_rows_and_shared_strings(): void
    {
        $binary = XlsxFactory::make([
            [1 => 'Nama', 2 => 'NUPTK', 3 => 'Umur'],
            [1 => 'Budi Santoso', 2 => '1234567890', 3 => 25],
            [1 => 'Siti Rahmah', 2 => '', 3 => 30],
        ]);

        $grid = (new XlsxReader)->read($binary);

        $this->assertCount(3, $grid);
        $this->assertSame([1 => 'Nama', 2 => 'NUPTK', 3 => 'Umur'], $grid[0]);
        $this->assertSame('Budi Santoso', $grid[1][1]);
        $this->assertSame('1234567890', $grid[1][2]);
        $this->assertSame('25', $grid[1][3]);
        $this->assertSame('Siti Rahmah', $grid[2][1]);
    }

    public function test_it_fills_column_gaps_up_to_the_last_cell(): void
    {
        $binary = XlsxFactory::make([
            [1 => 'A', 3 => 'C'],
        ]);

        $grid = (new XlsxReader)->read($binary);

        $this->assertSame([1 => 'A', 2 => '', 3 => 'C'], $grid[0]);
    }

    public function test_it_returns_empty_grid_for_non_xlsx_content(): void
    {
        $this->assertSame([], (new XlsxReader)->read('bukan berkas xlsx'));
    }

    public function test_column_reference_conversion(): void
    {
        $reader = new XlsxReader;

        $this->assertSame(1, $reader->columnFromRef('A1'));
        $this->assertSame(26, $reader->columnFromRef('Z9'));
        $this->assertSame(27, $reader->columnFromRef('AA1'));
        $this->assertSame(28, $reader->columnFromRef('AB1'));
    }
}
