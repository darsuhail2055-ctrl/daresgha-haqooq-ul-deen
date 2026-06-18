'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  BookOpen,
  Calendar,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Users,
  Heart,
  ShieldAlert,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Role } from '@/lib/types';
import { useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';
import { Logo } from '../brand/Logo';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  roles: (Role | 'ALL')[];
}

const navItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: <LayoutDashboard size={18} />, roles: ['ALL'] },
  { label: 'Students', href: '/students', icon: <Users size={18} />, roles: ['PRIMARY_ADMIN', 'SUB_ADMIN', 'TEACHER'] },
  { label: 'Parents', href: '/parents', icon: <Heart size={18} />, roles: ['PRIMARY_ADMIN', 'SUB_ADMIN'] },
  { label: 'System Admins', href: '/admins', icon: <ShieldAlert size={18} />, roles: ['PRIMARY_ADMIN'] },
  { label: 'Attendance', href: '/attendance', icon: <ClipboardCheck size={18} />, roles: ['PRIMARY_ADMIN', 'SUB_ADMIN', 'TEACHER', 'PARENT', 'STUDENT'] },
  { label: 'Homework', href: '/homework', icon: <BookOpen size={18} />, roles: ['TEACHER', 'STUDENT', 'PARENT'] },
  { label: 'Notices', href: '/notices', icon: <Megaphone size={18} />, roles: ['ALL'] },
  { label: 'Academics', href: '/academics', icon: <GraduationCap size={18} />, roles: ['ALL'] },
  { label: 'Timetable', href: '/timetable', icon: <Calendar size={18} />, roles: ['STUDENT', 'TEACHER'] },
];

export function AppSidebar({ role }: { role: Role }) {
  const pathname = usePathname();
  const auth = useAuth();
  const router = useRouter();
  const { setOpenMobile } = useSidebar();

  const handleLogout = async () => {
    if (auth) {
      await signOut(auth);
    }
    router.push('/');
  };

  const filteredItems = navItems.filter(
    (item) => item.roles.includes('ALL') || (role && item.roles.includes(role))
  );

  return (
    <Sidebar collapsible="icon" className="z-50 border-r bg-card">
      <SidebarHeader className="p-4">
        <Logo size={32} showText={false} />
      </SidebarHeader>

      <SidebarContent className="px-2">
        <SidebarMenu>
          {filteredItems.map((item) => (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton
                asChild
                isActive={pathname === item.href}
                tooltip={item.label}
                className={cn(
                  'h-11 rounded-xl transition-all font-black uppercase tracking-tight',
                  pathname === item.href
                    ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20'
                    : 'text-muted-foreground hover:bg-muted'
                )}
                onClick={() => setOpenMobile(false)}
              >
                <Link href={item.href} className="flex items-center gap-3">
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="p-4 border-t space-y-4">
        <div className="px-2 py-2 bg-muted/30 rounded-lg text-center group-data-[collapsible=icon]:hidden">
          <p className="text-[8px] font-black uppercase tracking-[0.2em] text-muted-foreground">
            System developed by
          </p>
          <p className="text-[10px] font-bold text-primary mt-0.5">
            Dar Suhail Ashraf
          </p>
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleLogout}
              className="h-11 rounded-xl text-muted-foreground hover:text-destructive gap-3 font-black uppercase tracking-tighter text-xs"
              tooltip="Sign Out"
            >
              <LogOut size={18} />
              <span>Sign Out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

export function MobileNav({ role }: { role: Role }) {
  const pathname = usePathname();
  const filteredItems = navItems
    .filter((item) => item.roles.includes('ALL') || (role && item.roles.includes(role)))
    .slice(0, 5);

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card/80 backdrop-blur-xl border-t border-border flex justify-around md:hidden z-50 py-2 h-16 safe-area-bottom">
      {filteredItems.map((item) => (
        <Link key={item.href} href={item.href} className="flex flex-col items-center justify-center gap-1 px-2">
          <div
            className={cn(
              'p-1.5 rounded-lg transition-all',
              pathname === item.href ? 'text-primary scale-110' : 'text-muted-foreground opacity-60'
            )}
          >
            {item.icon}
          </div>
          <span
            className={cn(
              'text-[9px] font-black uppercase tracking-tight',
              pathname === item.href ? 'text-primary' : 'text-muted-foreground opacity-60'
            )}
          >
            {item.label}
          </span>
        </Link>
      ))}
    </nav>
  );
}
