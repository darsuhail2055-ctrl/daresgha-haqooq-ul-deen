"use client"

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, X, Clock, CalendarIcon, Download, Loader2 } from 'lucide-react';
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

  const studentsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return collection(db, 'students');
  }, [db, user]);
  
  const { data: students, loading: loadingStudents } = useCollection<Student>(studentsQuery);

  const dateString = format(date, "yyyy-MM-dd");
  const recordsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(collection(db, 'attendance'), where('date', '==', dateString));
  }, [db, user, dateString]);
  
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

  const handleStatusChange = (studentId: string, status: string) => {
    setAttendance(prev => ({ ...prev, [studentId]: status }));
  };

  const handleSaveAttendance = () => {
    if (!db) {
      toast({ variant: "destructive", title: "Configuration Error", description: "Database connection unavailable." });
      return;
    }
    setSaving(true);
    
    const promises = Object.entries(attendance).map(([studentId, status]) => {
      const id = `${dateString}_${studentId}`;
      const docRef = doc(db, 'attendance', id);
      const data = {
        studentId,
        date: dateString,
        status
      };
      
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
        toast({ title: "Attendance Saved", description: `Records for ${format(date, "PPP")} have been persisted.` });
      })
      .catch((error) => {
        // Errors are also handled by emitter
      })
      .finally(() => {
        setSaving(false);
      });
  };

  if (userLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  if (!user) return null;
  const userData = user as unknown as User;
  const isAdminOrTeacher = userData.role === 'ADMIN' || userData.role === 'TEACHER';

  return (
    <DashboardLayout user={userData}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary">Attendance Tracker</h1>
            <p className="text-muted-foreground">Persistent daily logs and management</p>
          </div>
          
          <div className="flex items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className={cn("justify-start text-left font-normal w-[240px]", !date && "text-muted-foreground")}>
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date ? format(date, "PPP") : <span>Pick a date</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar mode="single" selected={date} onSelect={(d) => d && setDate(d)} initialFocus />
              </PopoverContent>
            </Popover>
            <Button variant="outline" size="icon"><Download size={18} /></Button>
          </div>
        </div>

        {isAdminOrTeacher ? (
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle>Mark Attendance</CardTitle>
              <CardDescription>Records for {format(date, "MMMM d, yyyy")}</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingStudents ? (
                <div className="flex justify-center py-12"><Loader2 className="animate-spin" /></div>
              ) : students && students.length > 0 ? (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Student</TableHead>
                        <TableHead>Roll No.</TableHead>
                        <TableHead className="text-center">Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {students.map((student) => (
                        <TableRow key={student.id}>
                          <TableCell className="font-medium">{student.name}</TableCell>
                          <TableCell>{student.rollNumber}</TableCell>
                          <TableCell className="text-center">
                            {attendance[student.id] ? (
                              <Badge 
                                variant={attendance[student.id] === 'Present' ? 'default' : attendance[student.id] === 'Absent' ? 'destructive' : 'secondary'}
                              >
                                {attendance[student.id]}
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground text-xs italic">Not Marked</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button size="icon" variant="ghost" className="h-8 w-8 text-green-600 hover:text-green-700" onClick={() => handleStatusChange(student.id, 'Present')}>
                                <Check size={16} />
                              </Button>
                              <Button size="icon" variant="ghost" className="h-8 w-8 text-red-600 hover:text-red-700" onClick={() => handleStatusChange(student.id, 'Absent')}>
                                <X size={16} />
                              </Button>
                              <Button size="icon" variant="ghost" className="h-8 w-8 text-amber-600 hover:text-amber-700" onClick={() => handleStatusChange(student.id, 'Late')}>
                                <Clock size={16} />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <div className="mt-6 flex justify-end">
                    <Button className="px-8 font-semibold" onClick={handleSaveAttendance} disabled={saving}>
                      {saving ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
                      {saving ? "Saving..." : "Save Attendance"}
                    </Button>
                  </div>
                </>
              ) : (
                <div className="text-center py-12 text-muted-foreground italic">
                  No students found in the registry. Add students to track attendance.
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle>My Attendance</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm">Attendance view for individual students/parents is tied to their profile.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}