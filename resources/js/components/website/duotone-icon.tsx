import {
    Award,
    BookOpen,
    BriefcaseBusiness,
    Calculator,
    CalendarCheck,
    ChartColumn,
    CircleCheck,
    ClipboardList,
    Clock,
    CodeXml,
    Compass,
    Eye,
    Globe,
    GraduationCap,
    Heart,
    Image,
    Info,
    Layers,
    LayoutDashboard,
    Lightbulb,
    List,
    Mail,
    MapPin,
    Megaphone,
    Network,
    Palette,
    Phone,
    Rocket,
    School,
    Search,
    Settings,
    Shield,
    Sparkles,
    Star,
    Target,
    Type,
    Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/**
 * Landing page icon names (the same keys the website settings form stores)
 * mapped to Lucide glyphs. Unknown values fall back to BookOpen.
 */
const DUOTONE_ICONS: Record<string, LucideIcon> = {
    network: Network,
    code: CodeXml,
    calculator: Calculator,
    book: BookOpen,
    users: Users,
    calendar: CalendarCheck,
    grade: ClipboardList,
    briefcase: BriefcaseBusiness,
    cap: GraduationCap,
    award: Award,
    chart: ChartColumn,
    gear: Settings,
    globe: Globe,
    pin: MapPin,
    mail: Mail,
    phone: Phone,
    search: Search,
    image: Image,
    eye: Eye,
    palette: Palette,
    sparkles: Sparkles,
    school: School,
    layers: Layers,
    megaphone: Megaphone,
    star: Star,
    shield: Shield,
    rocket: Rocket,
    lightbulb: Lightbulb,
    list: List,
    text: Type,
    target: Target,
    compass: Compass,
    heart: Heart,
    info: Info,
    layout: LayoutDashboard,
    clock: Clock,
    check: CircleCheck,
};

const SIZES = {
    sm: { wrap: 'size-10', icon: 'size-5' },
    md: { wrap: 'size-12', icon: 'size-6' },
    lg: { wrap: 'size-16', icon: 'size-8' },
    xl: { wrap: 'size-24 md:size-28', icon: 'size-11 md:size-12' },
} as const;

const VARIANTS = {
    brand: 'bg-primary/10 text-primary ring-primary/20 dark:bg-primary/15 dark:ring-primary/25',
    light: 'bg-white/15 text-white ring-white/30 backdrop-blur-sm',
} as const;

export function duotoneIconFor(name?: string | null): LucideIcon {
    return (name && DUOTONE_ICONS[name]) || BookOpen;
}

export function DuotoneIcon({
    name,
    size = 'md',
    variant = 'brand',
    className = '',
}: {
    name?: string | null;
    size?: keyof typeof SIZES;
    variant?: keyof typeof VARIANTS;
    className?: string;
}) {
    const Glyph = duotoneIconFor(name);
    const s = SIZES[size];

    return (
        <span
            aria-hidden="true"
            className={`inline-flex shrink-0 items-center justify-center rounded-full ring-1 transition-transform duration-300 ring-inset ${s.wrap} ${VARIANTS[variant]} ${className}`}
        >
            <Glyph
                className={s.icon}
                strokeWidth={1.75}
                fill="currentColor"
                fillOpacity={0.18}
            />
        </span>
    );
}
