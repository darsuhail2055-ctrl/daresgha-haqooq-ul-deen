
"use client"

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { BookOpen, Calendar, ClipboardCheck, GraduationCap, LayoutDashboard, LogOut, Megaphone, Users, Heart, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Role } from '@/lib/types';
import { useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  roles: (Role | 'ALL')[];
}

const navItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: <LayoutDashboard size={18} />, roles: ['ALL'] },
  { label: 'Students', href: '/students', icon: <Users size={18} />, roles: ['PRIMARY_ADMIN', 'SUB_ADMIN'] },
  { label: 'Parents', href: '/parents', icon: <Heart size={18} />, roles: ['PRIMARY_ADMIN', 'SUB_ADMIN'] },
  { label: 'Manage Admins', href: '/admins', icon: <ShieldAlert size={18} />, roles: ['PRIMARY_ADMIN'] },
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
    } else {
      localStorage.removeItem('scholarlite_demo_session');
    }
    router.push('/');
  };

  const filteredItems = navItems.filter(item => 
    item.roles.includes('ALL') || (role && item.roles.includes(role))
  );

  return (
    <nav className="fixed left-0 top-0 h-full w-64 bg-card border-r border-border hidden md:flex flex-col z-50">
      <div className="p-6 border-b border-border flex items-center gap-2">
        <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center text-primary-foreground font-bold">SL</div>
        <span className="text-xl font-bold text-primary">ScholarLite</span>
      </div>
      
      <div className="flex-1 py-6 overflow-y-auto px-4 space-y-1">
        {filteredItems.map((item) => (
          <Link key={item.href} href={item.href}>
            <span className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-md text-sm font-medium transition-colors",
              pathname === item.href 
                ? "bg-primary text-primary-foreground" 
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}>
              {item.icon}
              {item.label}
            </span>
          </Link>
        ))}
      </div>

      <div className="p-4 border-t border-border">
        <Button variant="ghost" onClick={handleLogout} className="w-full justify-start text-muted-foreground hover:text-destructive transition-colors gap-3 px-4 py-3 h-auto">
          <LogOut size={18} />
          Logout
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
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border flex justify-around md:hidden z-50 py-2 h-16">
      {filteredItems.map((item) => (
        <Link key={item.href} href={item.href} className="flex flex-col items-center justify-center gap-1 px-2">
          <div className={cn(
            "p-1.5 rounded-md",
            pathname === item.href ? "text-primary" : "text-muted-foreground"
          )}>
            {item.icon}
          </div>
          <span className={cn(
            "text-[10px] font-medium",
            pathname === item.href ? "text-primary" : "text-muted-foreground"
          )}>
            {item.label}
          </span>
        </Link>
      ))}
    </nav>
  );
}
