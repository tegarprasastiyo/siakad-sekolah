<?php

namespace App\Enums;

enum StudyGroupType: string
{
    case Reguler = 'reguler';
    case Ekskul = 'ekskul';
    case Praktik = 'praktik';
    case MataPilihan = 'mata_pilihan';
    case Wali = 'wali';

    public function label(): string
    {
        return match ($this) {
            self::Reguler => 'Reguler',
            self::Ekskul => 'Ekstrakurikuler',
            self::Praktik => 'Praktik',
            self::MataPilihan => 'Mata Pelajaran Pilihan',
            self::Wali => 'Perwalian',
        };
    }

    /**
     * Petakan label "Jenis Rombel" Dapodik ke tipe internal.
     */
    public static function fromDapodik(string $jenisRombel): self
    {
        return match (strtolower(trim($jenisRombel))) {
            'mata pelajaran pilihan', 'matapelajaran pilihan' => self::MataPilihan,
            'ekstrakurikuler' => self::Ekskul,
            'bimbingan konseling' => self::Wali,
            'praktik kerja lapangan' => self::Praktik,
            default => self::Reguler,
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::Reguler => 'Rombongan belajar reguler per kelas',
            self::Ekskul => 'Rombongan belajar ekstrakurikuler',
            self::Praktik => 'Rombongan belajar praktik / praktikum',
            self::MataPilihan => 'Rombongan belajar mata pelajaran pilihan',
            self::Wali => 'Rombongan bimbingan perwalian',
        };
    }

    /**
     * @return array<int, array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(
            fn (self $type) => ['value' => $type->value, 'label' => $type->label()],
            self::cases(),
        );
    }
}
