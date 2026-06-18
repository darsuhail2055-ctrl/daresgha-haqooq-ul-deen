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
  Megaphone, User as UserIcon, Book, Star, Wallet
} from 'lucide-react';
import Link from 'next/link';
import { collection, query, limit, orderBy, doc, where, setDoc } from 'firebase/firestore';
import { User, Notice, Student, AttendanceRecord, Homework } from '@/lib/types';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

export default function Dashboard() {
  const { user, loading: userLoading } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [activeChildId, setActiveChildId] = useState<string | null>(null);
  const [isRepairing, setIsRepairing] = useState(false);

  const profileDocRef = useMemoFirebase(() => {
    if (!db || !user?.uid) return null;
    return doc(db, 'users', user.uid);
  }, [db, user?.uid]);

  const { data: profileData, loading: profileLoading } = useDoc<User>(profileDocRef);

  // --- Automatic Profile Recovery (Repair) ---
  useEffect(() => {
    const repairProfile = async () => {
      if (!profileLoading && !profileData && user && db && !isRepairing) {
        console.warn('Profile missing for authenticated user. Initiating automatic recovery.');
        setIsRepairing(true);
        const userRef = doc(db, 'users', user.uid);
        
        const PRIMARY_ADMIN_EMAIL = 'darsuhail2055@gmail.com';
        const finalRole = user.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase() ? 'PRIMARY_ADMIN' : 'STUDENT';

        const repairedProfile: User = {
          id: user.uid,
          name: user.displayName || user.email?.split('@')[0] || 'System User',
          email: user.email?.toLowerCase() || '',
          role: finalRole,
          status: 'Active',
          studentIds: [],
        };

        try {
          await setDoc(userRef, repairedProfile, { merge: true });
          toast({
            title: "Profile Repaired",
            description: "Your missing user profile has been automatically recovered."
          });
        } catch (error) {
          console.error('Failed to repair profile:', error);
        } finally {
          setIsRepairing(false);
        }
      }
    };

    repairProfile();
  }, [profileLoading, profileData, user, db, isRepairing, toast]);

  const isAdmin = profileData?.role === 'PRIMARY_ADMIN' || profileData?.role === 'SUB_ADMIN';
  const isTeacher = profileData?.role === 'TEACHER';
  const isStaff = isAdmin || isTeacher;
  const isParent = profileData?.role === 'PARENT';
  const isStudent = profileData?.role === 'STUDENT';

  const studentsQuery = useMemoFirebase(() => {
    if (!db || !isStaff) return null;
    return collection(db, 'students');
  }, [db, isStaff]);
  const { data: students } = useCollection<Student>(studentsQuery);

  const noticesQuery = useMemoFirebase(() => {
    if (!db) return null;
    return query(collection(db, 'notices'), orderBy('date', 'desc'), limit(5));
  }, [db]);
  const { data: notices } = useCollection<Notice>(noticesQuery);

  const childrenQuery = useMemoFirebase(() => {
    if (!db || !isParent || !profileData?.studentIds?.length) return null;
    return query(collection(db, 'students'), where('id', 'in', profileData.studentIds));
  }, [db, isParent, profileData?.studentIds]);
  const { data: children } = useCollection<Student>(childrenQuery);

  const currentDisplayId = isStudent ? user?.uid : activeChildId;

  const attendanceQuery = useMemoFirebase(() => {
    if (!db || !currentDisplayId) return null;
    return query(collection(db, 'attendance'), where('studentId', '==', currentDisplayId), orderBy('date', 'desc'), limit(5));
  }, [db, currentDisplayId]);
  const { data: attendance } = useCollection<AttendanceRecord>(attendanceQuery);

  const homeworkQuery = useMemoFirebase(() => {
    if (!db || (!isStudent && !isParent)) return null;
    return query(collection(db, 'homework'), orderBy('dueDate', 'asc'), limit(3));
  }, [db, isStudent, isParent]);
  const { data: recentHomework } = useCollection<Homework>(homeworkQuery);

  const gradesQuery = useMemoFirebase(() => {
    if (!db || !currentDisplayId) return null;
    return query(collection(db, 'grades'), where('studentId', '==', currentDisplayId), limit(5));
  }, [db, currentDisplayId]);
  const { data: grades } = useCollection<any>(gradesQuery);

  useEffect(() => {
    if (children && children.length > 0 && !activeChildId) {
      setActiveChildId(children[0].id);
    }
  }, [children, activeChildId]);

  const stats = useMemo(() => {
    if (!students) return { totalStudents: 0, boysCount: 0, girlsCount: 0, totalNotices: notices?.length || 0 };
    const totalStudents = students.length;
    const boysCount = students.filter(s => s.gender === 'Male').length;
    const girlsCount = students.filter(s => s.gender === 'Female').length;
    return { totalStudents, boysCount, girlsCount, totalNotices: notices?.length || 0 };
  }, [students, notices]);

  if (userLoading || profileLoading || isRepairing) {
    return <div className="flex flex-col items-center justify-center h-screen space-y-4">
      <Loader2 className="animate-spin text-primary" size={40} />
      {isRepairing && <p className="text-sm font-medium animate-pulse">Syncing user data...</p>}
    </div>;
  }

  if (!profileData) {
    return (
      <div className="flex flex-col items-center justify-center h-screen p-4 text-center">
        <ShieldAlert className="text-destructive mb-4" size={48} />
        <h2 className="text-2xl font-bold">Session Syncing</h2>
        <p className="text-muted-foreground mt-2 max-w-sm">
          We are finalizing your profile synchronization. If this takes more than a few seconds, please try refreshing.
        </p>
        <Button variant="outline" className="mt-6" onClick={() => window.location.reload()}>
          Refresh Dashboard
        </Button>
      </div>
    );
  }

  return (
    <DashboardLayout user={profileData}>
      <div className="space-y-8 pb-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary tracking-tight">Welcome, {profileData.name}!</h1>
            <p className="text-muted-foreground mt-1">Your {profileData.role?.replace('_', ' ')} Portal • {format(new Date(), 'PPPP')}</p>
          </div>
          <Badge variant="outline" className="text-primary border-primary flex items-center gap-1.5 py-1.5 px-3 bg-primary/5 font-bold">
            {isAdmin ? <ShieldAlert size={14} /> : isParent ? <Heart size={14} /> : <UserIcon size={14} />}
            {profileData.role?.replace('_', ' ')}
          </Badge>
        </div>

        {isStaff && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Total Students" value={stats.totalStudents.toString()} icon={<Users className="text-primary" />} trend="Registry" color="bg-primary/10" />
            <StatCard title="Boys" value={stats.boysCount.toString()} icon={<Users className="text-blue-600" />} trend="Active" color="bg-blue-50" />
            <StatCard title="Girls" value={stats.girlsCount.toString()} icon={<Users className="text-pink-600" />} trend="Active" color="bg-pink-50" />
            <StatCard title="Broadcasts" value={stats.totalNotices.toString()} icon={<Megaphone className="text-accent" />} trend="Latest" color="bg-accent/10" />
          </div>
        )}

        {(isStudent || (isParent && activeChildId)) && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Card className="border-none shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2"><ClipboardCheck size={20} className="text-primary" /> Recent Attendance</CardTitle>
                    <CardDescription>{isParent ? `Tracking for ${children?.find(c => c.id === activeChildId)?.name}` : 'Your personal records'}</CardDescription>
                  </div>
                  {isParent && children && children.length > 1 && (
                    <select 
                      className="h-8 px-2 border rounded-md text-xs bg-muted/50 font-bold outline-none"
                      onChange={(e) => setActiveChildId(e.target.value)}
                      value={activeChildId || ''}
                    >
                      {children.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {attendance && attendance.length > 0 ? attendance.map((record, i) => (
                      <div key={i} className="flex items-center justify-between p-4 rounded-xl bg-muted/30 border border-border/50">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-lg bg-card flex items-center justify-center border shadow-sm"><Calendar size={16} className="text-primary" /></div>
                          <div>
                            <p className="text-sm font-bold">{record.date ? format(new Date(record.date), 'MMMM d, yyyy') : 'N/A'}</p>
                            <p className="text-[10px] text-muted-foreground uppercase font-black">{record.time || '08:00 AM'}</p>
                          </div>
                        </div>
                        <Badge className={cn("text-white font-bold", record.status === 'Present' ? 'bg-green-600' : record.status === 'Absent' ? 'bg-red-600' : 'bg-amber-600')}>
                          {record.status}
                        </Badge>
                      </div>
                    )) : (
                      <div className="py-12 text-center text-muted-foreground italic border-2 border-dashed rounded-xl">No recent attendance found.</div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2"><GraduationCap size={20} className="text-primary" /> Academic Performance</CardTitle>
                  <CardDescription>Latest scores and results</CardDescription>
                </CardHeader>
                <CardContent>
                   <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {grades && grades.length > 0 ? grades.map((g: any, i: number) => (
                        <div key={i} className="p-4 rounded-xl bg-accent/5 border border-accent/20 flex justify-between items-center">
                          <div>
                            <p className="text-xs font-black uppercase text-accent">{g.subject}</p>
                            <p className="text-lg font-bold">{g.grade}%</p>
                          </div>
                          <Badge variant="outline" className="text-[10px]">{g.term || 'Term 1'}</Badge>
                        </div>
                      )) : (
                        <div className="col-span-full py-8 text-center text-muted-foreground italic border-2 border-dashed rounded-xl">No results published yet.</div>
                      )}
                   </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card className="border-none shadow-sm bg-primary/5 border border-primary/20">
                <CardHeader><CardTitle className="text-sm font-black uppercase tracking-widest text-primary">Pending Homework</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  {recentHomework && recentHomework.length > 0 ? recentHomework.map((h, i) => (
                    <div key={i} className="p-3 bg-white/80 backdrop-blur rounded-lg border border-primary/10 shadow-sm">
                      <p className="text-sm font-bold text-primary">{h.subject}</p>
                      <p className="text-[10px] text-muted-foreground line-clamp-2 mt-1">{h.description}</p>
                      <div className="flex items-center gap-1 mt-2 text-[9px] font-black text-accent uppercase">
                        <Clock size={10} /> Due: {h.dueDate}
                      </div>
                    </div>
                  )) : (
                    <div className="text-center py-6 text-muted-foreground text-xs italic">All caught up!</div>
                  )}
                  <Button variant="link" className="w-full text-xs text-primary font-bold" asChild>
                    <Link href="/homework">View All Assignments <ArrowRight size={12} className="ml-1" /></Link>
                  </Button>
                </CardContent>
              </Card>

              <Card className="border-none shadow-sm">
                <CardHeader><CardTitle className="text-sm font-black uppercase tracking-widest text-muted-foreground">Finance Overview</CardTitle></CardHeader>
                <CardContent>
                   <div className="p-4 rounded-xl bg-muted/50 border border-border text-center">
                     <Wallet className="mx-auto text-muted-foreground mb-2" size={24} />
                     <p className="text-xs font-bold">Current Dues</p>
                     <p className="text-2xl font-black text-primary">$0.00</p>
                     <Badge variant="secondary" className="mt-2 text-[9px] font-black">ALL PAID</Badge>
                   </div>
                </CardContent>
              </Card>
            </div>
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
                  <div key={notice.id} className="p-4 rounded-xl bg-muted/20 border border-border/30 hover:border-primary/20 transition-all">
                    <div className="flex justify-between items-start mb-1">
                      <h3 className="font-bold text-primary">{notice.title}</h3>
                      <span className="text-[10px] text-muted-foreground font-mono">{notice.date}</span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{notice.content}</p>
                  </div>
                )) : (
                  <div className="text-center py-12 text-muted-foreground italic bg-muted/10 rounded-xl">No recent announcements posted.</div>
                )}
              </CardContent>
            </Card>

            {isAdmin && (
              <Card className="border-none shadow-sm">
                <CardHeader><CardTitle className="text-lg">Administrative Console</CardTitle></CardHeader>
                <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <ActionBtn href="/students" icon={<GraduationCap size={20} />} label="Students" />
                  <ActionBtn href="/attendance" icon={<ClipboardCheck size={20} />} label="Attendance" />
                  <ActionBtn href="/notices" icon={<Megaphone size={20} />} label="Notices" />
                  <ActionBtn href="/admins" icon={<ShieldAlert size={20} />} label="Admins" color="text-destructive border-destructive/10 hover:bg-destructive/5" />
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
    <Card className="border-none shadow-sm hover:shadow-md transition-all">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className={`p-2 rounded-lg ${color || 'bg-muted'}`}>{icon}</div>
          {trend && <Badge variant="secondary" className="text-[9px] uppercase font-black">{trend}</Badge>}
        </div>
        <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">{title}</p>
        <p className="text-3xl font-extrabold mt-1">{value}</p>
      </CardContent>
    </Card>
  );
}

function ActionBtn({ href, icon, label, color }: { href: string, icon: React.ReactNode, label: string, color?: string }) {
  return (
    <Button variant="outline" className={`h-24 flex flex-col gap-2 rounded-2xl ${color || 'border-border/50 hover:border-primary/30 hover:bg-primary/5'}`} asChild>
      <Link href={href}>
        {icon}
        <span className="text-[11px] font-black uppercase tracking-tight">{label}</span>
      </Link>
    </Button>
  );
}
