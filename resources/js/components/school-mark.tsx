import type { SVGAttributes } from 'react';

export function SchoolMark(props: SVGAttributes<SVGElement>) {
    return (
        <svg
            viewBox="0 0 48 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            {...props}
        >
            <path
                d="M9 44V21.5C9 13.5 15.5 6 24 6s15 7.5 15 15.5V44"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
            />
            <path
                d="M15 44V22.8C15 17.4 19 12 24 12s9 5.4 9 10.8V44"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.55"
            />
            <path
                d="M24 4.5L25.6 8l3.7.4-2.8 2.5.8 3.6-3.3-1.9-3.3 1.9.8-3.6-2.8-2.5 3.7-.4z"
                fill="currentColor"
            />
            <path
                d="M17 30h14M17 35h14M17 40h9"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
            />
        </svg>
    );
}

export function KhatamPattern({ className }: { className?: string }) {
    return (
        <svg
            className={className}
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
        >
            <defs>
                <pattern
                    id="khatam"
                    width="56"
                    height="56"
                    patternUnits="userSpaceOnUse"
                    patternTransform="rotate(0)"
                >
                    <g
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1"
                        opacity="0.5"
                    >
                        <rect x="16" y="16" width="24" height="24" />
                        <rect
                            x="16"
                            y="16"
                            width="24"
                            height="24"
                            transform="rotate(45 28 28)"
                        />
                    </g>
                </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#khatam)" />
        </svg>
    );
}
