import { Link, usePage } from '@inertiajs/react';
import {
    ArrowUpWideNarrow,
    BadgeCheck,
    Box,
    BookMarked,
    BookOpen,
    BookUp,
    BookUser,
    Briefcase,
    Building2,
    CalendarCheck,
    CalendarClock,
    CalendarDays,
    CalendarRange,
    ChartPie,
    ClipboardCheck,
    ClipboardList,
    ClipboardPlus,
    Contact,
    DoorOpen,
    FilePen,
    FileSpreadsheet,
    Factory,
    FlaskConical,
    Fingerprint,
    FileWarning,
    FolderOpen,
    Gauge,
    GraduationCap,
    HandCoins,
    HandHelping,
    HeartHandshake,
    IdCard,
    Inbox,
    Layers,
    LayoutGrid,
    Library,
    LibraryBig,
    ListChecks,
    Mail,
    Megaphone,
    MessageCircleHeart,
    MessageSquare,
    Newspaper,
    NotebookPen,
    NotebookTabs,
    Network,
    Package,
    Percent,
    Scale,
    School,
    Receipt,
    Route,
    ScanLine,
    ScrollText,
    ShieldAlert,
    ShieldCheck,
    Tags,
    Tent,
    Trophy,
    UserCog,
    UserPlus,
    Users,
    UsersRound,
    Wrench,
    Wallet,
    FileText,
    Hash,
    Stamp,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarRail,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import type { LucideIcon } from 'lucide-react';
import type { NavigationGroup } from '@/types';

type NavigationPage = {
    auth?: {
        user?: {
            navigation?: NavigationGroup[];
        } | null;
    };
};

export const iconMap: Record<string, LucideIcon> = {
    dashboard: LayoutGrid,
    'parent-children': HeartHandshake,
    'parent-invoices': Wallet,
    invoices: Receipt,
    cashier: HandCoins,
    payments: BadgeCheck,
    arrears: FileWarning,
    'bk-letters': FilePen,
    'lab-items': FlaskConical,
    'lab-requests': ClipboardPlus,
    'library-check-in': ScanLine,
    'library-visits': BookUser,
    'library-loans': BookUp,
    'library-books': Library,
    'student-affairs': ShieldCheck,
    extracurriculars: Tent,
    achievements: Trophy,
    scholarships: GraduationCap,
    'fee-types': Tags,
    'finance-reports': ChartPie,
    calendar: CalendarDays,
    services: HandHelping,
    documents: FolderOpen,
    'damage-reports': Wrench,
    rooms: DoorOpen,
    inventories: Package,
    'industry-partners': Factory,
    internships: Briefcase,
    alumni: Route,
    'services-manage': Inbox,
    'staff-attendance': Fingerprint,
    'staff-attendance-recap': CalendarCheck,
    homeroom: UsersRound,
    'student-notes': NotebookTabs,
    'grade-weights': Scale,
    'report-cards': FileSpreadsheet,
    promotions: ArrowUpWideNarrow,
    counseling: MessageCircleHeart,
    discipline: ShieldAlert,
    'violation-types': ListChecks,
    learn: GraduationCap,
    'learn-tasks': ClipboardList,
    'learn-materials': LibraryBig,
    students: GraduationCap,
    gtk: GraduationCap,
    teachers: Users,
    staff: Contact,
    classes: School,
    'study-groups': Layers,
    majors: BookMarked,
    subjects: BookOpen,
    'academic-years': CalendarRange,
    schedules: CalendarClock,
    attendances: ClipboardCheck,
    materials: LibraryBig,
    assignments: ClipboardList,
    quizzes: ListChecks,
    'learn-quizzes': ListChecks,
    grades: Percent,
    journals: NotebookPen,
    announcements: Megaphone,
    news: Newspaper,
    messages: MessageSquare,
    users: UserCog,
    'login-cards': IdCard,
    pmb: UserPlus,
    'school-settings': Building2,
    'executive-dashboard': Gauge,
    'campus-3d': Box,
    'management-reports': ScrollText,
    'organization-structure': Network,
    letters: Mail,
    'letter-templates': FileText,
    'letter-codes': Hash,
    'letter-settings': Stamp,
    'pmb-settings': CalendarRange,
    logs: ScrollText,
};

const fallbackNav: NavigationGroup[] = [
    {
        label: 'Utama',
        items: [{ key: 'dashboard', title: 'Dashboard', href: dashboard() }],
    },
];

export function AppSidebar() {
    const page = usePage<NavigationPage>();
    const groups = page.props.auth?.user?.navigation?.length
        ? page.props.auth.user.navigation
        : fallbackNav;

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain groups={groups} iconMap={iconMap} />
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={[]} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
            <SidebarRail />
        </Sidebar>
    );
}
