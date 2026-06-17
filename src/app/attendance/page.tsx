
"use client"

import { useState, useEffect, useMemo } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, X, Clock, CalendarIcon, Loader2, AlertCircle, PieChart } from 'lucide-react';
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

  const profileDocRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);
  const { data: profileData, loading: profileLoading } = useDoc<User>(profileDocRef);

  const isAdmin = profileData?.role === 'PRIMARY_ADMIN' || profileData?.role === 'SUB_ADMIN';
  const isStaff = isAdmin || profileData?.role === 'TEACHER';
  const isParent = profileData?.role === 'PARENT';
  const isStudent = profileData?.role === 'STUDENT';

  // Only fetch relevant students based on role
  const studentsQuery = useMemoFirebase(() => {
    if (!db || !profileData) return null;
    if (isStaff) return collection(db, 'students');
    if (isParent && profileData.studentIds?.length) {
      return query(collection(db, 'students'), where('id', 'in', profileData.studentIds));
    }
    if (isStudent && user) {
      return query(collection(db, 'students'), where('id', '==', user.uid));
    }
    return null;
  }, [db, profileData, isStaff, isParent, isStudent, user]);
  
  const { data: students, loading: loadingStudents } = useCollection<Student>(studentsQuery);

  const dateString = format(date, "yyyy-MM-dd");
  
  // Records query must be filtered by studentId for Parents/Students to avoid permission errors
  const recordsQuery = useMemoFirebase(() => {
    if (!db || !profileData || !user) return null;
    
    const baseQuery = query(collection(db, 'attendance'), where('date', '==', dateString));
    
    if (isStaff) return baseQuery;
    
    if (isParent && profileData.studentIds?.length) {
      return query(baseQuery, where('studentId', 'in', profileData.studentIds));
    }
    
    if (isStudent) {
      return query(baseQuery, where('studentId', '==', user.uid));
    }
    
    return null;
  }, [db, profileData, dateString, isStaff, isParent, isStudent, user]);
  
  const { data: records } = useCollection<AttendanceRecord>(recordsQuery);

  useEffect(() => {
    if (records) {
      const map: Record<string, string> = {};
      records.forEach(r => map[r.studentId] = r.status);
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
    if (!db || !isAdmin) return;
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

  if (userLoading || profileLoading) return <div className="flex items-center justify-center h-screen"><Loader2 className="animate-spin" /></div>;

  return (
    <DashboardLayout user={profileData as User || { role: 'STUDENT' }}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary">Attendance Tracker</h1>
            <p className="text-muted-foreground">Daily records for student presence.</p>
          </div>
          
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-[240px] justify-start text-left font-normal border-primary/20 hover:bg-primary/5">
                <CalendarIcon className="mr-2 h-4 w-4 text-primary" />
                {date ? format(date, "PPP") : <span>Pick a date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <Calendar mode="single" selected={date} onSelect={(d) => d && setDate(d)} initialFocus />
            </PopoverContent>
          </Popover>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatMiniCard label="Present" value={stats.present} color="text-green-600" />
          <StatMiniCard label="Absent" value={stats.absent} color="text-red-600" />
          <StatMiniCard label="Late" value={stats.late} color="text-amber-600" />
          <StatMiniCard label="Pending" value={stats.pending} color="text-muted-foreground" />
        </div>

        <Card className="border-none shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart size={20} className="text-primary" />
              {isAdmin ? "Mark Attendance" : "Attendance Records"}
            </CardTitle>
            <CardDescription>Records for {format(date, "MMMM d, yyyy")}</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingStudents ? (
              <div className="flex justify-center py-12"><Loader2 className="animate-spin" /></div>
            ) : (
              <>
                <div className="rounded-md border border-border">
                  <Table>
                    <TableHeader className="bg-muted/50">
                      <TableRow>
                        <TableHead>Student Name</TableHead>
                        <TableHead>Roll No.</TableHead>
                        <TableHead>Status</TableHead>
                        {isAdmin && <TableHead className="text-right">Action</TableHead>}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {visibleStudents.map((student) => (
                        <TableRow key={student.id} className="hover:bg-muted/20">
                          <TableCell className="font-semibold">{student.name}</TableCell>
                          <TableCell>{student.rollNumber}</TableCell>
                          <TableCell>
                            {attendance[student.id] ? (
                              <Badge className={cn(
                                "font-bold text-white",
                                attendance[student.id] === 'Present' && "bg-green-600 hover:bg-green-700",
                                attendance[student.id] === 'Absent' && "bg-red-600 hover:bg-red-700",
                                attendance[student.id] === 'Late' && "bg-amber-600 hover:bg-amber-700"
                              )}>
                                {attendance[student.id]}
                              </Badge>
                            ) : <span className="text-muted-foreground text-xs italic">Not Marked</span>}
                          </TableCell>
                          {isAdmin && (
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                {['Present', 'Absent', 'Late'].map((s) => (
                                  <Button 
                                    key={s}
                                    size="sm" 
                                    variant={attendance[student.id] === s ? 'default' : 'outline'}
                                    className={cn(
                                      "w-8 h-8 p-0",
                                      attendance[student.id] === s && s === 'Present' && "bg-green-600 text-white",
                                      attendance[student.id] === s && s === 'Absent' && "bg-red-600 text-white",
                                      attendance[student.id] === s && s === 'Late' && "bg-amber-600 text-white"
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
                {isAdmin && visibleStudents.length > 0 && (
                  <div className="mt-6 flex justify-end">
                    <Button onClick={handleSaveAttendance} disabled={saving} className="bg-primary hover:bg-primary/90 font-bold px-8">
                      {saving ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
                      Save All Records
                    </Button>
                  </div>
                )}
                {visibleStudents.length === 0 && !loadingStudents && (
                  <div className="text-center py-12 text-muted-foreground italic">
                    No students found to display attendance for.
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
    <Card className="border-none shadow-sm bg-card hover:shadow-md transition-all">
      <CardContent className="p-4 flex items-center justify-between">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <span className={cn("text-2xl font-bold", color)}>{value}</span>
      </CardContent>
    </Card>
  );
}
