"use client"

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Users, Calendar, ClipboardCheck, ArrowRight, BookOpen, GraduationCap, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { collection, query, limit, orderBy } from 'firebase/firestore';
import { User, Notice, Student } from '@/lib/types';
import { MOCK_STUDENTS, MOCK_PARENTS, MOCK_NOTICES } from '@/lib/mock-data';

export default function Dashboard() {
  const { user, loading: userLoading } = useUser();
  const db = useFirestore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const studentsQuery = useMemoFirebase(() => db ? collection(db, 'students') : null, [db]);
  const parentsQuery = useMemoFirebase(() => db ? collection(db, 'parents') : null, [db]);
  const noticesQuery = useMemoFirebase(() => db ? query(collection(db, 'notices'), orderBy('date', 'desc'), limit(3)) : null, [db]);
  
  const { data: students, loading: studentsLoading } = useCollection<Student>(studentsQuery);
  const { data: parents, loading: parentsLoading } = useCollection<any>(parentsQuery);
  const { data: notices, loading: noticesLoading } = useCollection<Notice>(noticesQuery);

  if (!mounted || userLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  // userLoading is handled, and useUser hook returns a mock if Firebase is missing.
  if (!user) return null;

  const userData = user as unknown as User;
  const role = userData.role || 'STUDENT';

  // Fallback data for Development mode
  const displayStudents = students || MOCK_STUDENTS;
  const displayParents = parents || MOCK_PARENTS;
  const displayNotices = notices || MOCK_NOTICES;

  return (
    <DashboardLayout user={userData}>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-primary">Welcome back, {userData.name.split(' ')[0]}!</h1>
          <p className="text-muted-foreground mt-1">Here is what is happening in ScholarLite today.</p>
          {!db && <Badge variant="outline" className="mt-2 border-accent text-accent">Demo Mode Active</Badge>}
        </div>

        {/* Top Stats - Role Dependent */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {role === 'ADMIN' || role === 'TEACHER' ? (
            <>
              <StatCard 
                title="Total Students" 
                value={studentsLoading ? "..." : (displayStudents.length.toString())} 
                icon={<Users className="text-primary" />} 
                trend={!db ? "Demo" : "Live"} 
              />
              <StatCard 
                title="Linked Parents" 
                value={parentsLoading ? "..." : (displayParents.length.toString())} 
                icon={<ClipboardCheck className="text-accent" />} 
                trend={!db ? "Demo" : "Live"} 
              />
              <StatCard title="Total Staff" value="12" icon={<GraduationCap className="text-primary" />} trend="Current" />
              <StatCard title="Active Notices" value={noticesLoading ? "..." : (displayNotices.length.toString())} icon={<Calendar className="text-accent" />} trend="Latest" />
            </>
          ) : (
            <>
              <StatCard title="Attendance" value="92%" icon={<ClipboardCheck className="text-primary" />} trend="High" />
              <StatCard title="Home Assignments" value="3 Pending" icon={<BookOpen className="text-accent" />} trend="Due this week" />
              <StatCard title="Upcoming Exams" value="2" icon={<Calendar className="text-primary" />} trend="Starting Oct 15" />
              <StatCard title="Recent Grade" value="A-" icon={<GraduationCap className="text-accent" />} trend="Mathematics" />
            </>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-8">
            {/* Notices Section */}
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
                ) : displayNotices && displayNotices.length > 0 ? displayNotices.map((notice) => (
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

            {/* Role specific content area */}
            {role === 'ADMIN' || role === 'TEACHER' ? (
              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Administrative Actions</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Button variant="outline" className="h-20 flex flex-col gap-2" asChild>
                    <Link href="/students">
                      <Users size={20} />
                      <span>Student Registry</span>
                    </Link>
                  </Button>
                  <Button variant="outline" className="h-20 flex flex-col gap-2" asChild>
                    <Link href="/attendance">
                      <ClipboardCheck size={20} />
                      <span>Track Attendance</span>
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Upcoming Homework</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                   <p className="text-sm text-muted-foreground italic">No pending homework assignments found.</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar Column */}
          <div className="space-y-8">
            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">School Timetable</CardTitle>
                <CardDescription>Today's Schedule</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <ScheduleItem time="08:30" subject="Mathematics" room="Room 201" status="ongoing" />
                  <ScheduleItem time="09:30" subject="Science" room="Lab 1" />
                  <ScheduleItem time="10:30" subject="Recess" room="Cafeteria" variant="break" />
                  <ScheduleItem time="11:00" subject="History" room="Room 105" />
                </div>
                <Button variant="outline" className="w-full mt-2" size="sm">Full Timetable</Button>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">Support Center</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Need help with the platform or have a query for the administration?
                </p>
                <Button variant="secondary" className="w-full">
                  Contact Support
                </Button>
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

function ScheduleItem({ time, subject, room, status, variant }: { time: string, subject: string, room: string, status?: 'ongoing', variant?: 'break' }) {
  return (
    <div className={cn(
      "flex items-center gap-3 p-3 rounded-md border",
      status === 'ongoing' ? "border-primary bg-primary/5" : "border-border",
      variant === 'break' ? "bg-muted/50 opacity-60" : ""
    )}>
      <div className="text-xs font-bold text-muted-foreground w-10">{time}</div>
      <div className="flex-1">
        <p className="text-sm font-semibold">{subject}</p>
        <p className="text-[10px] text-muted-foreground uppercase">{room}</p>
      </div>
      {status === 'ongoing' && <Badge className="text-[9px] bg-primary animate-pulse">Live</Badge>}
    </div>
  );
}