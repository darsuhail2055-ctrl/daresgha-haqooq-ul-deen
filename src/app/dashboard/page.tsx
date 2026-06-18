
'use client';

import { useState, useEffect, useMemo } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useCollection, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Users, Calendar, ArrowRight, GraduationCap, Loader2, Heart, 
  ShieldAlert, ClipboardCheck,
  Megaphone, User as UserIcon, Clock, Wallet
} from 'lucide-react';
import Link from 'next/link';
import { collection, query, limit, orderBy, doc, where, setDoc } from 'firebase/firestore';
import { User, Notice, Student, AttendanceRecord } from '@/lib/types';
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

  // --- Automatic Profile Recovery & Role Repair ---
  useEffect(() => {
    const repairProfile = async () => {
      if (!profileLoading && !profileData && user && db && !isRepairing) {
        setIsRepairing(true);
        const userRef = doc(db, 'users', user.uid);
        
        // Institutional override for primary admin
        const PRIMARY_ADMIN_EMAIL = 'darsuhail2055@gmail.com';
        const finalRole = user.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase() ? 'PRIMARY_ADMIN' : 'STUDENT';

        const repairedProfile: User = {
          id: user.uid,
          name: user.displayName || user.email?.split('@')[0] || 'Institutional User',
          email: user.email?.toLowerCase() || '',
          role: finalRole,
          status: 'Active',
          studentIds: [],
        };

        try {
          await setDoc(userRef, repairedProfile, { merge: true });
          toast({
            title: "Session Synchronized",
            description: "Institutional profile has been verified and restored."
          });
        } catch (error) {
          console.error('Institutional repair failed:', error);
        } finally {
          setIsRepairing(false);
        }
      }
    };

    repairProfile();
  }, [profileLoading, profileData, user, db, isRepairing, toast]);

  const role = profileData?.role;
  const isAdmin = role === 'PRIMARY_ADMIN' || role === 'SUB_ADMIN';
  const isTeacher = role === 'TEACHER';
  const isStaff = isAdmin || isTeacher;
  const isParent = role === 'PARENT';
  const isStudent = role === 'STUDENT';

  // --- Staff Data ---
  const studentsQuery = useMemoFirebase(() => {
    if (!db || !isStaff || profileLoading || !profileData) return null;
    return collection(db, 'students');
  }, [db, isStaff, profileLoading, profileData]);
  const { data: students } = useCollection<Student>(studentsQuery);

  const staffQuery = useMemoFirebase(() => {
    if (!db || !isAdmin || profileLoading || !profileData) return null;
    return query(collection(db, 'users'), where('role', 'in', ['PRIMARY_ADMIN', 'SUB_ADMIN', 'TEACHER']));
  }, [db, isAdmin, profileLoading, profileData]);
  const { data: staffList } = useCollection<User>(staffQuery);

  // --- Notice Board ---
  const noticesQuery = useMemoFirebase(() => {
    if (!db || !profileData || profileLoading) return null;
    return query(collection(db, 'notices'), orderBy('date', 'desc'), limit(5));
  }, [db, profileData, profileLoading]);
  const { data: notices } = useCollection<Notice>(noticesQuery);

  // --- Parent Specific ---
  const childrenQuery = useMemoFirebase(() => {
    if (!db || !isParent || !profileData?.studentIds?.length || profileLoading) return null;
    return query(collection(db, 'students'), where('id', 'in', profileData.studentIds));
  }, [db, isParent, profileData?.studentIds, profileLoading]);
  const { data: children } = useCollection<Student>(childrenQuery);

  // Resolve which student information to display
  const currentDisplayId = isStudent ? user?.uid : activeChildId;

  const attendanceQuery = useMemoFirebase(() => {
    if (!db || !currentDisplayId || profileLoading || !profileData) return null;
    return query(collection(db, 'attendance'), where('studentId', '==', currentDisplayId), limit(10));
  }, [db, currentDisplayId, profileLoading, profileData]);
  
  const { data: rawAttendance } = useCollection<AttendanceRecord>(attendanceQuery);

  const attendance = useMemo(() => {
    if (!rawAttendance) return [];
    return [...rawAttendance]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5);
  }, [rawAttendance]);

  useEffect(() => {
    if (children && children.length > 0 && !activeChildId) {
      setActiveChildId(children[0].id);
    }
  }, [children, activeChildId]);

  const stats = useMemo(() => {
    if (!students) return { totalStudents: 0, boysCount: 0, girlsCount: 0, totalNotices: notices?.length || 0, staffCount: staffList?.length || 0 };
    const totalStudents = students.length;
    const boysCount = students.filter(s => s.gender === 'Male').length;
    const girlsCount = students.filter(s => s.gender === 'Female').length;
    return { totalStudents, boysCount, girlsCount, totalNotices: notices?.length || 0, staffCount: staffList?.length || 0 };
  }, [students, notices, staffList]);

  if (userLoading || profileLoading || isRepairing) {
    return (
      <div className="flex flex-col items-center justify-center h-screen space-y-4">
        <Loader2 className="animate-spin text-primary" size={40} />
        <p className="text-sm font-medium animate-pulse text-muted-foreground tracking-widest uppercase">Initializing Portal...</p>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="flex flex-col items-center justify-center h-screen p-4 text-center">
        <ShieldAlert className="text-destructive mb-4" size={48} />
        <h2 className="text-2xl font-bold">Institutional Sync Failure</h2>
        <p className="text-muted-foreground mt-2 max-w-sm">We could not establish your secure session context. Please refresh the browser.</p>
        <Button variant="outline" className="mt-6" onClick={() => window.location.reload()}>Sync Now</Button>
      </div>
    );
  }

  return (
    <DashboardLayout user={profileData}>
      <div className="space-y-8 pb-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary tracking-tight">Portal: {profileData.name}</h1>
            <p className="text-muted-foreground mt-1">Institutional Management • {format(new Date(), 'PPPP')}</p>
          </div>
          <Badge variant="outline" className="text-primary border-primary flex items-center gap-1.5 py-1.5 px-3 bg-primary/5 font-bold uppercase tracking-tighter">
            {role?.replace('_', ' ')}
          </Badge>
        </div>

        {isStaff && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Student Registry" value={stats.totalStudents.toString()} icon={<Users className="text-primary" />} trend="Total" color="bg-primary/10" />
            <StatCard title="Boys" value={stats.boysCount.toString()} icon={<Users className="text-blue-600" />} trend="Male" color="bg-blue-50" />
            <StatCard title="Girls" value={stats.girlsCount.toString()} icon={<Users className="text-pink-600" />} trend="Female" color="bg-pink-50" />
            <StatCard title="Staff Members" value={stats.staffCount.toString()} icon={<Users className="text-accent" />} trend="Active" color="bg-accent/10" />
          </div>
        )}

        {(isStudent || (isParent && activeChildId)) && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Card className="border-none shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between border-b border-border/50 pb-4 mb-4">
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2"><ClipboardCheck size={20} className="text-primary" /> Student Presence Log</CardTitle>
                    <CardDescription>
                      {isParent ? `Tracking: ${children?.find(c => c.id === activeChildId)?.name || 'Child'}` : 'Recent Attendance Logs'}
                    </CardDescription>
                  </div>
                  {isParent && children && children.length > 1 && (
                    <select 
                      className="h-9 px-3 border rounded-md text-xs bg-muted/50 font-bold outline-none border-primary/20"
                      onChange={(e) => setActiveChildId(e.target.value)}
                      value={activeChildId || ''}
                    >
                      {children.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  )}
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-3">
                    {attendance && attendance.length > 0 ? attendance.map((record, i) => (
                      <div key={i} className="flex items-center justify-between p-4 rounded-xl bg-muted/20 border border-border/40 hover:bg-muted/30 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-lg bg-card flex items-center justify-center border shadow-sm text-primary font-bold">
                            <Calendar size={16} />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-foreground">{record.date ? format(new Date(record.date), 'MMM d, yyyy') : 'N/A'}</p>
                            <p className="text-[10px] text-muted-foreground uppercase font-black tracking-widest">{record.status} recorded at {record.time || 'N/A'}</p>
                          </div>
                        </div>
                        <Badge className={cn(
                          "text-white font-bold px-3 py-1", 
                          record.status === 'Present' ? 'bg-green-600' : 
                          record.status === 'Absent' ? 'bg-red-600' : 
                          'bg-amber-600'
                        )}>
                          {record.status}
                        </Badge>
                      </div>
                    )) : (
                      <div className="py-20 text-center text-muted-foreground italic border-2 border-dashed rounded-2xl flex flex-col items-center gap-3">
                        <Clock className="opacity-10" size={64} />
                        <p className="font-medium tracking-tight">No institutional logs found for this period.</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
            
            <div className="space-y-6">
               <Card className="border-none shadow-xl bg-primary text-primary-foreground overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16"></div>
                  <CardHeader className="relative z-10">
                    <CardTitle className="text-lg">Institutional Progress</CardTitle>
                    <CardDescription className="text-primary-foreground/70 tracking-tight font-medium">Session Overview</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4 relative z-10">
                    <div className="flex items-center justify-between p-4 rounded-xl bg-white/10 border border-white/5">
                      <span className="text-xs font-bold uppercase tracking-wider opacity-80">Aggregate Rank</span>
                      <span className="font-black text-xl">Top 15%</span>
                    </div>
                    <div className="flex items-center justify-between p-4 rounded-xl bg-white/10 border border-white/5">
                      <span className="text-xs font-bold uppercase tracking-wider opacity-80">Active Assignments</span>
                      <span className="font-black text-xl">04</span>
                    </div>
                    <Button variant="secondary" className="w-full font-black shadow-lg uppercase text-xs h-12" asChild>
                      <Link href="/academics">View Academic Report</Link>
                    </Button>
                  </CardContent>
               </Card>

               <Card className="border-none shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2"><Megaphone size={18} className="text-primary" /> Notice Board</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {notices && notices.length > 0 ? notices.map((notice, i) => (
                      <div key={i} className="pb-3 border-b border-border/50 last:border-0 last:pb-0">
                        <p className="text-sm font-bold text-primary hover:underline cursor-pointer">{notice.title}</p>
                        <p className="text-[10px] text-muted-foreground mt-1">{format(new Date(notice.date), 'MMM d, yyyy')}</p>
                      </div>
                    )) : <p className="text-xs text-muted-foreground italic">No active notices.</p>}
                  </CardContent>
               </Card>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

function StatCard({ title, value, icon, trend, color }: { title: string, value: string, icon: React.ReactNode, trend?: string, color?: string }) {
  return (
    <Card className="border-none shadow-sm hover:shadow-md transition-all group overflow-hidden">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className={`p-3 rounded-2xl ${color || 'bg-muted'} group-hover:scale-110 transition-transform`}>{icon}</div>
          {trend && <Badge variant="secondary" className="text-[9px] uppercase font-black tracking-widest">{trend}</Badge>}
        </div>
        <p className="text-[10px] text-muted-foreground uppercase font-black tracking-widest opacity-60">{title}</p>
        <p className="text-4xl font-black mt-1 tracking-tighter">{value}</p>
      </CardContent>
    </Card>
  );
}
