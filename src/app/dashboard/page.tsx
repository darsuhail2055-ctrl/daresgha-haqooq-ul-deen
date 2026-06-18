
'use client';

import { useState, useEffect, useMemo } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useCollection, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Users, Calendar, ArrowRight, GraduationCap, Loader2, Heart, 
  ShieldAlert, BookOpen, Clock, ClipboardCheck,
  BarChart3, UserPlus, Megaphone,
  User as UserIcon, Book, Star
} from 'lucide-react';
import Link from 'next/link';
import { collection, query, limit, orderBy, doc, where } from 'firebase/firestore';
import { User, Notice, Student, AttendanceRecord } from '@/lib/types';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

export default function Dashboard() {
  const { user, loading: userLoading } = useUser();
  const db = useFirestore();
  const [mounted, setMounted] = useState(false);
  const [activeChildId, setActiveChildId] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const profileDocRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);

  const { data: profileData, loading: profileLoading } = useDoc<User>(profileDocRef);

  const isAdmin = profileData?.role === 'PRIMARY_ADMIN' || profileData?.role === 'SUB_ADMIN';
  const isTeacher = profileData?.role === 'TEACHER';
  const isStaff = isAdmin || isTeacher;
  const isParent = profileData?.role === 'PARENT';
  const isStudent = profileData?.role === 'STUDENT';

  const studentsQuery = useMemoFirebase(() => {
    if (!db || !profileData || !isStaff) return null;
    return collection(db, 'students');
  }, [db, isStaff, profileData]);
  const { data: students } = useCollection<Student>(studentsQuery);

  const noticesQuery = useMemoFirebase(() => {
    if (!db || !profileData) return null;
    return query(collection(db, 'notices'), orderBy('date', 'desc'), limit(5));
  }, [db, profileData]);
  const { data: notices } = useCollection<Notice>(noticesQuery);

  const childrenQuery = useMemoFirebase(() => {
    if (!db || !profileData || !isParent || !profileData.studentIds?.length) return null;
    return query(collection(db, 'students'), where('id', 'in', profileData.studentIds));
  }, [db, isParent, profileData]);
  const { data: children } = useCollection<Student>(childrenQuery);

  const studentSelfAttendanceQuery = useMemoFirebase(() => {
    if (!db || !profileData || !isStudent || !user) return null;
    return query(collection(db, 'attendance'), where('studentId', '==', user.uid), orderBy('date', 'desc'), limit(10));
  }, [db, isStudent, user, profileData]);
  const { data: studentSelfAttendance } = useCollection<AttendanceRecord>(studentSelfAttendanceQuery);

  const childAttendanceQuery = useMemoFirebase(() => {
    if (!db || !profileData || !isParent || !activeChildId) return null;
    return query(collection(db, 'attendance'), where('studentId', '==', activeChildId), orderBy('date', 'desc'), limit(10));
  }, [db, isParent, activeChildId, profileData]);
  const { data: childAttendance } = useCollection<AttendanceRecord>(childAttendanceQuery);

  useEffect(() => {
    if (children && children.length > 0 && !activeChildId) {
      setActiveChildId(children[0].id);
    }
  }, [children, activeChildId]);

  const stats = useMemo(() => {
    if (!mounted) return null;
    const totalStudents = students?.length || 0;
    const boysCount = students?.filter(s => s.gender === 'Male').length || 0;
    const girlsCount = students?.filter(s => s.gender === 'Female').length || 0;
    
    return {
      totalStudents,
      boysCount,
      girlsCount,
      totalNotices: notices?.length || 0,
    };
  }, [mounted, students, notices]);

  const attendanceToDisplay = isStudent ? (studentSelfAttendance || []) : (childAttendance || []);

  if (!mounted || userLoading || profileLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  const userData = profileData;
  if (!userData) return null;

  return (
    <DashboardLayout user={userData}>
      <div className="space-y-8 pb-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary">Welcome, {userData.name}!</h1>
            <p className="text-muted-foreground mt-1">
              Your {userData.role.replace('_', ' ')} Dashboard • {format(new Date(), 'PPPP')}
            </p>
          </div>
          <Badge variant="outline" className="text-primary border-primary flex items-center gap-1.5 py-1.5 px-3">
            {isAdmin ? <ShieldAlert size={14} /> : <UserIcon size={14} />}
            {userData.role.replace('_', ' ')}
          </Badge>
        </div>

        {isStaff && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Total Students" value={stats?.totalStudents.toString() || '0'} icon={<Users className="text-primary" />} trend="Total" color="bg-primary/10" />
            <StatCard title="Boys" value={stats?.boysCount.toString() || '0'} icon={<Users className="text-blue-600" />} trend="Live" color="bg-blue-100" />
            <StatCard title="Girls" value={stats?.girlsCount.toString() || '0'} icon={<Users className="text-pink-600" />} trend="Live" color="bg-pink-100" />
            <StatCard title="Announcements" value={stats?.totalNotices.toString() || '0'} icon={<Megaphone className="text-accent" />} trend="Recent" color="bg-accent/10" />
          </div>
        )}

        {(isStudent || (isParent && activeChildId)) && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-2 border-none shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <ClipboardCheck size={20} className="text-primary" />
                  Recent Attendance
                </CardTitle>
                <CardDescription>
                  {isParent ? `Tracking for ${children?.find(c => c.id === activeChildId)?.name}` : 'Your personal records'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {(attendanceToDisplay || []).map((record, i) => (
                    <div key={i} className="flex items-center justify-between p-4 rounded-xl bg-muted/30 border">
                      <div className="flex items-center gap-4">
                        <Calendar size={16} className="text-muted-foreground" />
                        <div>
                          <p className="text-sm font-bold">
                            {record.date ? format(new Date(record.date), 'MMMM d, yyyy') : 'N/A'}
                          </p>
                          <p className="text-[10px] text-muted-foreground">{record.time}</p>
                        </div>
                      </div>
                      <Badge className={cn(
                        "text-white font-bold",
                        record.status === 'Present' ? 'bg-green-600' : 
                        record.status === 'Absent' ? 'bg-red-600' : 'bg-amber-600'
                      )}>
                        {record.status}
                      </Badge>
                    </div>
                  ))}
                  {(!attendanceToDisplay || attendanceToDisplay.length === 0) && (
                    <div className="py-8 text-center text-muted-foreground italic">No attendance records found.</div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">Quick Links</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button variant="outline" className="w-full justify-start gap-3" asChild>
                  <Link href="/academics"><GraduationCap size={16} /> Academics</Link>
                </Button>
                <Button variant="outline" className="w-full justify-start gap-3" asChild>
                  <Link href="/homework"><Book size={16} /> Homework</Link>
                </Button>
                <Button variant="outline" className="w-full justify-start gap-3" asChild>
                  <Link href="/timetable"><Clock size={16} /> Schedule</Link>
                </Button>
                {isStudent && (
                  <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 text-center">
                    <Star className="mx-auto text-primary mb-2" size={24} />
                    <p className="text-xs font-bold text-primary">Class: {userData.className}</p>
                    <p className="text-[10px] text-muted-foreground">Roll: {userData.rollNumber}</p>
                    <Badge variant="secondary" className="mt-2 text-[9px]">{userData.gender}</Badge>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Card className="border-none shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Announcements</CardTitle>
                  <CardDescription>Latest news from school administration</CardDescription>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/notices" className="flex items-center gap-2">View all <ArrowRight size={14} /></Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {notices && notices.length > 0 ? notices.map((notice) => (
                  <div key={notice.id} className="p-4 rounded-xl bg-muted/20 border border-border/30">
                    <div className="flex justify-between items-start mb-1">
                      <h3 className="font-bold text-primary">{notice.title}</h3>
                      <span className="text-[10px] text-muted-foreground">{notice.date}</span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{notice.content}</p>
                  </div>
                )) : (
                  <div className="text-center py-8 text-muted-foreground">No recent announcements.</div>
                )}
              </CardContent>
            </Card>

            {isAdmin && (
              <Card className="border-none shadow-sm">
                <CardHeader><CardTitle className="text-lg">Admin Tools</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <ActionBtn href="/students" icon={<UserPlus size={20} />} label="Add Student" />
                  <ActionBtn href="/attendance" icon={<ClipboardCheck size={20} />} label="Mark Attendance" />
                  <ActionBtn href="/notices" icon={<Megaphone size={20} />} label="Post Notice" />
                  <ActionBtn href="/admins" icon={<ShieldAlert size={20} />} label="System Admins" color="text-destructive border-destructive/20 hover:bg-destructive/5" />
                </CardContent>
              </Card>
            )}
          </div>
          
          <div className="space-y-6">
             {isParent && children && children.length > 0 && (
               <Card className="border-none shadow-sm bg-accent/5">
                 <CardHeader><CardTitle className="text-sm font-bold">Child Selector</CardTitle></CardHeader>
                 <CardContent className="space-y-2">
                   {children.map(child => (
                     <Button 
                       key={child.id} 
                       variant={activeChildId === child.id ? "default" : "outline"} 
                       className="w-full justify-start"
                       onClick={() => setActiveChildId(child.id)}
                     >
                       {child.name} ({child.gender})
                     </Button>
                   ))}
                 </CardContent>
               </Card>
             )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

function StatCard({ title, value, icon, trend, color }: { title: string, value: string, icon: React.ReactNode, trend?: string, color?: string }) {
  return (
    <Card className="border-none shadow-sm">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className={`p-2 rounded-lg ${color || 'bg-muted'}`}>{icon}</div>
          {trend && <Badge variant="secondary" className="text-[9px]">{trend}</Badge>}
        </div>
        <p className="text-[10px] text-muted-foreground uppercase font-bold">{title}</p>
        <p className="text-2xl font-extrabold mt-1">{value}</p>
      </CardContent>
    </Card>
  );
}

function ActionBtn({ href, icon, label, color }: { href: string, icon: React.ReactNode, label: string, color?: string }) {
  return (
    <Button variant="outline" className={`h-20 flex flex-col gap-2 rounded-xl ${color}`} asChild>
      <Link href={href}>
        {icon}
        <span className="text-[10px] font-bold">{label}</span>
      </Link>
    </Button>
  );
}
