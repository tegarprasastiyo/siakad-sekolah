import type { Major } from '@/types';

const defaultMajorPhotos = [
    { match: /keperawatan/i, src: '/images/pmb/keperawatan.webp' },
    { match: /farmasi/i, src: '/images/pmb/farmasi.webp' },
    { match: /\brpl\b|perangkat lunak/i, src: '/images/pmb/rpl.webp' },
    { match: /busana/i, src: '/images/pmb/tata-busana.webp' },
    { match: /kecantikan/i, src: '/images/pmb/tata-kecantikan.webp' },
];

export function getMajorCardPhoto(
    major: Pick<Major, 'code' | 'name' | 'pmb_image_url'>,
): string | null {
    if (major.pmb_image_url) {
        return major.pmb_image_url;
    }

    const label = `${major.code} ${major.name}`;

    return (
        defaultMajorPhotos.find(({ match }) => match.test(label))?.src ?? null
    );
}
