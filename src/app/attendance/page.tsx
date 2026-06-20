
"use client"

import { useState, useEffect, useMemo, useCallback } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CalendarIcon, Loader2, PieChart, ShieldAlert, RefreshCw } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { collection, doc, setDoc, query, where } from 'firebase/firestore';
import { Student, AttendanceRecord, User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export default function AttendancePage() {
  const { user, loading: userLoading } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [date, setDate] = useState<Date>(new Date());
  const [attendance, setAttendance] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const profileDocRef = useMemoFirebase(() => {
    if (!db || !user?.uid) return null;
    return doc(db, 'users', user.uid);
  }, [db, user?.uid, retryCount]);
  const { data: profileData, loading: profileLoading } = useDoc<User>(profileDocRef);

  const role = profileData?.role;
  const isAdmin = role === 'PRIMARY_ADMIN' || role === 'SUB_ADMIN';
  const isStaff = isAdmin || role === 'TEACHER';
  const isParent = role === 'PARENT';
  const isStudent = role === 'STUDENT';

  const studentsQuery = useMemoFirebase(() => {
    if (!db || !profileData || !role) return null;
    
    const studentsRef = collection(db, 'students');
    
    if (isStaff) return studentsRef;
    if (isParent && profileData.studentIds?.length) {
      return query(studentsRef, where('id', 'in', profileData.studentIds));
    }
    if (isStudent && user?.uid) {
      return query(studentsRef, where('id', '==', user.uid));
    }
    return null;
  }, [db, profileData, role, isStaff, isParent, isStudent, user?.uid, retryCount]);
  
  const { data: students, loading: loadingStudents } = useCollection<Student>(studentsQuery);

  const dateString = format(date, "yyyy-MM-dd");
  
  const recordsQuery = useMemoFirebase(() => {
    if (!db || !profileData || !role || !user?.uid) return null;
    
    const attendanceRef = collection(db, 'attendance');
    const baseQuery = query(attendanceRef, where('date', '==', dateString));
    
    if (isStaff) return baseQuery;
    
    if (isParent && profileData.studentIds?.length) {
      return query(baseQuery, where('studentId', 'in', profileData.studentIds));
    }
    
    if (isStudent) {
      return query(baseQuery, where('studentId', '==', user.uid));
    }
    
    return null;
  }, [db, profileData, role, dateString, isStaff, isParent, isStudent, user?.uid, retryCount]);
  
  const { data: records, error: recordsError } = useCollection<AttendanceRecord>(recordsQuery);

  useEffect(() => {
    if (records) {
      const map: Record<string, string> = {};
      records.forEach(r => {
        map[r.studentId] = r.status;
      });
      setAttendance(map);
    } else {
      setAttendance({});
    }
  }, [records]);

  const visibleStudents = students || [];

  const stats = useMemo(() => {
    const present = Object.values(attendance).filter(v => v === 'Present').length;
    const absent = Object.values(attendance).filter(v => v === 'Absent').length;
    const late = Object.values(attendance).filter(v => v === 'Late').length;
    const total = visibleStudents.length || 0;
    return { present, absent, late, pending: total - (present + absent + late) };
  }, [attendance, visibleStudents]);

  const handleStatusChange = (studentId: string, status: string) => {
    setAttendance(prev => ({ ...prev, [studentId]: status }));
  };

  const handleSaveAttendance = () => {
    if (!db || !isStaff) return;
    setSaving(true);
    
    const time = format(new Date(), "HH:mm");
    const promises = Object.entries(attendance).map(([studentId, status]) => {
      const id = `${dateString}_${studentId}`;
      const docRef = doc(db, 'attendance', id);
      const data = { studentId, date: dateString, time, status };
      
      return setDoc(docRef, data, { merge: true })
        .catch(async (err) => {
          const permissionError = new FirestorePermissionError({
            path: docRef.path,
            operation: 'write',
            requestResourceData: data,
          });
          errorEmitter.emit('permission-error', permissionError);
          throw err;
        });
    });

    Promise.all(promises)
      .then(() => {
        toast({ title: "Attendance Saved", description: `Records for ${format(date, "PPP")} have been saved.` });
      })
      .catch(() => {})
      .finally(() => setSaving(false));
  };

  const handleManualSync = useCallback(() => {
    setRetryCount(prev => prev + 1);
    toast({ title: "Syncing...", description: "Re-verifying institutional access." });
  }, [toast]);

  if (userLoading || profileLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen space-y-4 bg-black">
        <Loader2 className="animate-spin text-primary" size={40} />
        <p className="text-sm font-medium animate-pulse text-white uppercase tracking-widest">Syncing Records...</p>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="flex flex-col items-center justify-center h-screen p-6 text-center bg-black">
        <ShieldAlert className="text-primary mb-6 animate-bounce" size={64} />
        <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter">Access Verification Required</h2>
        <p className="text-muted-foreground mt-4 max-w-sm font-bold">Initializing your attendance session. Please sync to restore institutional permissions.</p>
        <Button 
          variant="outline" 
          className="mt-8 h-12 rounded-xl px-12 border-primary text-primary font-black uppercase hover:bg-primary/10 gap-2" 
          onClick={handleManualSync}
        >
          <RefreshCw size={18} />
          Sync Access Now
        </Button>
      </div>
    );
  }

  return (
    <DashboardLayout user={profileData}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary italic uppercase tracking-tighter">Attendance Tracker</h1>
            <p className="text-muted-foreground font-bold">Daily records for institutional presence.</p>
          </div>
          
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-[240px] justify-start text-left font-black border-primary/20 hover:bg-primary/5 uppercase text-xs tracking-widest">
                <CalendarIcon className="mr-2 h-4 w-4 text-primary" />
                {date ? format(date, "PPP") : <span>Pick a date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0 bg-black border-white/10" align="end">
              <Calendar mode="single" selected={date} onSelect={(d) => d && setDate(d)} initialFocus className="bg-black text-white" />
            </PopoverContent>
          </Popover>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatMiniCard label="Present" value={stats.present} color="text-green-600" />
          <StatMiniCard label="Absent" value={stats.absent} color="text-red-600" />
          <StatMiniCard label="Late" value={stats.late} color="text-amber-600" />
          <StatMiniCard label="Pending" value={stats.pending} color="text-muted-foreground" />
        </div>

        <Card className="border-white/10 bg-zinc-950 shadow-2xl rounded-3xl overflow-hidden">
          <CardHeader className="border-b border-white/5 bg-white/2">
            <CardTitle className="flex items-center gap-3 text-white font-black uppercase italic tracking-tight">
              <PieChart size={24} className="text-primary" />
              {isStaff ? "Mark Attendance" : "Attendance Records"}
            </CardTitle>
            <CardDescription className="text-muted-foreground font-bold uppercase text-[10px] tracking-widest opacity-60">Records for {format(date, "MMMM d, yyyy")}</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {loadingStudents ? (
              <div className="flex justify-center py-24"><Loader2 className="animate-spin text-primary" size={40} /></div>
            ) : recordsError ? (
              <div className="py-24 text-center text-primary flex flex-col items-center gap-4">
                <ShieldAlert size={64} className="opacity-20" />
                <p className="font-black uppercase tracking-[0.2em]">Permission Denied</p>
                <p className="text-xs text-muted-foreground max-w-xs mx-auto">We couldn't load the records. Please try syncing your access.</p>
                <Button variant="outline" size="sm" onClick={handleManualSync} className="mt-4 border-primary text-primary font-black uppercase tracking-widest text-[10px]">Retry Sync</Button>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-white/5">
                      <TableRow className="border-white/5">
                        <TableHead className="text-muted-foreground font-black uppercase tracking-widest text-[10px]">Student Name</TableHead>
                        <TableHead className="text-muted-foreground font-black uppercase tracking-widest text-[10px]">Roll No.</TableHead>
                        <TableHead className="text-muted-foreground font-black uppercase tracking-widest text-[10px]">Status</TableHead>
                        {isStaff && <TableHead className="text-right text-muted-foreground font-black uppercase tracking-widest text-[10px]">Action</TableHead>}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {visibleStudents.map((student) => (
                        <TableRow key={student.id} className="border-white/5 hover:bg-white/2 transition-colors">
                          <TableCell className="font-black text-white uppercase text-xs italic">{student.name}</TableCell>
                          <TableCell className="font-mono text-muted-foreground text-xs">{student.rollNumber}</TableCell>
                          <TableCell>
                            {attendance[student.id] ? (
                              <Badge className={cn(
                                "font-black text-white uppercase tracking-widest text-[9px] px-3 py-1 rounded-xl shadow-lg",
                                attendance[student.id] === 'Present' && "bg-green-600 shadow-green-900/20",
                                attendance[student.id] === 'Absent' && "bg-primary shadow-primary/20",
                                attendance[student.id] === 'Late' && "bg-amber-600 shadow-amber-900/20"
                              )}>
                                {attendance[student.id]}
                              </Badge>
                            ) : <span className="text-muted-foreground/30 text-[10px] uppercase font-black tracking-widest italic">Not Marked</span>}
                          </TableCell>
                          {isStaff && (
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                {['Present', 'Absent', 'Late'].map((s) => (
                                  <Button 
                                    key={s}
                                    size="sm" 
                                    variant={attendance[student.id] === s ? 'default' : 'outline'}
                                    className={cn(
                                      "w-8 h-8 p-0 rounded-lg font-black transition-all",
                                      attendance[student.id] === s && s === 'Present' && "bg-green-600 text-white scale-110",
                                      attendance[student.id] === s && s === 'Absent' && "bg-primary text-white scale-110",
                                      attendance[student.id] === s && s === 'Late' && "bg-amber-600 text-white scale-110",
                                      attendance[student.id] !== s && "border-white/10 text-muted-foreground hover:bg-white/5"
                                    )}
                                    onClick={() => handleStatusChange(student.id, s)}
                                    title={s}
                                  >
                                    {s[0]}
                                  </Button>
                                ))}
                              </div>
                            </TableCell>
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                {isStaff && visibleStudents.length > 0 && (
                  <div className="p-8 border-t border-white/5 flex justify-end">
                    <Button onClick={handleSaveAttendance} disabled={saving} className="bg-primary hover:bg-primary/90 font-black px-12 h-12 rounded-2xl uppercase tracking-[0.2em] shadow-2xl shadow-primary/20">
                      {saving ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
                      Save All Records
                    </Button>
                  </div>
                )}
                {visibleStudents.length === 0 && !loadingStudents && (
                  <div className="text-center py-24 text-muted-foreground border-2 border-dashed border-white/5 m-8 rounded-3xl flex flex-col items-center gap-4 bg-white/2">
                    <ShieldAlert className="opacity-10 text-primary" size={72} />
                    <p className="font-black uppercase tracking-[0.2em] text-xs opacity-40">No students found for this session</p>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}

function StatMiniCard({ label, value, color }: { label: string, value: number, color: string }) {
  return (
    <Card className="border-white/5 bg-zinc-900/50 shadow-xl hover:shadow-primary/5 transition-all rounded-2xl overflow-hidden group">
      <CardContent className="p-6 flex items-center justify-between relative">
        <div className="space-y-1">
          <span className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] opacity-60 group-hover:opacity-100 transition-opacity">{label}</span>
          <p className={cn("text-3xl font-black italic tracking-tighter", color)}>{value}</p>
        </div>
        <div className={cn("w-1 h-8 rounded-full bg-current opacity-20", color)}></div>
        <div className="absolute -bottom-4 -right-4 w-12 h-12 bg-white/5 rounded-full blur-xl"></div>
      </CardContent>
    </Card>
  );
}
