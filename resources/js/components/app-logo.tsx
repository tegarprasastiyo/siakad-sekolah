import { usePage } from '@inertiajs/react';

type PageProps = {
    school?: {
        school_name?: string;
        city?: string;
        logo_url?: string | null;
    } | null;
    name?: string;
};

export default function AppLogo() {
    const { school, name } = usePage<PageProps>().props;
    const fullName = school?.school_name || name || 'As Syifa';
    const logoUrl = school?.logo_url ?? '/images/logo-smk.png';

    return (
        <>
            <div className="flex aspect-square size-8 shrink-0 items-center justify-center overflow-hidden rounded-md bg-white ring-1 ring-sidebar-border/70">
                <img
                    src={logoUrl}
                    alt={`Logo ${fullName}`}
                    className="size-full object-contain p-0.5"
                />
            </div>
            <div className="ml-1 grid flex-1 text-left text-sm">
                <span className="mb-0.5 truncate leading-tight font-semibold text-sidebar-foreground">
                    AS SYIFA
                </span>
                <span className="truncate text-xs leading-tight text-sidebar-foreground/60">
                    {fullName.replace(/^SMKS?\s+/i, '')}
                </span>
            </div>
        </>
    );
}
