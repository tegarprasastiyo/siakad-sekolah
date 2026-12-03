<?php

namespace App\Support;

use DOMDocument;

/**
 * Pembaca minimal berkas .xlsx tanpa ekstensi `zip`.
 *
 * Berkas .xlsx adalah arsip ZIP berisi XML. Kelas ini membaca central directory
 * ZIP secara manual lalu meng-inflate (deflate) entri yang dibutuhkan memakai
 * `gzinflate`. Hal ini agar impor tetap bekerja pada environment tanpa ext-zip.
 */
final class XlsxReader
{
    private const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';

    /**
     * Baca satu lembar kerja menjadi grid baris.
     *
     * @return array<int, array<int, string>> Baris (0-based) berisi peta kolom 1-based => nilai.
     */
    public function read(string $binary, string $sheetPath = 'xl/worksheets/sheet1.xml'): array
    {
        $sheetXml = $this->zipRead($binary, $sheetPath);

        if ($sheetXml === '') {
            return [];
        }

        $sharedXml = $this->zipRead($binary, 'xl/sharedStrings.xml');
        $strings = $sharedXml !== '' ? $this->parseSharedStrings($sharedXml) : [];

        $doc = new DOMDocument;
        if (! @$doc->loadXML($sheetXml, LIBXML_NONET)) {
            return [];
        }

        $rows = [];

        foreach ($doc->getElementsByTagNameNS(self::NS, 'row') as $rowNode) {
            $cells = [];
            $maxCol = 0;

            foreach ($rowNode->getElementsByTagNameNS(self::NS, 'c') as $cellNode) {
                $col = $this->columnFromRef($cellNode->getAttribute('r'));

                if ($col === 0) {
                    continue;
                }

                $type = $cellNode->getAttribute('t');
                $value = '';

                if ($type === 's') {
                    $index = (int) ($cellNode->getElementsByTagNameNS(self::NS, 'v')->item(0)->textContent ?? -1);
                    $value = $strings[$index] ?? '';
                } elseif ($type === 'inlineStr') {
                    $value = $cellNode->getElementsByTagNameNS(self::NS, 't')->item(0)->textContent ?? '';
                } elseif ($node = $cellNode->getElementsByTagNameNS(self::NS, 'v')->item(0)) {
                    $value = $node->textContent;
                }

                $cells[$col] = $value;
                $maxCol = max($maxCol, $col);
            }

            if ($maxCol === 0) {
                continue;
            }

            $row = [];
            for ($i = 1; $i <= $maxCol; $i++) {
                $row[$i] = $cells[$i] ?? '';
            }

            $rows[] = $row;
        }

        return $rows;
    }

    /**
     * Ubah referensi sel (mis. "AB12") menjadi nomor kolom 1-based.
     */
    public function columnFromRef(string $ref): int
    {
        $letters = strtoupper((string) preg_replace('/\d/', '', $ref));
        $col = 0;

        for ($i = 0, $len = strlen($letters); $i < $len; $i++) {
            $col = $col * 26 + (ord($letters[$i]) - 64);
        }

        return $col;
    }

    /**
     * @return array<int, string>
     */
    private function parseSharedStrings(string $xml): array
    {
        $doc = new DOMDocument;
        if (! @$doc->loadXML($xml, LIBXML_NONET)) {
            return [];
        }

        $strings = [];

        foreach ($doc->getElementsByTagNameNS(self::NS, 'si') as $node) {
            $text = '';

            foreach ($node->getElementsByTagNameNS(self::NS, 't') as $t) {
                $text .= $t->textContent;
            }

            $strings[] = $text;
        }

        return $strings;
    }

    private function unpackInt(string $format, string $data): int
    {
        $result = unpack($format, $data);

        return $result === false ? 0 : (int) $result[1];
    }

    /**
     * Baca satu entri dari arsip ZIP secara manual (mendukung method 0 & 8).
     */
    private function zipRead(string $zip, string $target): string
    {
        $len = strlen($zip);
        $eocd = strrpos($zip, "\x50\x4b\x05\x06");

        if ($eocd === false || $eocd + 22 > $len) {
            return '';
        }

        $count = $this->unpackInt('v', substr($zip, $eocd + 10, 2));
        $offset = $this->unpackInt('V', substr($zip, $eocd + 16, 4));

        for ($i = 0; $i < $count; $i++) {
            if (substr($zip, $offset, 4) !== "\x50\x4b\x01\x02") {
                break;
            }

            $method = $this->unpackInt('v', substr($zip, $offset + 10, 2));
            $compressedSize = $this->unpackInt('V', substr($zip, $offset + 20, 4));
            $nameLength = $this->unpackInt('v', substr($zip, $offset + 28, 2));
            $extraLength = $this->unpackInt('v', substr($zip, $offset + 30, 2));
            $commentLength = $this->unpackInt('v', substr($zip, $offset + 32, 2));
            $localOffset = $this->unpackInt('V', substr($zip, $offset + 42, 4));
            $name = substr($zip, $offset + 46, $nameLength);

            if ($name === $target) {
                if (substr($zip, $localOffset, 4) !== "\x50\x4b\x03\x04") {
                    return '';
                }

                $localNameLen = $this->unpackInt('v', substr($zip, $localOffset + 26, 2));
                $localExtraLen = $this->unpackInt('v', substr($zip, $localOffset + 28, 2));
                $dataStart = $localOffset + 30 + $localNameLen + $localExtraLen;
                $data = substr($zip, $dataStart, $compressedSize);

                if ($method === 8) {
                    $inflated = @gzinflate($data);

                    return $inflated === false ? '' : $inflated;
                }

                return $data;
            }

            $offset += 46 + $nameLength + $extraLength + $commentLength;
        }

        return '';
    }
}
