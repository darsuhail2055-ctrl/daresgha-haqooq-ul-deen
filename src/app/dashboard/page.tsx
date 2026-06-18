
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
            title: "Profile Synced",
            description: "Your dashboard session has been established."
          });
        } catch (error) {
          console.error('Repair failed:', error);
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

  // --- Data Fetching: Strictly guard with profileData check ---
  const studentsQuery = useMemoFirebase(() => {
    if (!db || !isStaff || profileLoading || !profileData) return null;
    return collection(db, 'students');
  }, [db, isStaff, profileLoading, profileData]);
  const { data: students } = useCollection<Student>(studentsQuery);

  const noticesQuery = useMemoFirebase(() => {
    if (!db || !profileData || profileLoading) return null;
    return query(collection(db, 'notices'), orderBy('date', 'desc'), limit(5));
  }, [db, profileData, profileLoading]);
  const { data: notices } = useCollection<Notice>(noticesQuery);

  const childrenQuery = useMemoFirebase(() => {
    if (!db || !isParent || !profileData?.studentIds?.length || profileLoading) return null;
    return query(collection(db, 'students'), where('id', 'in', profileData.studentIds));
  }, [db, isParent, profileData?.studentIds, profileLoading]);
  const { data: children } = useCollection<Student>(childrenQuery);

  const currentDisplayId = isStudent ? user?.uid : activeChildId;

  // Fetch attendance without server-side orderBy to avoid composite index requirements in dev
  const attendanceQuery = useMemoFirebase(() => {
    if (!db || !currentDisplayId || profileLoading || !profileData) return null;
    return query(collection(db, 'attendance'), where('studentId', '==', currentDisplayId), limit(20));
  }, [db, currentDisplayId, profileLoading, profileData]);
  
  const { data: rawAttendance } = useCollection<AttendanceRecord>(attendanceQuery);

  // Client-side sort and limit for attendance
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
    if (!students) return { totalStudents: 0, boysCount: 0, girlsCount: 0, totalNotices: notices?.length || 0 };
    const totalStudents = students.length;
    const boysCount = students.filter(s => s.gender === 'Male').length;
    const girlsCount = students.filter(s => s.gender === 'Female').length;
    return { totalStudents, boysCount, girlsCount, totalNotices: notices?.length || 0 };
  }, [students, notices]);

  if (userLoading || profileLoading || isRepairing) {
    return (
      <div className="flex flex-col items-center justify-center h-screen space-y-4">
        <Loader2 className="animate-spin text-primary" size={40} />
        <p className="text-sm font-medium animate-pulse text-muted-foreground">Hydrating your portal...</p>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="flex flex-col items-center justify-center h-screen p-4 text-center">
        <ShieldAlert className="text-destructive mb-4" size={48} />
        <h2 className="text-2xl font-bold">Access Syncing</h2>
        <p className="text-muted-foreground mt-2 max-w-sm">Initializing institutional records...</p>
        <Button variant="outline" className="mt-6" onClick={() => window.location.reload()}>Refresh</Button>
      </div>
    );
  }

  return (
    <DashboardLayout user={profileData}>
      <div className="space-y-8 pb-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary tracking-tight">System Portal: {profileData.name}</h1>
            <p className="text-muted-foreground mt-1">Management View • {format(new Date(), 'PPPP')}</p>
          </div>
          <Badge variant="outline" className="text-primary border-primary flex items-center gap-1.5 py-1.5 px-3 bg-primary/5 font-bold">
            {role?.replace('_', ' ')}
          </Badge>
        </div>

        {isStaff && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Student Registry" value={stats.totalStudents.toString()} icon={<Users className="text-primary" />} trend="Total" color="bg-primary/10" />
            <StatCard title="Boys" value={stats.boysCount.toString()} icon={<Users className="text-blue-600" />} trend="Male" color="bg-blue-50" />
            <StatCard title="Girls" value={stats.girlsCount.toString()} icon={<Users className="text-pink-600" />} trend="Female" color="bg-pink-50" />
            <StatCard title="Announcements" value={stats.totalNotices.toString()} icon={<Megaphone className="text-accent" />} trend="Board" color="bg-accent/10" />
          </div>
        )}

        {(isStudent || (isParent && activeChildId)) && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Card className="border-none shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2"><ClipboardCheck size={20} className="text-primary" /> Attendance Feed</CardTitle>
                    <CardDescription>{isParent ? `Tracking: ${children?.find(c => c.id === activeChildId)?.name || 'Child'}` : 'Personal Records'}</CardDescription>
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
                            <p className="text-sm font-bold">{record.date ? format(new Date(record.date), 'MMM d, yyyy') : 'N/A'}</p>
                            <p className="text-[10px] text-muted-foreground uppercase font-black">{record.status} at {record.time || 'N/A'}</p>
                          </div>
                        </div>
                        <Badge className={cn(
                          "text-white font-bold", 
                          record.status === 'Present' ? 'bg-green-600 hover:bg-green-700' : 
                          record.status === 'Absent' ? 'bg-red-600 hover:bg-red-700' : 
                          'bg-amber-600 hover:bg-amber-700'
                        )}>
                          {record.status}
                        </Badge>
                      </div>
                    )) : (
                      <div className="py-12 text-center text-muted-foreground italic border-2 border-dashed rounded-xl flex flex-col items-center gap-2">
                        <Clock className="opacity-20" size={32} />
                        <p>No recent logs found for this student.</p>
                        {isStaff && (
                          <Button variant="link" asChild size="sm">
                            <Link href="/attendance">Mark attendance now</Link>
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
            
            <div className="space-y-6">
               <Card className="border-none shadow-sm bg-primary text-primary-foreground">
                  <CardHeader>
                    <CardTitle className="text-lg">Daily Insight</CardTitle>
                    <CardDescription className="text-primary-foreground/70 tracking-tight font-medium">System overview for today</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between p-3 rounded-lg bg-white/10">
                      <span className="text-xs">Academic Progress</span>
                      <span className="font-bold">88%</span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-lg bg-white/10">
                      <span className="text-xs">Active Tasks</span>
                      <span className="font-bold">4</span>
                    </div>
                    <Button variant="secondary" className="w-full font-bold shadow-sm" asChild>
                      <Link href="/academics">View Report</Link>
                    </Button>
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
