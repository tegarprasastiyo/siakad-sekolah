import { Link } from '@inertiajs/react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    useSidebar,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import type { LucideIcon } from 'lucide-react';
import type { NavigationGroup } from '@/types';

function CollapsibleGroup({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    const [open, setOpen] = useState(true);
    const { state, isMobile } = useSidebar();
    // Saat sidebar diciutkan ke ikon, judul grup tersembunyi; ikon menu harus tetap tampil.
    const iconOnly = state === 'collapsed' && !isMobile;

    return (
        <Collapsible
            open={iconOnly || open}
            onOpenChange={setOpen}
            className="group/nav-group"
        >
            <SidebarGroup className="px-2 py-0">
                <SidebarGroupLabel asChild>
                    <CollapsibleTrigger className="w-full cursor-pointer hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
                        {label}
                        <ChevronDown className="ml-auto transition-transform duration-200 group-data-[state=closed]/nav-group:-rotate-90 motion-reduce:transition-none" />
                    </CollapsibleTrigger>
                </SidebarGroupLabel>
                <CollapsibleContent>{children}</CollapsibleContent>
            </SidebarGroup>
        </Collapsible>
    );
}

export function NavMain({
    groups,
    iconMap,
}: {
    groups: NavigationGroup[];
    iconMap: Record<string, LucideIcon>;
}) {
    const { isCurrentUrl } = useCurrentUrl();

    return (
        <>
            {groups.map((group) => (
                <CollapsibleGroup key={group.label} label={group.label}>
                    <SidebarMenu>
                        {group.items.map((item) => {
                            const Icon = iconMap[item.key];

                            if (item.children && item.children.length > 0) {
                                const childActive = item.children.some(
                                    (child) => isCurrentUrl(child.href),
                                );

                                return (
                                    <Collapsible
                                        key={item.key}
                                        asChild
                                        defaultOpen={childActive}
                                        className="group/collapsible"
                                    >
                                        <SidebarMenuItem>
                                            <CollapsibleTrigger asChild>
                                                <SidebarMenuButton
                                                    isActive={childActive}
                                                    tooltip={{
                                                        children: item.title,
                                                    }}
                                                >
                                                    {Icon && <Icon />}
                                                    <span>{item.title}</span>
                                                    <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                                                </SidebarMenuButton>
                                            </CollapsibleTrigger>
                                            <CollapsibleContent>
                                                <SidebarMenuSub>
                                                    {item.children.map(
                                                        (child) => (
                                                            <SidebarMenuSubItem
                                                                key={child.key}
                                                            >
                                                                <SidebarMenuSubButton
                                                                    asChild
                                                                    isActive={isCurrentUrl(
                                                                        child.href,
                                                                    )}
                                                                    className={
                                                                        child.danger
                                                                            ? 'text-destructive hover:text-destructive data-[active=true]:text-destructive'
                                                                            : undefined
                                                                    }
                                                                >
                                                                    <Link
                                                                        href={
                                                                            child.href
                                                                        }
                                                                        prefetch
                                                                    >
                                                                        <span>
                                                                            {
                                                                                child.title
                                                                            }
                                                                        </span>
                                                                    </Link>
                                                                </SidebarMenuSubButton>
                                                            </SidebarMenuSubItem>
                                                        ),
                                                    )}
                                                </SidebarMenuSub>
                                            </CollapsibleContent>
                                        </SidebarMenuItem>
                                    </Collapsible>
                                );
                            }

                            return (
                                <SidebarMenuItem key={item.key}>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={isCurrentUrl(item.href)}
                                        tooltip={{ children: item.title }}
                                    >
                                        <Link href={item.href} prefetch>
                                            {Icon && <Icon />}
                                            <span>{item.title}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            );
                        })}
                    </SidebarMenu>
                </CollapsibleGroup>
            ))}
        </>
    );
}
