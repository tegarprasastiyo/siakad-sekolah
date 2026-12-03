import { useId } from 'react';

type Icon3DDef = {
    /** Glyph path in a 24×24 viewBox (reused from the landing icon set). */
    d: string;
    /** Gradient start (lighter). */
    from: string;
    /** Gradient end (darker, also used for the soft shadow). */
    to: string;
};

/**
 * Hand-crafted glossy "3D" icon set.
 *
 * Each icon is a rounded tile with a vertical gradient, a specular highlight,
 * a subtle rim and a soft drop shadow, with a white glyph on top. Rendered in
 * a 24×24 coordinate space so the glyph paths stay shared with the landing
 * page icon set.
 */
export const ICON_3D: Record<string, Icon3DDef> = {
    network: {
        d: 'M12 3v6M6 21v-6M18 21v-6M6 15h12M4 21h4M16 21h4',
        from: '#38bdf8',
        to: '#2563eb',
    },
    code: {
        d: 'M8 8l-4 4 4 4M16 8l4 4-4 4',
        from: '#a78bfa',
        to: '#6d28d9',
    },
    calculator: {
        d: 'M6 3h12v18H6zM9 7h6M9 11h.01M12 11h.01M15 11h.01M9 15h.01M12 15h.01M15 15h.01',
        from: '#34d399',
        to: '#059669',
    },
    book: {
        d: 'M4 5h9a3 3 0 013 3v11H7a3 3 0 01-3-3zM20 5h-8',
        from: '#fbbf24',
        to: '#d97706',
    },
    users: {
        d: 'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8M22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75',
        from: '#60a5fa',
        to: '#4338ca',
    },
    calendar: {
        d: 'M7 3v4M17 3v4M4 8h16M5 5h14v15H5zM9 14l2 2 4-4',
        from: '#fb7185',
        to: '#e11d48',
    },
    grade: {
        d: 'M5 4h11l3 3v13H5zM9 9h6M9 13h6M9 17h4',
        from: '#4ade80',
        to: '#16a34a',
    },
    briefcase: {
        d: 'M3 7h18v13H3zM8 7V5a2 2 0 012-2h4a2 2 0 012 2v2M3 12h18',
        from: '#f59e0b',
        to: '#b45309',
    },
    cap: {
        d: 'M2 9l10-5 10 5-10 5zM6 12v5c0 1 2.7 2 6 2s6-1 6-2v-5',
        from: '#22d3ee',
        to: '#0891b2',
    },
    award: {
        d: 'M12 3l2.5 5 5.5.8-4 3.9 1 5.5-5-2.6-5 2.6 1-5.5-4-3.9 5.5-.8z',
        from: '#facc15',
        to: '#ca8a04',
    },
    chart: {
        d: 'M4 20V10M10 20V4M16 20v-6M2 20h20',
        from: '#2dd4bf',
        to: '#0d9488',
    },
    gear: {
        d: 'M12 15a3 3 0 100-6 3 3 0 000 6zM12 2l1.8 2.6 3.1-.6.5 3.1 2.8 1.3-1.7 2.7 1.7 2.7-2.8 1.3-.5 3.1-3.1-.6L12 22l-1.8-2.6-3.1.6-.5-3.1L3.8 15.5 5.5 12 3.8 9.3l2.8-1.3.5-3.1 3.1.6z',
        from: '#94a3b8',
        to: '#475569',
    },
    globe: {
        d: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c2.5 2.7 2.5 15.3 0 18M12 3c-2.5 2.7-2.5 15.3 0 18',
        from: '#38bdf8',
        to: '#0369a1',
    },
    pin: {
        d: 'M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11zM12 12a2 2 0 100-4 2 2 0 000 4z',
        from: '#f87171',
        to: '#dc2626',
    },
    mail: {
        d: 'M3 6h18v12H3zM3 7l9 6 9-6',
        from: '#818cf8',
        to: '#4f46e5',
    },
    phone: {
        d: 'M6 3h3l2 5-2 1a12 12 0 006 6l1-2 5 2v3a2 2 0 01-2 2A17 17 0 014 5a2 2 0 012-2z',
        from: '#4ade80',
        to: '#15803d',
    },
    search: {
        d: 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3',
        from: '#64748b',
        to: '#334155',
    },
    image: {
        d: 'M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M9 9.5a1 1 0 100-1 1 1 0 000 1z',
        from: '#c084fc',
        to: '#7e22ce',
    },
    eye: {
        d: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
        from: '#38bdf8',
        to: '#0369a1',
    },
    palette: {
        d: 'M12 3a9 9 0 000 18c1.7 0 2-1 2-2 0-1-.8-1.3-.8-2.2 0-.7.6-1.3 1.3-1.3H17a4 4 0 004-4c0-4.4-4-8.5-9-8.5zM7.5 12a.9.9 0 100-1.8.9.9 0 000 1.8zM9.5 8.5a.9.9 0 100-1.8.9.9 0 000 1.8zM14 8a.9.9 0 100-1.8.9.9 0 000 1.8z',
        from: '#fb923c',
        to: '#db2777',
    },
    sparkles: {
        d: 'M12 3l1.7 4.6L18 9.2l-4.3 1.6L12 15.4l-1.7-4.6L6 9.2l4.3-1.6zM18 14l.9 2.4 2.1.8-2.1.9-.9 2.3-.8-2.3-2.2-.9 2.2-.8z',
        from: '#fde047',
        to: '#f59e0b',
    },
    school: {
        d: 'M4 21V10l8-5 8 5v11M9 21v-6h6v6M3 21h18',
        from: '#f472b6',
        to: '#be185d',
    },
    layers: {
        d: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17l9 5 9-5',
        from: '#67e8f9',
        to: '#0e7490',
    },
    megaphone: {
        d: 'M4 10v4l10 5V5zM14 7a3.5 3.5 0 010 10M18 9a6 6 0 010 6',
        from: '#fb7185',
        to: '#be123c',
    },
    star: {
        d: 'M12 3.5l2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.8-5.4 2.8 1-6L3.3 9.9l6-.9z',
        from: '#fcd34d',
        to: '#f59e0b',
    },
    shield: {
        d: 'M12 3l7 3v6c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6zM9 12l2 2 4-4',
        from: '#34d399',
        to: '#047857',
    },
    rocket: {
        d: 'M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2M14 4c4 1 6 4 6 8-2.5 2.5-6 4-9 4l-3-3c0-3 1.5-6.5 6-9zM14 4l6-1-1 6M9.5 14.5a2 2 0 100-4 2 2 0 000 4z',
        from: '#f97316',
        to: '#c2410c',
    },
    lightbulb: {
        d: 'M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2h5c0-.8.4-1.5 1-2A6 6 0 0012 3z',
        from: '#fde68a',
        to: '#f59e0b',
    },
    list: {
        d: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
        from: '#93c5fd',
        to: '#2563eb',
    },
    text: {
        d: 'M5 5h14M5 12h14M5 19h9',
        from: '#cbd5e1',
        to: '#64748b',
    },
    target: {
        d: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 8a4 4 0 100 8 4 4 0 000-8zM12 11a1 1 0 100 2 1 1 0 000-2z',
        from: '#f87171',
        to: '#b91c1c',
    },
    compass: {
        d: 'M12 3a9 9 0 100 18 9 9 0 000-18zM15.5 8.5l-2 5-5 2 2-5z',
        from: '#5eead4',
        to: '#0f766e',
    },
    heart: {
        d: 'M12 20s-7-4.5-9-9a4.5 4.5 0 018-3 4.5 4.5 0 018 3c-2 4.5-9 9-9 9z',
        from: '#fb7185',
        to: '#be123c',
    },
    info: {
        d: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v5M12 8h.01',
        from: '#60a5fa',
        to: '#1d4ed8',
    },
    layout: {
        d: 'M3 4h18v16H3zM3 9h18M9 9v11',
        from: '#c4b5fd',
        to: '#7c3aed',
    },
    clock: {
        d: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2',
        from: '#fda4af',
        to: '#e11d48',
    },
};

