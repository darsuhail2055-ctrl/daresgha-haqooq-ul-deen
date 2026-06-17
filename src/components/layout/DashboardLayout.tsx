
'use client';

import { Navbar, MobileNav } from './Navbar';
import { User, Notice } from '@/lib/types';
import { Bell, Search, UserCircle, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';

interface DashboardLayoutProps {
  children: React.ReactNode;
  user: User;
}

export function DashboardLayout({ children, user }: DashboardLayoutProps) {
  const db = useFirestore();

  // Fetch recent notices to update the notification badge
  const noticesQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(collection(db, 'notices'), orderBy('date', 'desc'), limit(5));
  }, [db, user]);
  const { data: notices } = useCollection<Notice>(noticesQuery);

  const notificationCount = notices?.length || 0;

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      <Navbar role={user.role} />
      <MobileNav role={user.role} />
      
      <main className="flex-1 md:ml-64 flex flex-col pb-20 md:pb-0">
        <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-md border-b border-border h-16 flex items-center justify-between px-4 md:px-8">
          <div className="flex-1 max-w-md hidden sm:block">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
              <Input placeholder="Search system..." className="pl-10 bg-muted/50 border-none h-9 focus-visible:ring-1" />
            </div>
          </div>
          
          <div className="flex items-center gap-2 md:gap-4">
            <Link href="/notices">
              <Button variant="ghost" size="icon" className="relative hover:bg-primary/10 transition-colors">
                <Bell size={20} className="text-muted-foreground" />
                {notificationCount > 0 && (
                  <span className="absolute top-2 right-2 w-4 h-4 bg-accent text-[9px] text-white rounded-full border-2 border-card flex items-center justify-center font-bold">
                    {notificationCount}
                  </span>
                )}
              </Button>
            </Link>
            
            <div className="h-8 w-px bg-border mx-2 hidden sm:block"></div>
            
            <Link href="/profile" className="flex items-center gap-3 hover:bg-muted/50 p-1.5 rounded-lg transition-all">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold leading-none">{user.name || 'User'}</p>
                <p className="text-[10px] text-muted-foreground mt-1 uppercase tracking-tighter font-semibold">
                  {user.role?.replace('_', ' ')}
                </p>
              </div>
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden border border-primary/20">
                {user.avatar ? (
                  <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  <UserCircle size={24} className="text-primary/60" />
                )}
              </div>
            </Link>
          </div>
        </header>

        <div className="p-4 md:p-8 flex-1 animate-in fade-in duration-300">
          {children}
        </div>
      </main>
    </div>
  );
}
