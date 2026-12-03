<?php

namespace App\Support;

class OrganizationStructureData
{
    /** @return array<string, mixed> */
    public static function defaults(): array
    {
        return [
            'leadership' => [
                ['title' => 'Ketua Yayasan Pendidikan As Syifa Kisaran', 'name' => 'Dr. Hj. Masdalifa Pasaribu, S.Kep., Ns., SKM., M.Kes'],
                ['title' => 'Kepala Sekolah', 'name' => 'Rahmad Ferdiansyah, AMK., SM'],
            ],
            'committee' => ['title' => 'Komite Sekolah', 'name' => 'Hendri Tambunan, S.Pd'],
            'vicePrincipals' => [
                ['title' => 'Wakil Kepala Kurikulum', 'name' => 'Sondang Sari Panjaitan, S.Kep., Ners'],
                ['title' => 'Wakil Kepala Kesiswaan', 'name' => 'Delvi Risni, S.Pd'],
                ['title' => 'Wakil Sarana dan Prasarana', 'name' => 'Delviana Risni, S.Pd'],
            ],
            'departments' => [
                ['title' => 'Jurusan dan layanan siswa', 'items' => [
                    ['title' => 'Ka. Jurusan Farmasi', 'name' => 'Fauziah Rahma, S.Farm'],
                    ['title' => 'Ka. Jurusan TK/TB', 'name' => 'Rizki Kristina, S.Pd'],
                    ['title' => 'Ka. Jurusan Keperawatan', 'name' => 'Soufyana Nur, S.Pd'],
                    ['title' => 'BK/BP', 'name' => 'Tiadela Jains'],
                    ['title' => 'Pustakawan', 'name' => 'Nurmala Sari, AMd'],
                    ['title' => 'Koordinator Nor & Ada', 'name' => 'Lisa Araufah, S.Kom'],
                ]],
                ['title' => 'Administrasi dan layanan sekolah', 'items' => [
                    ['title' => 'Tata Usaha', 'name' => 'Jali Syahputra, S.H'],
                    ['title' => 'BKK', 'name' => 'Mhd Farhan, S.Sos'],
                    ['title' => 'Bendahara', 'name' => 'Novi Agustiani, S.Ak'],
                    ['title' => 'Kepegawaian', 'name' => 'Lisa Araufah, S.Kom'],
                    ['title' => 'Operator', 'name' => 'Tegar Prasatiyo, S.Kom'],
                ]],
                ['title' => 'Kegiatan dan keamanan', 'items' => [
                    ['title' => 'Koordinator Ekstrakurikuler', 'name' => 'Nurmala Sari, AMD'],
                    ['title' => 'Satpam', 'name' => null],
                    ['title' => 'Customer Service (CS)', 'name' => null],
                ]],
            ],
        ];
    }

    /** @param array<string, mixed> $value
     *  @return array<string, mixed>
     */
    public static function withPhotoUrls(array $value): array
    {
        foreach ($value as $key => $item) {
            if (is_array($item)) {
                $value[$key] = self::withPhotoUrls($item);
            }
        }

        if (! empty($value['photo_path'])) {
            $value['photo_url'] = '/organization-photo/'.rawurlencode(basename((string) $value['photo_path']));
        }

        return $value;
    }
}
