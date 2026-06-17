
'use client';

import { useState, useEffect, useMemo } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useCollection, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Users, Calendar, ArrowRight, GraduationCap, Loader2, Heart, 
  ShieldCheck, ShieldAlert, BookOpen, Clock, ClipboardCheck,
  TrendingUp, BarChart3, UserPlus, MessageSquare, Megaphone
} from 'lucide-react';
import Link from 'next/link';
import { collection, query, limit, orderBy, doc, where } from 'firebase/firestore';
import { User, Notice, Student, Parent, AttendanceRecord } from '@/lib/types';
import { format, startOfDay } from 'date-fns';
import { 
  Bar, BarChart, CartesianGrid, XAxis, ResponsiveContainer, 
  Tooltip, Legend, Line, LineChart, YAxis, PieChart, Pie, Cell 
} from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';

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
  const isStaff = isAdmin || profileData?.role === 'TEACHER';
  const isParent = profileData?.role === 'PARENT';

  // --- Live Data Queries ---

  // All Students
  const studentsQuery = useMemoFirebase(() => {
    if (!db || !isStaff) return null;
    return collection(db, 'students');
  }, [db, isStaff]);
  const { data: students, loading: studentsLoading } = useCollection<Student>(studentsQuery);

  // All Parents
  const parentsQuery = useMemoFirebase(() => {
    if (!db || !isStaff) return null;
    return collection(db, 'parents');
  }, [db, isStaff]);
  const { data: parents, loading: parentsLoading } = useCollection<Parent>(parentsQuery);

  // All Users (to count Staff/Teachers)
  const usersQuery = useMemoFirebase(() => {
    if (!db || !isAdmin) return null;
    return collection(db, 'users');
  }, [db, isAdmin]);
  const { data: allUsers } = useCollection<User>(usersQuery);

  // Recent Notices
  const noticesQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(collection(db, 'notices'), orderBy('date', 'desc'), limit(5));
  }, [db, user]);
  const { data: notices, loading: noticesLoading } = useCollection<Notice>(noticesQuery);

  // Today's Attendance
  const today = format(new Date(), "yyyy-MM-dd");
  const todayAttendanceQuery = useMemoFirebase(() => {
    if (!db || !isStaff) return null;
    return query(collection(db, 'attendance'), where('date', '==', today));
  }, [db, isStaff, today]);
  const { data: todayAttendance } = useCollection<AttendanceRecord>(todayAttendanceQuery);

  // --- Parent Child Logic ---
  const childrenQuery = useMemoFirebase(() => {
    if (!db || !isParent || !profileData?.studentIds?.length) return null;
    return query(collection(db, 'students'), where('id', 'in', profileData.studentIds));
  }, [db, isParent, profileData?.studentIds]);
  const { data: children } = useCollection<Student>(childrenQuery);

  useEffect(() => {
    if (children && children.length > 0 && !activeChildId) {
      setActiveChildId(children[0].id);
    }
  }, [children, activeChildId]);

  const childAttendanceQuery = useMemoFirebase(() => {
    if (!db || !activeChildId) return null;
    return query(collection(db, 'attendance'), where('studentId', '==', activeChildId), limit(10));
  }, [db, activeChildId]);
  const { data: childAttendance } = useCollection<AttendanceRecord>(childAttendanceQuery);

  // --- Calculations ---

  const stats = useMemo(() => {
    if (!mounted) return null;

    const totalStudents = students?.length || 0;
    const totalParents = parents?.length || 0;
    const linkedParents = parents?.filter(p => p.studentIds && p.studentIds.length > 0).length || 0;
    const unlinkedParents = totalParents - linkedParents;
    
    const teachers = allUsers?.filter(u => u.role === 'TEACHER').length || 0;
    const subAdmins = allUsers?.filter(u => u.role === 'SUB_ADMIN').length || 0;
    const totalStaff = teachers + subAdmins + (allUsers?.filter(u => u.role === 'PRIMARY_ADMIN').length || 0);

    const presentToday = todayAttendance?.filter(a => a.status === 'Present').length || 0;
    const absentToday = todayAttendance?.filter(a => a.status === 'Absent').length || 0;
    const lateToday = todayAttendance?.filter(a => a.status === 'Late').length || 0;
    const totalMarked = presentToday + absentToday + lateToday;
    const attendancePercentage = totalMarked > 0 ? Math.round((presentToday / totalMarked) * 100) : 0;

    const uniqueClasses = Array.from(new Set(students?.map(s => s.className) || [])).length;

    return {
      totalStudents,
      totalParents,
      linkedParents,
      unlinkedParents,
      teachers,
      subAdmins,
      totalStaff,
      presentToday,
      absentToday,
      lateToday,
      attendancePercentage,
      uniqueClasses,
      totalNotices: notices?.length || 0
    };
  }, [mounted, students, parents, allUsers, todayAttendance, notices]);

  // Chart Data
  const attendanceChartData = useMemo(() => {
    if (!todayAttendance) return [];
    return [
      { name: 'Present', value: stats?.presentToday || 0, fill: 'hsl(var(--chart-1))' },
      { name: 'Absent', value: stats?.absentToday || 0, fill: 'hsl(var(--destructive))' },
      { name: 'Late', value: stats?.lateToday || 0, fill: 'hsl(var(--chart-2))' },
    ];
  }, [todayAttendance, stats]);

  const studentGrowthData = [
    { month: 'Jan', students: 45 },
    { month: 'Feb', students: 52 },
    { month: 'Mar', students: 58 },
    { month: 'Apr', students: 65 },
    { month: 'May', students: stats?.totalStudents || 0 },
  ];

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
      <div className="space-y-8 pb-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary">Welcome, {userData?.name}!</h1>
            <p className="text-muted-foreground mt-1">
              {userData.role.replace('_', ' ')} Overview for {format(new Date(), 'PPPP')}
            </p>
          </div>
          <div className="flex items-center gap-2">
             <Badge variant="outline" className="text-primary border-primary flex items-center gap-1.5 py-1.5 px-3">
                {userData.role === 'PRIMARY_ADMIN' ? <ShieldAlert size={14} /> : <ShieldCheck size={14} />}
                {userData.role.replace('_', ' ')}
              </Badge>
          </div>
        </div>

        {/* --- Admin/Staff Main Stats --- */}
        {isStaff && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Total Students" value={stats?.totalStudents.toString() || '0'} icon={<Users className="text-primary" />} trend="Live" color="bg-primary/10" />
            <StatCard title="Total Staff" value={stats?.totalStaff.toString() || '0'} icon={<GraduationCap className="text-accent" />} trend="Active" color="bg-accent/10" />
            <StatCard title="Parents Linked" value={`${stats?.linkedParents}/${stats?.totalParents}`} icon={<Heart className="text-pink-500" />} trend="Relation" color="bg-pink-50" />
            <StatCard title="Today Attendance" value={`${stats?.attendancePercentage}%`} icon={<ClipboardCheck className="text-green-600" />} trend="Live" color="bg-green-50" />
          </div>
        )}

        {/* --- Parent Specific Dashboard --- */}
        {isParent && children && children.length > 0 && (
          <div className="space-y-6">
            <div className="flex items-center gap-4 overflow-x-auto pb-2 scrollbar-hide">
              <span className="text-sm font-semibold text-muted-foreground whitespace-nowrap">Your Children:</span>
              {children.map(child => (
                <Button 
                  key={child.id} 
                  variant={activeChildId === child.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setActiveChildId(child.id)}
                  className="rounded-full px-6 h-9 transition-all"
                >
                  {child.name}
                </Button>
              ))}
            </div>

            {activeChildId && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="md:col-span-2 border-none shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <TrendingUp size={20} className="text-primary" />
                      Attendance History
                    </CardTitle>
                    <CardDescription>Recent records for {children.find(c => c.id === activeChildId)?.name}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {childAttendance && childAttendance.length > 0 ? (
                        childAttendance.map((record, i) => (
                          <div key={i} className="flex items-center justify-between p-4 rounded-xl bg-muted/30 border border-border/40">
                            <div className="flex items-center gap-4">
                              <div className="p-2 rounded-full bg-background border border-border/50">
                                <Calendar size={16} className="text-muted-foreground" />
                              </div>
                              <div>
                                <p className="text-sm font-bold">{format(new Date(record.date), 'MMMM d, yyyy')}</p>
                                <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                                  <Clock size={10} /> {record.time}
                                </p>
                              </div>
                            </div>
                            <Badge className={
                              record.status === 'Present' ? 'bg-green-600' : 
                              record.status === 'Absent' ? 'bg-red-600' : 'bg-amber-600'
                            }>
                              {record.status}
                            </Badge>
                          </div>
                        ))
                      ) : (
                        <div className="py-12 text-center">
                          <BookOpen size={40} className="mx-auto text-muted-foreground/30 mb-2" />
                          <p className="text-sm text-muted-foreground italic">No recent attendance data found.</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-none shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-lg">Student Profile</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex flex-col items-center text-center">
                      <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center mb-4 border-2 border-primary/20">
                        <Users size={32} className="text-primary" />
                      </div>
                      <h3 className="font-bold text-lg">{children.find(c => c.id === activeChildId)?.name}</h3>
                      <p className="text-xs text-muted-foreground">{children.find(c => c.id === activeChildId)?.className}</p>
                    </div>
                    
                    <div className="space-y-2">
                      <Button variant="outline" className="w-full justify-start gap-3 h-11" asChild>
                        <Link href="/academics"><GraduationCap size={16} /> Academics</Link>
                      </Button>
                      <Button variant="outline" className="w-full justify-start gap-3 h-11" asChild>
                        <Link href="/homework"><BookOpen size={16} /> Homework</Link>
                      </Button>
                      <Button variant="outline" className="w-full justify-start gap-3 h-11" asChild>
                        <Link href="/timetable"><Clock size={16} /> Schedule</Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        )}

        {/* --- Charts & Detailed Stats (Admin/Staff) --- */}
        {isStaff && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2 border-none shadow-sm overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Student Enrollment Growth</CardTitle>
                  <CardDescription>Academic Year 2024</CardDescription>
                </div>
                <BarChart3 className="text-muted-foreground/50" />
              </CardHeader>
              <CardContent className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={studentGrowthData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: 'hsl(var(--muted-foreground))', fontSize: 12}} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: 'hsl(var(--muted-foreground))', fontSize: 12}} />
                    <Tooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="students" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} barSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">Today's Attendance</CardTitle>
                <CardDescription>{format(new Date(), 'MMM d, yyyy')}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center">
                <div className="h-[220px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={attendanceChartData}
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {attendanceChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip content={<ChartTooltipContent />} />
                      <Legend verticalAlign="bottom" height={36}/>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-full space-y-2 mt-4">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Rate</span>
                    <span className="font-bold text-green-600">{stats?.attendancePercentage}%</span>
                  </div>
                  <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-green-500" 
                      style={{ width: `${stats?.attendancePercentage}%` }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Announcements Section */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="border-none shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">School Announcements</CardTitle>
                  <CardDescription>Stay updated with latest school news</CardDescription>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/notices" className="flex items-center gap-2">View all <ArrowRight size={14} /></Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {noticesLoading ? (
                  <div className="flex justify-center py-8"><Loader2 className="animate-spin text-muted-foreground" size={20} /></div>
                ) : notices && notices.length > 0 ? notices.map((notice) => (
                  <Link key={notice.id} href="/notices">
                    <div className="p-4 rounded-xl bg-muted/20 border border-border/30 hover:bg-muted/40 transition-all mb-3 group">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-bold text-primary group-hover:underline flex items-center gap-2">
                          <Megaphone size={14} className="text-accent" />
                          {notice.title}
                        </h3>
                        <Badge variant="outline" className="text-[9px] h-5 bg-background">{notice.date}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{notice.content}</p>
                    </div>
                  </Link>
                )) : (
                  <div className="text-center py-8">
                    <MessageSquare size={32} className="mx-auto text-muted-foreground/30 mb-2" />
                    <p className="text-sm text-muted-foreground">No recent announcements.</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Admin Quick Actions */}
            {isAdmin && (
              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <ActionBtn href="/students" icon={<UserPlus size={20} />} label="Add Student" />
                  <ActionBtn href="/attendance" icon={<ClipboardCheck size={20} />} label="Mark Attendance" />
                  <ActionBtn href="/notices" icon={<Megaphone size={20} />} label="Post Notice" />
                  <ActionBtn href="/parents" icon={<Heart size={20} />} label="Manage Parents" />
                  <ActionBtn href="/admins" icon={<ShieldAlert size={20} />} label="Manage Admins" color="text-destructive border-destructive/20 hover:bg-destructive/5" />
                  <ActionBtn href="/profile" icon={<ShieldCheck size={20} />} label="Account" />
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Sidebar Stats */}
          <div className="space-y-6">
            <Card className="border-none shadow-sm bg-primary text-primary-foreground">
              <CardHeader>
                <CardTitle className="text-lg">Academic Progress</CardTitle>
                <CardDescription className="text-primary-foreground/70">Overall school performance</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-xs opacity-80 uppercase font-bold tracking-wider">Total Classes</p>
                    <p className="text-3xl font-bold">{stats?.uniqueClasses || 0}</p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                    <GraduationCap size={24} />
                  </div>
                </div>
                <div className="space-y-3">
                   <div className="flex justify-between items-center text-sm">
                     <span className="opacity-80">Students / Class (Avg)</span>
                     <span className="font-bold">{stats?.totalStudents && stats?.uniqueClasses ? Math.round(stats.totalStudents / stats.uniqueClasses) : 0}</span>
                   </div>
                   <div className="flex justify-between items-center text-sm">
                     <span className="opacity-80">Teacher Support</span>
                     <span className="font-bold">{stats?.teachers || 0}</span>
                   </div>
                </div>
                <Button className="w-full bg-white text-primary hover:bg-white/90 font-bold" asChild>
                   <Link href="/academics">Detailed Reports</Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Linked Parents</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4 mb-6">
                  <div className="flex-1">
                    <div className="flex justify-between text-xs mb-1">
                      <span>Linked</span>
                      <span className="font-bold">{stats?.linkedParents}</span>
                    </div>
                    <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-accent" 
                        style={{ width: `${stats?.totalParents ? (stats.linkedParents / stats.totalParents) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/20">
                    <span className="text-xs text-muted-foreground">Unlinked Students</span>
                    <Badge variant="secondary" className="text-destructive font-bold">{stats?.unlinkedParents || 0}</Badge>
                  </div>
                  <Button variant="outline" size="sm" className="w-full text-xs" asChild>
                    <Link href="/parents">Configure Links</Link>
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

function StatCard({ title, value, icon, trend, color }: { title: string, value: string, icon: React.ReactNode, trend?: string, color?: string }) {
  return (
    <Card className="border-none shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
      <CardContent className="p-6 relative">
        <div className="flex items-center justify-between mb-4">
          <div className={`p-3 rounded-2xl ${color || 'bg-muted'}`}>{icon}</div>
          {trend && <Badge variant="secondary" className="text-[9px] font-bold uppercase tracking-wider h-5">{trend}</Badge>}
        </div>
        <div>
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold opacity-70">{title}</p>
          <p className="text-3xl font-extrabold text-foreground mt-1">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function ActionBtn({ href, icon, label, color }: { href: string, icon: React.ReactNode, label: string, color?: string }) {
  return (
    <Button variant="outline" className={`h-24 flex flex-col gap-2 rounded-2xl border-border/50 hover:border-primary hover:bg-primary/5 transition-all ${color}`} asChild>
      <Link href={href}>
        {icon}
        <span className="text-xs font-bold">{label}</span>
      </Link>
    </Button>
  );
}
