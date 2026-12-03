import { Link } from '@inertiajs/react';
import { Images, LayoutTemplate, Newspaper } from 'lucide-react';
import type { PropsWithChildren } from 'react';
import Heading from '@/components/heading';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { useCan } from '@/hooks/use-can';
import { cn, toUrl } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';
import { edit } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import type { NavItem } from '@/types';

const sidebarNavItems: NavItem[] = [
    {
        title: 'Profile',
        href: edit(),
        icon: null,
    },
    {
        title: 'Security',
        href: editSecurity(),
        icon: null,
    },
    {
        title: 'Appearance',
        href: editAppearance(),
        icon: null,
    },
    {
        title: 'Identitas Sekolah',
        href: '/settings/school',
        icon: null,
        permission: 'settings.view',
    },
    {
        title: 'Tampilan Website',
        href: '/settings/website',
        icon: LayoutTemplate,
        permission: 'settings.view',
    },
    {
        title: 'Media Website',
        href: '/settings/website-media',
        icon: Images,
        permission: 'settings.view',
    },
    {
        title: 'Berita',
        href: '/settings/berita',
        icon: Newspaper,
        permission: 'settings.view',
    },
];

const exactMatchPaths = new Set([
    '/settings/website',
    '/settings/website-media',
]);

export default function SettingsLayout({ children }: PropsWithChildren) {
    const { isCurrentUrl, isCurrentOrParentUrl } = useCurrentUrl();
    const can = useCan();
    const items = sidebarNavItems.filter(
        (item) => !item.permission || can(item.permission),
    );
    const wide =
        isCurrentOrParentUrl('/settings/website') ||
        isCurrentOrParentUrl('/settings/berita');

    return (
        <div className="px-4 py-6">
            <Heading
                title="Settings"
                description="Manage your profile and account settings"
            />

            <div className="flex flex-col lg:flex-row lg:space-x-12">
                <aside className="w-full max-w-xl lg:w-48">
                    <nav
                        className="flex flex-col space-y-1 space-x-0"
                        aria-label="Settings"
                    >
                        {items.map((item, index) => {
                            const path = toUrl(item.href);
                            const active = exactMatchPaths.has(path)
                                ? isCurrentUrl(item.href)
                                : isCurrentOrParentUrl(item.href);

                            return (
                                <Button
                                    key={`${path}-${index}`}
                                    size="sm"
                                    variant="ghost"
                                    asChild
                                    className={cn('w-full justify-start', {
                                        'bg-muted': active,
                                    })}
                                >
                                    <Link href={item.href}>
                                        {item.icon && (
                                            <item.icon className="h-4 w-4" />
                                        )}
                                        {item.title}
                                    </Link>
                                </Button>
                            );
                        })}
                    </nav>
                </aside>

                <Separator className="my-6 lg:hidden" />

                <div
                    className={cn(
                        'min-w-0 flex-1',
                        wide ? 'md:max-w-none' : 'md:max-w-2xl',
                    )}
                >
                    <section
                        className={cn(wide ? '' : 'max-w-xl', 'space-y-12')}
                    >
                        {children}
                    </section>
                </div>
            </div>
        </div>
    );
}
