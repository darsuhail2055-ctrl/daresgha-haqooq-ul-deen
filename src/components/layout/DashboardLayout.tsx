"use client"

import { Navbar, MobileNav } from './Navbar';
import { Role, User } from '@/lib/types';
import { Bell, Search, UserCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface DashboardLayoutProps {
  children: React.ReactNode;
  user: User;
}

export function DashboardLayout({ children, user }: DashboardLayoutProps) {
  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      <Navbar role={user.role} />
      <MobileNav role={user.role} />
      
      <main className="flex-1 md:ml-64 flex flex-col pb-20 md:pb-0">
        <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-md border-b border-border h-16 flex items-center justify-between px-4 md:px-8">
          <div className="flex-1 max-w-md hidden sm:block">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
              <Input placeholder="Search records..." className="pl-10 bg-muted/50 border-none h-9 focus-visible:ring-1" />
            </div>
          </div>
          
          <div className="flex items-center gap-2 md:gap-4">
            <Button variant="ghost" size="icon" className="relative">
              <Bell size={20} className="text-muted-foreground" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-accent rounded-full border-2 border-card"></span>
            </Button>
            
            <div className="h-8 w-px bg-border mx-2 hidden sm:block"></div>
            
            <div className="flex items-center gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold leading-none">{user.name}</p>
                <p className="text-xs text-muted-foreground mt-1 capitalize">{user.role.toLowerCase()}</p>
              </div>
              <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center overflow-hidden border border-border">
                {user.avatar ? (
                  <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  <UserCircle size={24} className="text-primary/60" />
                )}
              </div>
            </div>
          </div>
        </header>

        <div className="p-4 md:p-8 flex-1 animate-in fade-in duration-300">
          {children}
        </div>
      </main>
    </div>
  );
}