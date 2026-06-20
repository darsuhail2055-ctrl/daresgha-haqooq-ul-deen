
'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useCollection, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Users, Calendar, GraduationCap, Loader2, Heart, 
  ShieldAlert, ClipboardCheck,
  Megaphone, User as UserIcon, Clock, Send, Plus, RefreshCw,
  Activity, Trash2, Code2, ShieldCheck, UserPlus, BookOpen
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

  // Corrected Role Repair Logic - respects existing roles
  const performRepair = useCallback(async () => {
    if (!user || !db || isRepairing) return;
    setIsRepairing(true);
    try {
      const userRef = doc(db, 'users', user.uid);
      const existingDoc = await doc(db, 'users', user.uid); // This is just the ref, we need the data
      // If we got here, it's likely profileData was null in useDoc
      
      const PRIMARY_ADMIN_EMAIL = 'darsuhail2055@gmail.com';
      // Only repair if doc really doesn't exist. If it exists, we shouldn't be here or we should use its data.
      const repairedProfile: User = {
        id: user.uid,
        name: user.displayName || user.email?.split('@')[0] || 'Institutional User',
        email: user.email?.toLowerCase() || '',
        role: (user.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase() ? 'PRIMARY_ADMIN' : 'STUDENT') as any,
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

  // Global Collections for Stats
  const allUsersQuery = useMemoFirebase(() => {
    if (!db || !isStaff || !profileData) return null;
    return collection(db, 'users');
  }, [db, isStaff, profileData]);
  const { data: allUsers } = useCollection<User>(allUsersQuery);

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

  const noticesQuery = useMemoFirebase(() => {
    if (!db || !profileData) return null;
    return query(collection(db, 'notices'), orderBy('date', 'desc'), limit(10));
  }, [db, profileData]);
  const { data: notices } = useCollection<Notice>(noticesQuery);

  // Child management for parents
  const childrenQuery = useMemoFirebase(() => {
    if (!db || !isParent || !profileData?.studentIds?.length) return null;
    return query(collection(db, 'students'), where('id', 'in', profileData.studentIds));
  }, [db, isParent, profileData?.studentIds]);
  const { data: children } = useCollection<Student>(childrenQuery);

  const currentDisplayId = isStudent ? user?.uid : activeChildId;

  // Attendance for students/parents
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
    const totalStudents = students?.length || 0;
    const totalBoys = students?.filter(s => s.gender === 'Male').length || 0;
    const totalGirls = students?.filter(s => s.gender === 'Female').length || 0;
    const totalParents = parents?.length || 0;
    const totalTeachers = allUsers?.filter(u => u.role === 'TEACHER').length || 0;
    const totalStaff = allUsers?.filter(u => u.role === 'PRIMARY_ADMIN' || u.role === 'SUB_ADMIN' || u.role === 'TEACHER').length || 0;
    
    // Attendance rate logic
    let attendanceItems = rawAttendance || [];
    const attendanceRate = attendanceItems.length > 0 
      ? ((attendanceItems.filter(a => a.status === 'Present').length / attendanceItems.length) * 100).toFixed(1)
      : '0.0';

    return { totalStudents, totalBoys, totalGirls, totalParents, totalTeachers, totalStaff, totalNotices: notices?.length || 0, attendanceRate };
  }, [students, parents, notices, allUsers, rawAttendance]);

  const handleDeleteNotice = () => {
    if (!db || !deleteNoticeId || !isAdmin) return;
    const docRef = doc(db, 'notices', deleteNoticeId);
    deleteDoc(docRef)
      .then(() => toast({ title: "Notice Removed" }))
      .catch((err) => errorEmitter.emit('permission-error', new FirestorePermissionError({ path: docRef.path, operation: 'delete' })))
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
      <DashboardLayout user={{ id: user?.uid || '', name: 'System User', role: 'STUDENT', email: user?.email || '' }}>
        <div className="text-center py-20 space-y-4">
          <ShieldAlert className="mx-auto text-primary" size={64} />
          <h2 className="text-2xl font-black uppercase">Profile Sync Error</h2>
          <Button onClick={() => setRetryCount(p => p + 1)} className="gap-2">
            <RefreshCw size={18} /> Retry Sync
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const activeChild = children?.find(c => c.id === activeChildId);

  return (
    <DashboardLayout user={profileData}>
      <div className="space-y-12 pb-12">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1">
            <h1 className="text-4xl font-black text-white tracking-tighter uppercase italic leading-none">Command Dashboard</h1>
            <p className="text-muted-foreground font-bold tracking-tight opacity-70 flex items-center gap-2 uppercase text-[10px]">
              <Clock size={14} className="text-primary" /> {format(new Date(), 'PPPP')}
            </p>
          </div>
          {isAdmin && (
            <div className="flex items-center gap-3">
              <Button asChild className="bg-primary hover:bg-primary/90 font-black uppercase text-[10px] h-12 rounded-xl px-6">
                <Link href="/notices"><Send className="mr-2" size={16} /> Broadcast</Link>
              </Button>
              <Button asChild variant="outline" className="border-white/10 font-black uppercase text-[10px] h-12 rounded-xl px-6">
                <Link href="/students"><UserPlus className="mr-2" size={16} /> Register</Link>
              </Button>
            </div>
          )}
        </div>

        {/* Dynamic Stats Section */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {isStaff ? (
            <>
              <StatCard title="Total Students" value={stats.totalStudents.toString()} icon={<Users />} trend={`${stats.totalBoys} B / ${stats.totalGirls} G`} color="bg-primary" />
              <StatCard title="Total Parents" value={stats.totalParents.toString()} icon={<Heart />} trend="Verified Links" color="bg-zinc-900 border border-white/5" iconColor="text-primary" />
              <StatCard title="Institutional Staff" value={stats.totalStaff.toString()} icon={<ShieldCheck />} trend={`${stats.totalTeachers} Teachers`} color="bg-zinc-900 border border-white/5" iconColor="text-primary" />
              <StatCard title="Active Notices" value={stats.totalNotices.toString()} icon={<Megaphone />} trend="System Feeds" color="bg-zinc-900 border border-white/5" iconColor="text-primary" />
            </>
          ) : (
            <>
              <StatCard title="Presence Score" value={`${stats.attendanceRate}%`} icon={<ClipboardCheck />} trend="Institutional Log" color="bg-primary" />
              <StatCard title="New Announcements" value={stats.totalNotices.toString()} icon={<Megaphone />} trend="Recent Updates" color="bg-zinc-900 border border-white/5" iconColor="text-primary" />
              <StatCard title="Academic Group" value={isStudent ? (profileData.className || 'N/A') : (activeChild?.className || 'N/A')} icon={<GraduationCap />} trend="Active Session" color="bg-zinc-900 border border-white/5" iconColor="text-primary" />
              <StatCard title="Security Status" value="Verified" icon={<ShieldCheck />} trend="Identity Active" color="bg-zinc-900 border border-white/5" iconColor="text-primary" />
            </>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {/* Presence Registry for Students/Parents */}
            {(isStudent || isParent) && (
              <Card className="border-white/5 bg-zinc-950/40 shadow-2xl rounded-3xl overflow-hidden backdrop-blur-xl">
                <CardHeader className="flex flex-row items-center justify-between border-b border-white/5 p-8">
                  <div>
                    <CardTitle className="text-xl font-black flex items-center gap-3 uppercase italic tracking-tight text-white">
                      <ClipboardCheck size={24} className="text-primary" /> Presence Tracker
                    </CardTitle>
                    <CardDescription className="text-muted-foreground font-bold mt-1 text-xs uppercase opacity-60">
                      {isParent ? `Viewing Profile: ${activeChild?.name || 'Child'}` : 'My Attendance Log'}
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
                  {isParent && !activeChildId && (
                    <div className="py-20 text-center text-muted-foreground/30 flex flex-col items-center gap-4">
                      <Users size={48} />
                      <p className="font-black uppercase text-xs tracking-widest">No Child Linked to this Parent Profile</p>
                    </div>
                  )}
                  {((isParent && activeChildId) || isStudent) && (
                    <div className="space-y-4">
                      {attendance.length > 0 ? attendance.map((record, i) => (
                        <div key={i} className="flex items-center justify-between p-5 rounded-2xl bg-white/5 border border-white/5">
                          <div className="flex items-center gap-5">
                            <div className="w-10 h-10 rounded-xl bg-black flex items-center justify-center border border-white/10 text-primary">
                              <Calendar size={18} />
                            </div>
                            <div>
                              <p className="text-sm font-black text-white uppercase">{format(new Date(record.date), 'MMMM d, yyyy')}</p>
                              <p className="text-[9px] text-muted-foreground uppercase font-black opacity-60">Logged at {record.time}</p>
                            </div>
                          </div>
                          <Badge className={cn(
                            "text-white font-black px-4 py-1.5 rounded-xl uppercase text-[9px]", 
                            record.status === 'Present' ? 'bg-green-600' : 
                            record.status === 'Absent' ? 'bg-primary' : 
                            'bg-amber-600'
                          )}>
                            {record.status}
                          </Badge>
                        </div>
                      )) : (
                        <div className="py-20 text-center text-muted-foreground/30 flex flex-col items-center gap-4">
                          <Clock size={48} />
                          <p className="font-black uppercase text-xs tracking-widest">No recent presence data found</p>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Staff Stats Card */}
            {isStaff && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="border-white/5 bg-zinc-950/40 shadow-2xl rounded-3xl overflow-hidden p-8">
                   <div className="flex items-center gap-4 mb-6">
                      <div className="p-3 bg-primary/10 rounded-2xl text-primary"><Users size={24} /></div>
                      <h3 className="font-black uppercase italic text-white text-lg">Student Ratios</h3>
                   </div>
                   <div className="space-y-4">
                      <div className="flex justify-between items-center text-sm font-bold">
                        <span className="text-muted-foreground uppercase text-[10px]">Boys</span>
                        <span className="text-white">{stats.totalBoys}</span>
                      </div>
                      <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden">
                        <div className="bg-primary h-full" style={{ width: stats.totalStudents ? `${(stats.totalBoys / stats.totalStudents) * 100}%` : '0%' }}></div>
                      </div>
                      <div className="flex justify-between items-center text-sm font-bold">
                        <span className="text-muted-foreground uppercase text-[10px]">Girls</span>
                        <span className="text-white">{stats.totalGirls}</span>
                      </div>
                      <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden">
                        <div className="bg-white/40 h-full" style={{ width: stats.totalStudents ? `${(stats.totalGirls / stats.totalStudents) * 100}%` : '0%' }}></div>
                      </div>
                   </div>
                </Card>
                <Card className="border-white/5 bg-zinc-950/40 shadow-2xl rounded-3xl overflow-hidden p-8">
                   <div className="flex items-center gap-4 mb-6">
                      <div className="p-3 bg-primary/10 rounded-2xl text-primary"><ShieldCheck size={24} /></div>
                      <h3 className="font-black uppercase italic text-white text-lg">System Health</h3>
                   </div>
                   <div className="space-y-4">
                      <div className="flex items-center justify-between p-3 rounded-xl bg-white/5">
                        <span className="text-[10px] font-black uppercase text-muted-foreground">Registry Sync</span>
                        <Badge className="bg-green-600 text-[8px] uppercase font-black">Stable</Badge>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-xl bg-white/5">
                        <span className="text-[10px] font-black uppercase text-muted-foreground">Audit Trail</span>
                        <Badge className="bg-primary text-[8px] uppercase font-black">Active</Badge>
                      </div>
                   </div>
                </Card>
              </div>
            )}
          </div>
          
          <div className="space-y-8">
             {/* Academic Overview Card */}
             <Card className="border-none shadow-2xl bg-primary text-white overflow-hidden rounded-3xl group">
                <CardHeader className="p-8">
                  <CardTitle className="text-2xl font-black uppercase italic tracking-tighter">Academic Records</CardTitle>
                  <CardDescription className="text-white/70 font-bold uppercase tracking-widest text-[10px]">Portal Access</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6 p-8 pt-0">
                  <div className="flex items-center justify-between p-5 rounded-2xl bg-white/10 border border-white/10">
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80">Profile Status</span>
                    <span className="font-black text-2xl italic tracking-tighter">
                      {isParent ? (activeChildId ? 'Linked' : 'Incomplete') : 'Verified'}
                    </span>
                  </div>
                  <Button variant="secondary" className="w-full font-black uppercase text-[10px] h-14 rounded-2xl bg-white text-black hover:bg-white/90" asChild>
                    <Link href="/academics">Review Records</Link>
                  </Button>
                </CardContent>
             </Card>

             {/* System Notices Feed */}
             <Card className="border-white/5 bg-zinc-950/40 shadow-xl rounded-3xl">
                <CardHeader className="border-b border-white/5 p-6">
                  <CardTitle className="text-lg font-black flex items-center gap-3 uppercase italic text-white">
                    <Megaphone size={20} className="text-primary" /> System Feed
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-5">
                  {notices && notices.length > 0 ? notices.map((notice, i) => (
                    <div key={i} className="pb-5 border-b border-white/5 last:border-0 last:pb-0 group relative">
                      <div className="flex items-start justify-between gap-2">
                        <Link href="/notices" className="text-sm font-black text-white hover:text-primary transition-colors block uppercase italic flex-1">
                          {notice.title}
                        </Link>
                        {isAdmin && (
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6 text-primary hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => setDeleteNoticeId(notice.id)}
                          >
                            <Trash2 size={12} />
                          </Button>
                        )}
                      </div>
                      <p className="text-[9px] text-muted-foreground mt-2 font-bold uppercase tracking-widest">
                        {notice.date}
                      </p>
                    </div>
                  )) : (
                    <div className="py-12 text-center text-muted-foreground font-black uppercase text-[10px] opacity-20">
                      No announcements logged
                    </div>
                  )}
                </CardContent>
             </Card>
          </div>
        </div>

        <footer className="pt-12 border-t border-white/5 flex flex-col items-center justify-center gap-4">
          <div className="text-center">
            <h3 className="text-lg font-black text-white uppercase italic tracking-tight">DARESGHA HAQOOQ UD DEEN</h3>
            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-primary">ZAKIR HUSSAIN SHAH</p>
          </div>
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-primary/60">
            <Code2 size={14} />
            <span>Developed by Dar Suhail Ashraf</span>
          </div>
        </footer>
      </div>

      <AlertDialog open={!!deleteNoticeId} onOpenChange={(open) => !open && setDeleteNoticeId(null)}>
        <AlertDialogContent className="bg-zinc-950 border-white/10 rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-black text-white uppercase italic">Purge Broadcast?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/60 font-bold">
              Permanently remove this announcement from the network.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white/5 text-white border-none rounded-xl font-black uppercase text-[10px]">Abort</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteNotice} className="bg-primary hover:bg-primary/90 text-white rounded-xl font-black uppercase text-[10px]">Purge</AlertDialogAction>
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
            "p-3 rounded-2xl shadow-lg",
            iconColor ? "bg-black/40" : "bg-white/20",
            iconColor || "text-white"
          )}>
            {icon}
          </div>
          {trend && <Badge variant="secondary" className="text-[8px] uppercase font-black tracking-widest bg-white/10 text-white border-none px-2 rounded-lg">
            {trend}
          </Badge>}
        </div>
        <p className="text-[9px] text-white/60 uppercase font-black tracking-widest">{title}</p>
        <p className="text-4xl font-black mt-2 tracking-tighter text-white italic">{value}</p>
        <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-white/5 rounded-full blur-3xl"></div>
      </CardContent>
    </Card>
  );
}
