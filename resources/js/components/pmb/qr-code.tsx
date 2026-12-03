import { useEffect, useState } from 'react';
import { qrDataUrl } from '@/lib/qr';

type Props = {
    value: string;
    size?: number;
    className?: string;
    alt?: string;
};

export default function QrCode({
    value,
    size = 220,
    className,
    alt = 'Kode QR verifikasi pendaftaran',
}: Props) {
    const [src, setSrc] = useState<string | null>(null);

    useEffect(() => {
        let active = true;

        qrDataUrl(value, size * 2)
            .then((url) => {
                if (active) {
                    setSrc(url);
                }
            })
            .catch(() => {
                if (active) {
                    setSrc(null);
                }
            });

        return () => {
            active = false;
        };
    }, [value, size]);

    if (src === null) {
        return (
            <div
                className={`grid place-items-center bg-white text-center text-[11px] text-[#888] ${className ?? ''}`}
                style={{ width: size, height: size }}
            >
                Memuat kode…
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={alt}
            width={size}
            height={size}
            className={className}
        />
    );
}
