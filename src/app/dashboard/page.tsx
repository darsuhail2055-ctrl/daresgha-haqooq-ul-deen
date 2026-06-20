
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
  Megaphone, User as UserIcon, Clock, Wallet, Send, Plus, RefreshCw,
  UserCheck, ShieldCheck, Trash2, Code2, Globe, Cpu
} from 'lucide-react';
import Link from 'next/link';
import { collection, query, limit, orderBy, doc, where, setDoc, deleteDoc } from 'firebase/firestore';
import { User, Notice, Student, AttendanceRecord, Parent } from '@/lib/types';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function Dashboard() {
  const { user, loading: userLoading } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [activeChildId, setActiveChildId] = useState<string | null>(null);
  const [isRepairing, setIsRepairing] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [deleteNoticeId, setDeleteNoticeId] = useState<string | null>(null);
  const repairAttemptedRef = useRef(false);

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
      toast({ title: "Session Synchronized", description: "Identity verified and access restored." });
    } catch (error) {
      console.error('Repair failed:', error);
    } finally {
      setIsRepairing(false);
    }
  }, [user, db, isRepairing, toast]);

  useEffect(() => {
    if (!profileLoading && !profileData && user && db && !isRepairing && !repairAttemptedRef.current) {
      repairAttemptedRef.current = true;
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
    if (!db || !isStaff || !profileData) return null;
    return collection(db, 'students');
  }, [db, isStaff, profileData]);
  const { data: students } = useCollection<Student>(studentsQuery);

  const parentsQuery = useMemoFirebase(() => {
    if (!db || !isAdmin || !profileData) return null;
    return collection(db, 'parents');
  }, [db, isAdmin, profileData]);
  const { data: parents } = useCollection<Parent>(parentsQuery);

  const staffQuery = useMemoFirebase(() => {
    if (!db || !isAdmin || !profileData) return null;
    return query(collection(db, 'users'), where('role', 'in', ['PRIMARY_ADMIN', 'SUB_ADMIN', 'TEACHER']));
  }, [db, isAdmin, profileData]);
  const { data: staffList } = useCollection<User>(staffQuery);

  const noticesQuery = useMemoFirebase(() => {
    if (!db || !profileData) return null;
    return query(collection(db, 'notices'), orderBy('date', 'desc'), limit(5));
  }, [db, profileData]);
  const { data: notices } = useCollection<Notice>(noticesQuery);

  const childrenQuery = useMemoFirebase(() => {
    if (!db || !isParent || !profileData?.studentIds?.length) return null;
    return query(collection(db, 'students'), where('id', 'in', profileData.studentIds));
  }, [db, isParent, profileData?.studentIds]);
  const { data: children } = useCollection<Student>(childrenQuery);

  const currentDisplayId = isStudent ? user?.uid : activeChildId;

  const attendanceQuery = useMemoFirebase(() => {
    if (!db || !currentDisplayId || !profileData) return null;
    return query(collection(db, 'attendance'), where('studentId', '==', currentDisplayId));
  }, [db, currentDisplayId, profileData]);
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
    return {
      totalStudents: students?.length || 0,
      totalParents: parents?.length || 0,
      totalStaff: staffList?.length || 0,
      totalNotices: notices?.length || 0,
      boysCount: students?.filter(s => s.gender === 'Male').length || 0,
      girlsCount: students?.filter(s => s.gender === 'Female').length || 0,
    };
  }, [students, parents, staffList, notices]);

  const handleDeleteNotice = () => {
    if (!db || !deleteNoticeId || !isAdmin) return;
    const docRef = doc(db, 'notices', deleteNoticeId);
    deleteDoc(docRef)
      .then(() => {
        toast({ title: "Notice Removed" });
      })
      .catch((err) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: 'delete',
        }));
      })
      .finally(() => setDeleteNoticeId(null));
  };

  if (userLoading || profileLoading || isRepairing) {
    return (
      <div className="flex flex-col items-center justify-center h-screen space-y-6 bg-black">
        <Loader2 className="animate-spin text-primary" size={64} />
        <div className="text-center space-y-2">
          <p className="text-xs font-black animate-pulse text-white tracking-[0.5em] uppercase italic">DARESGHA HAQOOQ UD DEEN</p>
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">ZAKIR HUSSAIN SHAH</p>
        </div>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="flex flex-col items-center justify-center h-screen p-6 text-center bg-black">
        <ShieldAlert className="text-primary mb-8 animate-pulse" size={80} />
        <h2 className="text-4xl font-black uppercase italic tracking-tighter text-white mb-2">Access Restrained</h2>
        <p className="text-muted-foreground font-bold text-sm max-w-sm mx-auto mb-10">Institutional identity sync failed. Please re-authorize.</p>
        <Button onClick={performRepair} className="h-14 rounded-2xl px-12 bg-primary hover:bg-primary/90 text-white font-black uppercase tracking-widest gap-3">
          <RefreshCw size={20} /> Re-Sync Session
        </Button>
      </div>
    );
  }

  return (
    <DashboardLayout user={profileData}>
      <div className="space-y-12 pb-12">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1">
            <h1 className="text-4xl font-black text-white tracking-tighter uppercase italic leading-none">DARESGHA COMMAND</h1>
            <p className="text-muted-foreground font-bold tracking-tight opacity-70 flex items-center gap-2 uppercase text-[10px]">
              <Clock size={14} className="text-primary" /> {format(new Date(), 'PPPP')} • System State: Optimized
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="text-primary border-primary/40 py-2 px-4 bg-primary/5 font-black uppercase tracking-widest text-[10px] rounded-xl">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse mr-2" />
              {role?.replace('_', ' ')}
            </Badge>
          </div>
        </div>

        {isStaff && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard title="Total Students" value={stats.totalStudents.toString()} icon={<Users />} trend="Registry" color="bg-primary" />
            <StatCard title="Total Parents" value={stats.totalParents.toString()} icon={<Heart />} trend="Verified" color="bg-zinc-900 border border-white/5" iconColor="text-primary" />
            <StatCard title="Institutional Staff" value={stats.totalStaff.toString()} icon={<ShieldCheck />} trend="Active" color="bg-zinc-900 border border-white/5" iconColor="text-primary" />
            <StatCard title="System Notices" value={stats.totalNotices.toString()} icon={<Megaphone />} trend="Broadcast" color="bg-zinc-900 border border-white/5" iconColor="text-primary" />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {(isStudent || (isParent && activeChildId)) && (
              <Card className="border-white/5 bg-zinc-950/40 shadow-2xl rounded-3xl overflow-hidden backdrop-blur-xl">
                <CardHeader className="flex flex-row items-center justify-between border-b border-white/5 p-8">
                  <div>
                    <CardTitle className="text-xl font-black flex items-center gap-3 uppercase italic tracking-tight">
                      <ClipboardCheck size={24} className="text-primary" /> Presence Registry
                    </CardTitle>
                    <CardDescription className="text-muted-foreground font-bold mt-1 text-xs uppercase opacity-60">
                      {isParent ? `Child: ${children?.find(c => c.id === activeChildId)?.name}` : 'Institutional Log History'}
                    </CardDescription>
                  </div>
                  {isParent && children && children.length > 1 && (
                    <select 
                      className="h-10 px-4 border rounded-xl text-xs bg-black font-black outline-none border-primary/20 text-white"
                      onChange={(e) => setActiveChildId(e.target.value)}
                      value={activeChildId || ''}
                    >
                      {children.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  )}
                </CardHeader>
                <CardContent className="p-8 pt-6">
                  <div className="space-y-4">
                    {attendance.length > 0 ? attendance.map((record, i) => (
                      <div key={i} className="flex items-center justify-between p-5 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all">
                        <div className="flex items-center gap-5">
                          <div className="w-12 h-12 rounded-xl bg-black flex items-center justify-center border border-white/10 text-primary">
                            <Calendar size={20} />
                          </div>
                          <div>
                            <p className="text-sm font-black text-white uppercase tracking-tighter">{format(new Date(record.date), 'MMMM d, yyyy')}</p>
                            <p className="text-[10px] text-muted-foreground uppercase font-black tracking-widest mt-1 opacity-60">
                              Verified at {record.time || '00:00'}
                            </p>
                          </div>
                        </div>
                        <Badge className={cn(
                          "text-white font-black px-4 py-1.5 rounded-xl uppercase tracking-widest text-[9px]", 
                          record.status === 'Present' ? 'bg-green-600' : 
                          record.status === 'Absent' ? 'bg-primary' : 
                          'bg-amber-600'
                        )}>
                          {record.status}
                        </Badge>
                      </div>
                    )) : (
                      <div className="py-24 text-center text-muted-foreground border-2 border-dashed border-white/5 rounded-3xl flex flex-col items-center gap-4 bg-white/2">
                        <Clock className="opacity-10 text-primary" size={72} />
                        <p className="font-black uppercase tracking-[0.2em] text-xs opacity-40">No records found</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {isAdmin && (
              <Card className="border-white/10 bg-gradient-to-br from-zinc-950 to-black shadow-2xl rounded-3xl overflow-hidden relative group">
                <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                <CardHeader className="p-8 border-b border-white/5">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-primary/10 rounded-2xl text-primary">
                      <Cpu size={28} />
                    </div>
                    <div>
                      <CardTitle className="text-2xl font-black uppercase italic tracking-tighter text-white">Developer Intelligence</CardTitle>
                      <CardDescription className="text-muted-foreground font-bold uppercase tracking-widest text-[10px]">System Engineering Credit</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-8">
                  <div className="flex flex-col md:flex-row items-center gap-8">
                    <div className="w-24 h-24 rounded-3xl bg-zinc-900 border border-white/10 flex items-center justify-center text-primary shadow-inner">
                      <Code2 size={48} />
                    </div>
                    <div className="space-y-4 flex-1">
                      <div>
                        <p className="text-[10px] font-black uppercase text-primary tracking-[0.3em] mb-1">Lead Developer</p>
                        <h3 className="text-3xl font-black text-white italic tracking-tighter uppercase">Dar Suhail Ashraf</h3>
                      </div>
                      <p className="text-xs text-muted-foreground font-medium leading-relaxed max-w-md opacity-70">
                        Specialized in high-performance institutional management suites, biometric synchronization, and premium dark-mode architectural design.
                      </p>
                      <div className="flex gap-4">
                        <Badge variant="outline" className="border-white/10 text-[9px] uppercase font-black text-white px-3 py-1">Full-Stack Engineering</Badge>
                        <Badge variant="outline" className="border-white/10 text-[9px] uppercase font-black text-white px-3 py-1">Firebase Architect</Badge>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
          
          <div className="space-y-8">
             <Card className="border-none shadow-2xl bg-primary text-white overflow-hidden rounded-3xl group">
                <CardHeader className="p-8">
                  <CardTitle className="text-2xl font-black uppercase italic tracking-tighter">Institutional Hub</CardTitle>
                  <CardDescription className="text-white/70 font-bold uppercase tracking-widest text-[10px]">Registry Results</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6 p-8 pt-0">
                  <div className="flex items-center justify-between p-5 rounded-2xl bg-white/10 border border-white/10 backdrop-blur-md">
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80">Efficiency</span>
                    <span className="font-black text-3xl italic tracking-tighter">98.5%</span>
                  </div>
                  <Button variant="secondary" className="w-full font-black shadow-2xl uppercase text-[10px] h-14 rounded-2xl bg-white text-black hover:bg-white/90 tracking-[0.2em]" asChild>
                    <Link href="/academics">View Academic Report</Link>
                  </Button>
                </CardContent>
             </Card>

             <Card className="border-white/5 bg-zinc-950/40 shadow-xl rounded-3xl backdrop-blur-xl">
                <CardHeader className="border-b border-white/5 p-6">
                  <CardTitle className="text-lg font-black flex items-center gap-3 uppercase italic tracking-tight text-white">
                    <Megaphone size={20} className="text-primary" /> Notice Feed
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-5">
                  {notices && notices.length > 0 ? notices.map((notice, i) => (
                    <div key={i} className="pb-5 border-b border-white/5 last:border-0 last:pb-0 group relative">
                      <div className="flex items-start justify-between gap-2">
                        <Link href="/notices" className="text-sm font-black text-white hover:text-primary transition-colors block uppercase tracking-tight italic flex-1">
                          {notice.title}
                        </Link>
                        {isAdmin && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6 text-primary hover:text-white hover:bg-primary/20 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => setDeleteNoticeId(notice.id)}
                          >
                            <Trash2 size={12} />
                          </Button>
                        )}
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-2 font-bold uppercase tracking-widest opacity-60">
                        {format(new Date(notice.date), 'MMM d, yyyy')}
                      </p>
                    </div>
                  )) : (
                    <div className="py-12 text-center text-muted-foreground italic text-xs uppercase tracking-widest opacity-30">
                      No active announcements
                    </div>
                  )}
                </CardContent>
             </Card>
          </div>
        </div>

        <footer className="pt-12 border-t border-white/5 flex flex-col items-center justify-center gap-6">
          <div className="flex flex-col items-center gap-2">
            <h3 className="text-lg font-black text-white uppercase italic tracking-tight">DARESGHA HAQOOQ UD DEEN</h3>
            <p className="text-[10px] font-black uppercase tracking-[0.5em] text-primary">
              ZAKIR HUSSAIN SHAH
            </p>
          </div>
          <div className="flex flex-col items-center gap-2">
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground opacity-40">
              Institutional Management Suite • Optimized Experience
            </p>
            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-primary/60">
              <Code2 size={14} />
              <span>Developed by Dar Suhail Ashraf</span>
            </div>
          </div>
        </footer>
      </div>

      <AlertDialog open={!!deleteNoticeId} onOpenChange={(open) => !open && setDeleteNoticeId(null)}>
        <AlertDialogContent className="bg-zinc-950 border-white/10 rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-black text-white uppercase italic">Remove Broadcast?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/60 font-bold">
              Confirm deletion of this institutional announcement. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white/5 text-white border-none rounded-xl font-black uppercase text-[10px]">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteNotice} className="bg-primary hover:bg-primary/90 text-white rounded-xl font-black uppercase text-[10px]">Purge Notice</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}

function StatCard({ title, value, icon, trend, color, iconColor }: { title: string, value: string, icon: React.ReactNode, trend?: string, color?: string, iconColor?: string }) {
  return (
    <Card className={cn("border-none shadow-2xl transition-all group overflow-hidden rounded-3xl", color)}>
      <CardContent className="p-8 relative">
        <div className="flex items-center justify-between mb-6">
          <div className={cn(
            "p-4 rounded-2xl shadow-lg",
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
        <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-white/5 rounded-full blur-3xl"></div>
      </CardContent>
    </Card>
  );
}
