
"use client"

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { BookOpen, Calendar, ClipboardCheck, GraduationCap, LayoutDashboard, LogOut, Megaphone, Users, Heart, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Role } from '@/lib/types';
import { useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';
import { Logo } from '../brand/Logo';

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

export function Navbar({ role }: { role: Role }) {
  const pathname = usePathname();
  const auth = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    if (auth) {
      await signOut(auth);
    }
    router.push('/');
  };

  const filteredItems = navItems.filter(item => 
    item.roles.includes('ALL') || (role && item.roles.includes(role))
  );

  return (
    <nav className="fixed left-0 top-0 h-full w-64 bg-card border-r border-border hidden md:flex flex-col z-50">
      <div className="p-6 border-b border-border">
        <Logo size={40} />
      </div>
      
      <div className="flex-1 py-6 overflow-y-auto px-4 space-y-1">
        {filteredItems.map((item) => (
          <Link key={item.href} href={item.href}>
            <span className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-black uppercase tracking-tight transition-all",
              pathname === item.href 
                ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20 scale-[1.02]" 
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}>
              {item.icon}
              {item.label}
            </span>
          </Link>
        ))}
      </div>

      <div className="p-4 border-t border-border space-y-4">
        <div className="px-4 py-2 bg-muted/30 rounded-lg text-center">
          <p className="text-[8px] font-black uppercase tracking-[0.2em] text-muted-foreground">
            System developed by
          </p>
          <p className="text-[10px] font-bold text-primary mt-0.5">
            Dar Suhail Ashraf
          </p>
        </div>
        <Button variant="ghost" onClick={handleLogout} className="w-full justify-start text-muted-foreground hover:text-destructive gap-3 px-4 py-3 h-auto font-black uppercase tracking-tighter text-xs">
          <LogOut size={18} />
          Sign Out
        </Button>
      </div>
    </nav>
  );
}

export function MobileNav({ role }: { role: Role }) {
  const pathname = usePathname();
  const filteredItems = navItems.filter(item => 
    item.roles.includes('ALL') || (role && item.roles.includes(role))
  ).slice(0, 5);

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card/80 backdrop-blur-xl border-t border-border flex justify-around md:hidden z-50 py-2 h-16 safe-area-bottom">
      {filteredItems.map((item) => (
        <Link key={item.href} href={item.href} className="flex flex-col items-center justify-center gap-1 px-2">
          <div className={cn(
            "p-1.5 rounded-lg transition-all",
            pathname === item.href ? "text-primary scale-110" : "text-muted-foreground opacity-60"
          )}>
            {item.icon}
          </div>
          <span className={cn(
            "text-[9px] font-black uppercase tracking-tight",
            pathname === item.href ? "text-primary" : "text-muted-foreground opacity-60"
          )}>
            {item.label}
          </span>
        </Link>
      ))}
    </nav>
  );
}
