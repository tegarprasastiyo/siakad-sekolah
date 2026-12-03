<?php

namespace Tests\Support;

/**
 * Membangun berkas .xlsx minimal (entri "stored"/tanpa kompresi) untuk pengujian.
 * Tidak memakai ekstensi zip, sehingga dapat jalan di environment yang sama
 * dengan pembaca XlsxReader.
 */
final class XlsxFactory
{
    /**
     * @param  array<int, array<int, string>>  $rows  Baris berisi peta kolom 1-based => nilai.
     */
    public static function make(array $rows): string
    {
        $strings = [];
        $index = [];
        $sheetRows = '';

        foreach ($rows as $r => $cols) {
            ksort($cols);
            $cells = '';

            foreach ($cols as $col => $value) {
                $ref = self::colLetter($col).($r + 1);

                if (is_numeric($value) && $value !== '' && ! preg_match('/^0\d/', $value)) {
                    $cells .= '<c r="'.$ref.'"><v>'.$value.'</v></c>';

                    continue;
                }

                if (! isset($index[$value])) {
                    $index[$value] = count($strings);
                    $strings[] = $value;
                }

                $cells .= '<c r="'.$ref.'" t="s"><v>'.$index[$value].'</v></c>';
            }

            $sheetRows .= '<row r="'.($r + 1).'">'.$cells.'</row>';
        }

        $sst = '<?xml version="1.0" encoding="UTF-8"?>'
            .'<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="'.count($strings).'" uniqueCount="'.count($strings).'">';

        foreach ($strings as $s) {
            $sst .= '<si><t xml:space="preserve">'.htmlspecialchars($s, ENT_XML1).'</t></si>';
        }

        $sst .= '</sst>';

        $sheet = '<?xml version="1.0" encoding="UTF-8"?>'
            .'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
            .'<sheetData>'.$sheetRows.'</sheetData></worksheet>';

        return self::zip([
            'xl/sharedStrings.xml' => $sst,
            'xl/worksheets/sheet1.xml' => $sheet,
        ]);
    }

    private static function colLetter(int $col): string
    {
        $letters = '';

        while ($col > 0) {
            $col--;
            $letters = chr(65 + ($col % 26)).$letters;
            $col = intdiv($col, 26);
        }

        return $letters;
    }

    /**
     * @param  array<string, string>  $entries
     */
    private static function zip(array $entries): string
    {
        $local = '';
        $central = '';
        $offset = 0;
        $count = 0;

        foreach ($entries as $name => $data) {
            $crc = crc32($data);
            $len = strlen($data);
            $nameLen = strlen($name);

            $header = "PK\x03\x04"
                .pack('v', 20)   // versi minimum
                .pack('v', 0)    // flag
                .pack('v', 0)    // metode: stored
                .pack('v', 0)    // mod time
                .pack('v', 0)    // mod date
                .pack('V', $crc)
                .pack('V', $len)
                .pack('V', $len)
                .pack('v', $nameLen)
                .pack('v', 0)
                .$name;

            $local .= $header.$data;

            $central .= "PK\x01\x02"
                .pack('v', 20)
                .pack('v', 20)
                .pack('v', 0)
                .pack('v', 0)
                .pack('v', 0)
                .pack('v', 0)
                .pack('V', $crc)
                .pack('V', $len)
                .pack('V', $len)
                .pack('v', $nameLen)
                .pack('v', 0)
                .pack('v', 0)
                .pack('v', 0)
                .pack('v', 0)
                .pack('V', 0)
                .pack('V', $offset)
                .$name;

            $offset += strlen($header) + $len;
            $count++;
        }

        $eocd = "PK\x05\x06"
            .pack('v', 0)
            .pack('v', 0)
            .pack('v', $count)
            .pack('v', $count)
            .pack('V', strlen($central))
            .pack('V', $offset)
            .pack('v', 0);

        return $local.$central.$eocd;
    }
}
