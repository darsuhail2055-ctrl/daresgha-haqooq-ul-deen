
'use client';

import { AppSidebar, MobileNav } from './Navbar';
import { User, Notice } from '@/lib/types';
import { Bell, Search, UserCircle, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';

interface DashboardLayoutProps {
  children: React.ReactNode;
  user: User;
}

function Header({ user, notificationCount }: { user: User; notificationCount: number }) {
  return (
    <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-md border-b border-border h-16 flex items-center justify-between px-4 md:px-8">
      <div className="flex items-center gap-4">
        <SidebarTrigger className="md:flex hidden" />
        <div className="flex-1 max-w-md hidden sm:block">
          <div className="relative group">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors"
              size={16}
            />
            <Input
              placeholder="Institutional search..."
              className="pl-10 bg-muted/40 border-border/50 h-10 focus-visible:ring-1 focus-visible:bg-muted/80 transition-all rounded-xl font-medium w-64"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-4">
        <Link href="/notices">
          <Button
            variant="ghost"
            size="icon"
            className="relative hover:bg-primary/10 transition-all rounded-xl h-10 w-10"
          >
            <Bell size={20} className="text-muted-foreground" />
            {notificationCount > 0 && (
              <span className="absolute top-1 right-1 w-5 h-5 bg-accent text-[9px] text-white rounded-full border-2 border-card flex items-center justify-center font-black animate-in fade-in zoom-in">
                {notificationCount > 9 ? '9+' : notificationCount}
              </span>
            )}
          </Button>
        </Link>

        <div className="h-8 w-px bg-border mx-2 hidden sm:block"></div>

        <Link
          href="/profile"
          className="flex items-center gap-3 hover:bg-muted/50 p-1.5 rounded-xl transition-all border border-transparent hover:border-border/50"
        >
          <div className="text-right hidden sm:block">
            <p className="text-sm font-black leading-none tracking-tight">{user?.name || 'User Profile'}</p>
            <p className="text-[9px] text-muted-foreground mt-1 uppercase tracking-tighter font-black opacity-70">
              {user?.role?.replace('_', ' ')}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center overflow-hidden border border-primary/20 shadow-sm transition-transform hover:scale-105 active:scale-95">
            {user?.avatar ? (
              <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              <UserCircle size={24} className="text-primary/60" />
            )}
          </div>
        </Link>
      </div>
    </header>
  );
}

export function DashboardLayout({ children, user }: DashboardLayoutProps) {
  const db = useFirestore();

  // Defensive memoization to prevent runtime crashes if user or db is null
  const noticesQuery = useMemoFirebase(() => {
    if (!db || !user?.id) return null;
    return query(collection(db, 'notices'), orderBy('date', 'desc'), limit(10));
  }, [db, user?.id]);

  const { data: notices } = useCollection<Notice>(noticesQuery);
  const notificationCount = notices?.length || 0;

  if (!user) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen bg-background flex w-full">
        <AppSidebar role={user.role} />
        
        <div className="flex-1 flex flex-col min-w-0">
          <Header user={user} notificationCount={notificationCount} />
          
          <main className="p-4 md:p-8 flex-1 animate-in fade-in duration-500 slide-in-from-bottom-2 pb-24 md:pb-8">
            {children}
          </main>
          
          <MobileNav role={user.role} />
        </div>
      </div>
    </SidebarProvider>
  );
}
