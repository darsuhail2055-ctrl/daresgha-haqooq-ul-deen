
'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useCollection, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Users, Calendar, ArrowRight, GraduationCap, Loader2, Heart, 
  ShieldAlert, ClipboardCheck,
  Megaphone, User as UserIcon, Clock, Wallet, Send, Plus, RefreshCw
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
  const [retryCount, setRetryCount] = useState(0);
  const hasAttemptedRepair = useRef(false);

  const profileDocRef = useMemoFirebase(() => {
    if (!db || !user?.uid) return null;
    return doc(db, 'users', user.uid);
  }, [db, user?.uid, retryCount]);

  const { data: profileData, loading: profileLoading } = useDoc<User>(profileDocRef);

  const performRepair = useCallback(async () => {
    if (!user || !db || isRepairing) return;
    
    setIsRepairing(true);
    try {
      const userRef = doc(db, 'users', user.uid);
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

      await setDoc(userRef, repairedProfile, { merge: true });
      setRetryCount(prev => prev + 1);
      toast({ title: "Session Repaired", description: "Identity verified and access restored." });
    } catch (error) {
      console.error('Institutional repair failed:', error);
      toast({ variant: "destructive", title: "Repair Failed", description: "Unable to verify identity. Please try again." });
    } finally {
      setIsRepairing(false);
    }
  }, [user, db, isRepairing, toast]);

  useEffect(() => {
    if (!profileLoading && !profileData && user && db && !isRepairing && !hasAttemptedRepair.current) {
      hasAttemptedRepair.current = true;
      performRepair();
    }
  }, [profileLoading, profileData, user, db, isRepairing, performRepair]);

  const role = profileData?.role;
  const isAdmin = role === 'PRIMARY_ADMIN' || role === 'SUB_ADMIN';
  const isTeacher = role === 'TEACHER';
  const isStaff = isAdmin || isTeacher;
  const isParent = role === 'PARENT';
  const isStudent = role === 'STUDENT';

  const studentsQuery = useMemoFirebase(() => {
    if (!db || !isStaff || profileLoading || !profileData) return null;
    return collection(db, 'students');
  }, [db, isStaff, profileLoading, profileData, retryCount]);
  const { data: students } = useCollection<Student>(studentsQuery);

  const staffQuery = useMemoFirebase(() => {
    if (!db || !isAdmin || profileLoading || !profileData) return null;
    return query(collection(db, 'users'), where('role', 'in', ['PRIMARY_ADMIN', 'SUB_ADMIN', 'TEACHER']));
  }, [db, isAdmin, profileLoading, profileData, retryCount]);
  const { data: staffList } = useCollection<User>(staffQuery);

  const noticesQuery = useMemoFirebase(() => {
    if (!db || !profileData || profileLoading) return null;
    return query(collection(db, 'notices'), orderBy('date', 'desc'), limit(5));
  }, [db, profileData, profileLoading, retryCount]);
  const { data: notices } = useCollection<Notice>(noticesQuery);

  const childrenQuery = useMemoFirebase(() => {
    if (!db || !isParent || !profileData?.studentIds?.length || profileLoading) return null;
    return query(collection(db, 'students'), where('id', 'in', profileData.studentIds));
  }, [db, isParent, profileData?.studentIds, profileLoading, retryCount]);
  const { data: children } = useCollection<Student>(childrenQuery);

  const currentDisplayId = isStudent ? user?.uid : activeChildId;

  const attendanceQuery = useMemoFirebase(() => {
    if (!db || !currentDisplayId || profileLoading || !profileData) return null;
    return query(collection(db, 'attendance'), where('studentId', '==', currentDisplayId));
  }, [db, currentDisplayId, profileLoading, profileData, retryCount]);
  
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
    const totalStudents = students?.length || 0;
    const boysCount = students?.filter(s => s.gender === 'Male').length || 0;
    const girlsCount = students?.filter(s => s.gender === 'Female').length || 0;
    return { totalStudents, boysCount, girlsCount, totalNotices: notices?.length || 0, staffCount: staffList?.length || 0 };
  }, [students, notices, staffList]);

  if (userLoading || profileLoading || isRepairing) {
    return (
      <div className="flex flex-col items-center justify-center h-screen space-y-6 bg-black">
        <div className="relative">
          <Loader2 className="animate-spin text-primary" size={64} />
          <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full"></div>
        </div>
        <div className="text-center space-y-2">
          <p className="text-xs font-black animate-pulse text-white tracking-[0.5em] uppercase">Synchronizing Session</p>
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">ScholarLite Security Suite</p>
        </div>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="flex flex-col items-center justify-center h-screen p-6 text-center bg-black">
        <div className="mb-8 p-6 rounded-full bg-primary/10 border border-primary/20 shadow-[0_0_50px_rgba(255,0,0,0.1)]">
          <ShieldAlert className="text-primary animate-pulse" size={80} />
        </div>
        <h2 className="text-4xl font-black uppercase italic tracking-tighter text-white mb-2">Verification Required</h2>
        <p className="text-muted-foreground font-bold text-sm max-w-sm mx-auto mb-10 leading-relaxed">
          We detected an active session but your institutional profile is currently offline or uninitialized.
        </p>
        <Button 
          variant="default" 
          disabled={isRepairing}
          className="h-14 rounded-2xl px-12 bg-primary hover:bg-primary/90 text-white font-black uppercase tracking-widest shadow-2xl shadow-primary/40 transition-all hover:scale-105 active:scale-95 gap-3" 
          onClick={performRepair}
        >
          {isRepairing ? <Loader2 className="animate-spin" size={20} /> : <RefreshCw size={20} />}
          {isRepairing ? 'Verifying...' : 'Re-Authorize Session'}
        </Button>
        <div className="mt-12">
          <p className="text-[10px] font-black uppercase tracking-[0.4em] text-muted-foreground opacity-40"> Institutional Identity Protection </p>
        </div>
      </div>
    );
  }

  return (
    <DashboardLayout user={profileData}>
      <div className="space-y-12 pb-12 selection:bg-primary/30">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1">
            <h1 className="text-4xl font-black text-white tracking-tighter uppercase italic">Institutional Command</h1>
            <p className="text-muted-foreground font-bold tracking-tight opacity-70 flex items-center gap-2">
              <Clock size={14} className="text-primary" /> {format(new Date(), 'PPPP')} • System Status: Operational
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <Button asChild variant="default" className="h-12 rounded-2xl gap-2 font-black shadow-2xl shadow-primary/30 bg-primary hover:bg-primary/90 px-6 uppercase text-xs">
                <Link href="/notices">
                  <Plus size={18} />
                  New Broadcast
                </Link>
              </Button>
            )}
            <Badge variant="outline" className="text-primary border-primary/40 flex items-center gap-2 py-2 px-4 bg-primary/5 font-black uppercase tracking-widest text-[10px] rounded-xl backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              {role?.replace('_', ' ')}
            </Badge>
          </div>
        </div>

        {isStaff && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard title="Total Students" value={stats.totalStudents.toString()} icon={<Users className="text-white" />} trend="Registry" color="bg-primary shadow-primary/20" />
            <StatCard title="Male Cadets" value={stats.boysCount.toString()} icon={<Users className="text-white" />} trend="Boys" color="bg-zinc-900 border border-white/5" iconColor="text-primary" />
            <StatCard title="Female Cadets" value={stats.girlsCount.toString()} icon={<Users className="text-white" />} trend="Girls" color="bg-zinc-900 border border-white/5" iconColor="text-primary" />
            <StatCard title="Staff Members" value={stats.staffCount.toString()} icon={<Users className="text-white" />} trend="Verified" color="bg-zinc-900 border border-white/5" iconColor="text-primary" />
          </div>
        )}

        {(isStudent || (isParent && activeChildId)) && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <Card className="border-white/5 bg-zinc-950/40 shadow-2xl rounded-3xl overflow-hidden backdrop-blur-xl">
                <CardHeader className="flex flex-row items-center justify-between border-b border-white/5 p-8">
                  <div>
                    <CardTitle className="text-xl font-black flex items-center gap-3 uppercase italic tracking-tight">
                      <ClipboardCheck size={24} className="text-primary" /> Presence Registry
                    </CardTitle>
                    <CardDescription className="text-muted-foreground font-bold mt-1 text-xs uppercase opacity-60">
                      {isParent ? `Tracking: ${children?.find(c => c.id === activeChildId)?.name}` : 'Institutional Log History'}
                    </CardDescription>
                  </div>
                  {isParent && children && children.length > 1 && (
                    <select 
                      className="h-10 px-4 border rounded-xl text-xs bg-black font-black outline-none border-primary/20 text-white cursor-pointer hover:border-primary/50 transition-colors"
                      onChange={(e) => setActiveChildId(e.target.value)}
                      value={activeChildId || ''}
                    >
                      {children.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  )}
                </CardHeader>
                <CardContent className="p-8 pt-6">
                  <div className="space-y-4">
                    {attendance && attendance.length > 0 ? attendance.map((record, i) => (
                      <div key={i} className="flex items-center justify-between p-5 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all group">
                        <div className="flex items-center gap-5">
                          <div className="w-12 h-12 rounded-xl bg-black flex items-center justify-center border border-white/10 shadow-lg text-primary transition-transform group-hover:scale-110">
                            <Calendar size={20} />
                          </div>
                          <div>
                            <p className="text-sm font-black text-white uppercase tracking-tighter">{record.date ? format(new Date(record.date), 'MMMM d, yyyy') : 'N/A'}</p>
                            <p className="text-[10px] text-muted-foreground uppercase font-black tracking-widest mt-1 opacity-60">
                              Logged at {record.time || '00:00'}
                            </p>
                          </div>
                        </div>
                        <Badge className={cn(
                          "text-white font-black px-4 py-1.5 rounded-xl uppercase tracking-widest text-[9px] shadow-lg", 
                          record.status === 'Present' ? 'bg-green-600 shadow-green-900/20' : 
                          record.status === 'Absent' ? 'bg-primary shadow-primary/20' : 
                          'bg-amber-600 shadow-amber-900/20'
                        )}>
                          {record.status}
                        </Badge>
                      </div>
                    )) : (
                      <div className="py-24 text-center text-muted-foreground border-2 border-dashed border-white/5 rounded-3xl flex flex-col items-center gap-4 bg-white/2">
                        <Clock className="opacity-10 text-primary" size={72} />
                        <p className="font-black uppercase tracking-[0.2em] text-xs opacity-40">No institutional logs found</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
            
            <div className="space-y-8">
               <Card className="border-none shadow-2xl bg-primary text-white overflow-hidden rounded-3xl group">
                  <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-20 -mt-20 group-hover:scale-150 transition-transform duration-700"></div>
                  <CardHeader className="relative z-10 p-8">
                    <CardTitle className="text-2xl font-black uppercase italic tracking-tighter">Performance</CardTitle>
                    <CardDescription className="text-white/70 font-bold uppercase tracking-widest text-[10px]">Current Session Analytics</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6 relative z-10 p-8 pt-0">
                    <div className="flex items-center justify-between p-5 rounded-2xl bg-white/10 border border-white/10 backdrop-blur-md">
                      <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80">Aggregate Rank</span>
                      <span className="font-black text-3xl italic tracking-tighter">TOP 15%</span>
                    </div>
                    <Button variant="secondary" className="w-full font-black shadow-2xl uppercase text-[10px] h-14 rounded-2xl bg-white text-black hover:bg-white/90 tracking-[0.2em] transition-all hover:scale-[1.02]" asChild>
                      <Link href="/academics">Audit Academic Report</Link>
                    </Button>
                  </CardContent>
               </Card>

               <Card className="border-white/5 bg-zinc-950/40 shadow-xl rounded-3xl backdrop-blur-xl">
                  <CardHeader className="border-b border-white/5 p-6">
                    <CardTitle className="text-lg font-black flex items-center gap-3 uppercase italic tracking-tight">
                      <Megaphone size={20} className="text-primary" /> Notice Hub
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-6 space-y-5">
                    {notices && notices.length > 0 ? notices.map((notice, i) => (
                      <div key={i} className="pb-5 border-b border-white/5 last:border-0 last:pb-0 group">
                        <Link href="/notices" className="text-sm font-black text-white hover:text-primary transition-colors cursor-pointer block uppercase tracking-tight italic">
                          {notice.title}
                        </Link>
                        <p className="text-[10px] text-muted-foreground mt-2 font-bold uppercase tracking-widest opacity-60">
                          {format(new Date(notice.date), 'MMM d, yyyy')}
                        </p>
                      </div>
                    )) : (
                      <div className="py-12 text-center text-muted-foreground italic text-xs uppercase tracking-widest opacity-30">
                        No active broadcasts
                      </div>
                    )}
                  </CardContent>
               </Card>
            </div>
          </div>
        )}

        <footer className="pt-12 border-t border-white/5 flex flex-col items-center justify-center gap-4">
          <div className="flex items-center gap-4">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
              < GraduationCap size={16} />
            </div>
            <p className="text-[10px] font-black uppercase tracking-[0.5em] text-muted-foreground opacity-60">
              ScholarLite Institutional Security Suite
            </p>
          </div>
          <p className="text-[11px] font-black uppercase tracking-[0.2em] text-primary">
            Developed by Dar Suhail Ashraf
          </p>
        </footer>
      </div>
    </DashboardLayout>
  );
}

function StatCard({ title, value, icon, trend, color, iconColor }: { title: string, value: string, icon: React.ReactNode, trend?: string, color?: string, iconColor?: string }) {
  return (
    <Card className={cn("border-none shadow-2xl hover:shadow-primary/5 transition-all group overflow-hidden rounded-3xl", color)}>
      <CardContent className="p-8 relative">
        <div className="flex items-center justify-between mb-6">
          <div className={cn(
            "p-4 rounded-2xl transition-all duration-500 group-hover:scale-110 shadow-lg",
            iconColor ? "bg-black/40" : "bg-white/20",
            iconColor || "text-white"
          )}>
            {icon}
          </div>
          {trend && <Badge variant="secondary" className="text-[9px] uppercase font-black tracking-[0.2em] bg-white/10 text-white border-none py-1.5 px-3 rounded-lg">
            {trend}
          </Badge>}
        </div>
        <p className="text-[10px] text-white/60 uppercase font-black tracking-[0.3em]">{title}</p>
        <p className="text-5xl font-black mt-2 tracking-tighter text-white italic">{value}</p>
        
        <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-white/5 rounded-full blur-3xl group-hover:bg-white/10 transition-colors"></div>
      </CardContent>
    </Card>
  );
}
