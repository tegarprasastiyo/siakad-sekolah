import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { Bell, Settings2 } from 'lucide-react';
import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { FlashToasts } from '@/components/flash-toasts';
import { SidebarTrigger } from '@/components/ui/sidebar';

type Props = {
    children: ReactNode;
    title: string;
    section: string;
};

export function SiakadDashboardLayout({ children, title, section }: Props) {
    return (
        <div className="siakad-dashboard-theme min-h-svh">
            <AppShell variant="sidebar">
                <AppSidebar />
                <AppContent
                    variant="sidebar"
                    className="min-w-0 overflow-x-clip bg-transparent"
                >
                    <header className="dashboard-topbar">
                        <div className="flex min-w-0 items-center gap-3">
                            <SidebarTrigger
                                className="size-9 rounded-xl border border-white/10 bg-white/5 text-white/75 hover:bg-white/10 hover:text-white"
                                aria-label="Buka atau tutup navigasi"
                            />
                            <div className="min-w-0">
                                <p className="truncate text-[10px] font-medium tracking-[0.12em] text-white/45 uppercase">
                                    {section}
                                </p>
                                <h1 className="mt-0.5 truncate text-sm leading-tight font-semibold text-white">
                                    {title}
                                </h1>
                            </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                            <Link
                                href="/notifications"
                                aria-label="Notifikasi"
                                className="dashboard-topbar-action"
                            >
                                <Bell className="size-4" />
                            </Link>
                            <Link
                                href="/settings/profile"
                                aria-label="Pengaturan profil"
                                className="dashboard-topbar-action"
                            >
                                <Settings2 className="size-4" />
                            </Link>
                        </div>
                    </header>
                    {children}
                </AppContent>
                <FlashToasts />
            </AppShell>
        </div>
    );
}