export type Icon3DName = keyof typeof ICON_3D;

const FALLBACK = 'sparkles';

/** True when `value` is a registered Icon3D name (not a raw SVG path). */
export function isIcon3DName(value: string | null | undefined): boolean {
    return typeof value === 'string' && value in ICON_3D;
}

export function Icon3D({
    name,
    className,
    title,
}: {
    name?: string | null;
    className?: string;
    title?: string;
}) {
    const def = (name && ICON_3D[name]) || ICON_3D[FALLBACK];
    const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
    const faceId = `i3d${uid}face`;
    const glossId = `i3d${uid}gloss`;
    const clipId = `i3d${uid}clip`;
    const shadowId = `i3d${uid}shadow`;

    return (
        <svg
            viewBox="0 0 24 24"
            className={className}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label={title}
            aria-hidden={title ? undefined : true}
        >
            <defs>
                <linearGradient id={faceId} x1="0" y1="0" x2="0.4" y2="1">
                    <stop offset="0" stopColor={def.from} />
                    <stop offset="1" stopColor={def.to} />
                </linearGradient>
                <linearGradient id={glossId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
                    <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
                <clipPath id={clipId}>
                    <rect x="1.5" y="1.5" width="21" height="21" rx="6.5" />
                </clipPath>
                <filter
                    id={shadowId}
                    x="-30%"
                    y="-25%"
                    width="160%"
                    height="170%"
                >
                    <feDropShadow
                        dx="0"
                        dy="1.1"
                        stdDeviation="1"
                        floodColor={def.to}
                        floodOpacity="0.45"
                    />
                </filter>
            </defs>

            <rect
                x="1.5"
                y="1.5"
                width="21"
                height="21"
                rx="6.5"
                fill={`url(#${faceId})`}
                filter={`url(#${shadowId})`}
            />

            <g clipPath={`url(#${clipId})`}>
                <rect
                    x="1.5"
                    y="1.5"
                    width="21"
                    height="10.5"
                    fill={`url(#${glossId})`}
                />
                <ellipse
                    cx="8"
                    cy="6"
                    rx="5"
                    ry="2.8"
                    fill="#ffffff"
                    opacity="0.3"
                />
            </g>

            <rect
                x="1.5"
                y="1.5"
                width="21"
                height="21"
                rx="6.5"
                stroke="#ffffff"
                strokeOpacity="0.28"
                strokeWidth="0.8"
            />

            <g
                transform="translate(3.2 3.2) scale(0.75)"
                stroke="#ffffff"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
            >
                <path d={def.d} />
            </g>
        </svg>
    );
}

export default Icon3D;
