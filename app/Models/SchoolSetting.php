<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;

class SchoolSetting extends Model
{
    protected $fillable = [
        'school_name', 'npsn', 'address', 'city', 'phone',
        'email', 'website', 'headmaster', 'logo_path', 'favicon_path', 'letterhead_image_path',
        'letterhead_name', 'letterhead_address', 'letterhead_legal',
        'logo_bg', 'header_bg', 'footer_bg', 'hero_photo', 'landing', 'landing_en', 'landing_media',
        'pmb_open_date', 'pmb_close_date', 'pmb_quota', 'pmb_fee', 'pmb_requirements',
        'pmb_contact_name', 'pmb_contact_phone', 'pmb_contact_email', 'pmb_brochure_path',
        'organization_structure',
        'signature_image_path', 'stamp_image_path', 'signature_signer', 'letter_unit_code',
    ];

    /** Berkas TTD & stempel disimpan privat; jangan ikut terkirim bersama data sekolah. */
    protected $hidden = ['signature_image_path', 'stamp_image_path'];

    protected $casts = [
        'landing' => 'array',
        'landing_en' => 'array',
        'landing_media' => 'array',
        'pmb_open_date' => 'date:Y-m-d',
        'pmb_close_date' => 'date:Y-m-d',
        'pmb_requirements' => 'array',
        'organization_structure' => 'array',
    ];

    protected $appends = [
        'logo_url',
        'letterhead_image_url',
        'favicon_url',
        'hero_url',
        'landing_media_urls',
    ];

    /**
     * URL publik logo sekolah (relatif ke /storage).
     *
     * @return Attribute<string|null, never>
     */
    protected function logoUrl(): Attribute
    {
        return Attribute::make(
            get: fn (): ?string => $this->logo_path ? '/storage/'.$this->logo_path : null,
        );
    }

    /** @return Attribute<string|null, never> */
    protected function letterheadImageUrl(): Attribute
    {
        return Attribute::make(
            get: fn (): ?string => $this->letterhead_image_path ? '/storage/'.$this->letterhead_image_path : null,
        );
    }

    /**
     * URL publik foto hero beranda.
     *
     * @return Attribute<string|null, never>
     */
    protected function heroUrl(): Attribute
    {
        return Attribute::make(
            get: fn (): ?string => $this->hero_photo ? '/storage/'.$this->hero_photo : null,
        );
    }

    /**
     * URL publik media beranda (slot => URL).
     *
     * @return Attribute<array<string, string>, never>
     */
    protected function landingMediaUrls(): Attribute
    {
        return Attribute::make(
            get: fn (): array => collect($this->landing_media ?? [])
                ->mapWithKeys(fn (string $path, string $slot): array => [$slot => '/storage/'.$path])
                ->all(),
        );
    }

    /**
     * URL favicon tab browser. Memakai favicon khusus bila ada,
     * jika tidak fallback ke logo sekolah.
     *
     * @return Attribute<string|null, never>
     */
    protected function faviconUrl(): Attribute
    {
        return Attribute::make(
            get: function (): ?string {
                $path = $this->favicon_path ?: $this->logo_path;

                return $path ? '/storage/'.$path : null;
            },
        );
    }

    public static function current(): self
    {
        return static::query()->first() ?? static::query()->create([
            'letterhead_name' => 'SMK SWASTA AS SYIFA KISARAN',
            'letterhead_address' => 'Jln. SKB/Pendidikan No. 1 LK. IV, Kelurahan Kisaran Naga, Kecamatan Kisaran Timur',
            'letterhead_legal' => "Akte notaris Lila Meutia, SH Nomor: 09 Tanggal 26 Januari 2007 / Ny Junity Dame Purba, SH,\nSK Nomor: 01 Tanggal 01 September 2010, AHU – 1171.AH.01.04.Tahun 2011",
        ]);
    }
}
