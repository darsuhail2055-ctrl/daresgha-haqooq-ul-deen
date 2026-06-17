
'use client';

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useCollection, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Users, Calendar, ArrowRight, GraduationCap, Loader2, Heart, ShieldCheck, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { collection, query, limit, orderBy, doc } from 'firebase/firestore';
import { User, Notice, Student, Parent } from '@/lib/types';

export default function Dashboard() {
  const { user, loading: userLoading } = useUser();
  const db = useFirestore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const profileDocRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);

  const { data: profileData, loading: profileLoading } = useDoc<User>(profileDocRef);

  const isAdmin = profileData?.role === 'PRIMARY_ADMIN' || profileData?.role === 'SUB_ADMIN';
  const isPrimary = profileData?.role === 'PRIMARY_ADMIN';
  const isStaff = isAdmin || profileData?.role === 'TEACHER';

  // Only query management collections if the user has the appropriate role
  const studentsQuery = useMemoFirebase(() => {
    if (!db || !isStaff) return null;
    return collection(db, 'students');
  }, [db, isStaff]);

  const parentsQuery = useMemoFirebase(() => {
    if (!db || !isStaff) return null;
    return collection(db, 'parents');
  }, [db, isStaff]);

  const noticesQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(collection(db, 'notices'), orderBy('date', 'desc'), limit(3));
  }, [db, user]);
  
  const { data: students, loading: studentsLoading } = useCollection<Student>(studentsQuery);
  const { data: parents, loading: parentsLoading } = useCollection<Parent>(parentsQuery);
  const { data: notices, loading: noticesLoading } = useCollection<Notice>(noticesQuery);

  if (!mounted || userLoading || profileLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  const userData = profileData || (user ? { 
    id: user.uid,
    name: user.displayName || user.email?.split('@')[0] || 'User', 
    role: 'STUDENT' as const,
    email: user.email || ''
  } : null);

  if (!userData) return null;

  return (
    <DashboardLayout user={userData as User}>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary">Welcome, {userData?.name}!</h1>
            <p className="text-muted-foreground mt-1">
              {userData.role.replace('_', ' ')} Console
            </p>
          </div>
          {isAdmin && (
            <Badge variant="outline" className="text-primary border-primary flex items-center gap-1.5 py-1.5 px-3">
              {isPrimary ? <ShieldAlert size={14} /> : <ShieldCheck size={14} />}
              {userData.role.replace('_', ' ')} Access
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Students" value={!isStaff ? "Restricted" : (studentsLoading ? "..." : (students?.length || 0).toString())} icon={<Users className="text-primary" />} trend="Live" />
          <StatCard title="Linked Parents" value={!isStaff ? "Restricted" : (parentsLoading ? "..." : (parents?.length || 0).toString())} icon={<Heart className="text-accent" />} trend="Live" />
          <StatCard title="Total Staff" value="12" icon={<GraduationCap className="text-primary" />} trend="Current" />
          <StatCard title="Active Notices" value={noticesLoading ? "..." : (notices?.length || 0).toString()} icon={<Calendar className="text-accent" />} trend="Latest" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <Card className="border-none shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg">Recent Notices</CardTitle>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/notices" className="flex items-center gap-2">View all <ArrowRight size={14} /></Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {noticesLoading ? (
                  <div className="flex justify-center py-4"><Loader2 className="animate-spin text-muted-foreground" size={20} /></div>
                ) : notices && notices.length > 0 ? notices.map((notice) => (
                  <div key={notice.id} className="p-4 rounded-lg bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold text-primary">{notice.title}</h3>
                      <Badge variant="secondary" className="text-[10px]">{notice.date}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">{notice.content}</p>
                  </div>
                )) : (
                  <p className="text-sm text-muted-foreground italic">No recent notices found.</p>
                )}
              </CardContent>
            </Card>

            {isAdmin && (
              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Administrative Actions</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <Button variant="outline" className="h-20 flex flex-col gap-2" asChild>
                    <Link href="/students">
                      <Users size={20} />
                      <span>Student Registry</span>
                    </Link>
                  </Button>
                  <Button variant="outline" className="h-20 flex flex-col gap-2" asChild>
                    <Link href="/attendance">
                      <ShieldCheck size={20} />
                      <span>Mark Attendance</span>
                    </Link>
                  </Button>
                  {isPrimary && (
                    <Button variant="outline" className="h-20 flex flex-col gap-2 border-accent/50 text-accent" asChild>
                      <Link href="/admins">
                        <ShieldAlert size={20} />
                        <span>Manage Admins</span>
                      </Link>
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          <div className="space-y-8">
            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">Academic Stats</CardTitle>
                <CardDescription>School Performance Overview</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                   <div className="flex justify-between items-center text-sm">
                     <span className="text-muted-foreground">Attendance (Avg)</span>
                     <span className="font-bold">92%</span>
                   </div>
                   <div className="flex justify-between items-center text-sm">
                     <span className="text-muted-foreground">Pending Tasks</span>
                     <span className="font-bold">45</span>
                   </div>
                   <Button className="w-full mt-4" variant="secondary" asChild>
                      <Link href="/academics">Full Reports</Link>
                   </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

function StatCard({ title, value, icon, trend }: { title: string, value: string, icon: React.ReactNode, trend?: string }) {
  return (
    <Card className="border-none shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-2">
          <div className="p-2 bg-muted rounded-lg">{icon}</div>
          {trend && <span className="text-[10px] font-semibold text-accent">{trend}</span>}
        </div>
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">{title}</p>
          <p className="text-2xl font-bold text-foreground mt-1">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}
