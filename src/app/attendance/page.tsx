"use client"

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, X, Clock, CalendarIcon, Download, AlertCircle } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { collection, doc, setDoc, query, where } from 'firebase/firestore';
import { Student, AttendanceRecord, User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { MOCK_STUDENTS } from '@/lib/mock-data';

export default function AttendancePage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [date, setDate] = useState<Date>(new Date());
  const [attendance, setAttendance] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const studentsQuery = useMemoFirebase(() => db ? collection(db, 'students') : null, [db]);
  const { data: students } = useCollection<Student>(studentsQuery);

  const displayStudents = students || MOCK_STUDENTS;

  const dateString = format(date, "yyyy-MM-dd");
  const recordsQuery = useMemoFirebase(() => db ? query(collection(db, 'attendance'), where('date', '==', dateString)) : null, [db, dateString]);
  const { data: records } = useCollection<AttendanceRecord>(recordsQuery);

  // Sync loaded records to local state
  useEffect(() => {
    if (records) {
      const map: Record<string, string> = {};
      records.forEach(r => map[r.studentId] = r.status);
      setAttendance(map);
    }
  }, [records]);

  const handleStatusChange = (studentId: string, status: string) => {
    setAttendance(prev => ({ ...prev, [studentId]: status }));
  };

  const handleSaveAttendance = () => {
    if (!db) {
      toast({ title: "Demo Mode", description: "Attendance save is simulated in Demo Mode." });
      return;
    }
    setSaving(true);
    
    const promises = Object.entries(attendance).map(([studentId, status]) => {
      const id = `${dateString}_${studentId}`;
      const docRef = doc(db, 'attendance', id);
      return setDoc(docRef, {
        studentId,
        date: dateString,
        status
      }, { merge: true });
    });

    Promise.all(promises)
      .then(() => {
        toast({ title: "Success", description: "Attendance records saved." });
      })
      .catch((error) => {
        toast({ variant: "destructive", title: "Save failed", description: error.message });
      })
      .finally(() => {
        setSaving(false);
      });
  };

  if (!user) return null;
  const userData = user as unknown as User;
  const isAdminOrTeacher = userData.role === 'ADMIN' || userData.role === 'TEACHER';

  return (
    <DashboardLayout user={userData}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary">Attendance Tracker</h1>
            <p className="text-muted-foreground">Daily logs and management</p>
            {!db && <Badge variant="outline" className="mt-1 border-accent text-accent">Demo Mode</Badge>}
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
                  {displayStudents.map((student) => (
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
                <Button className="px-8 font-semibold" onClick={handleSaveAttendance} disabled={saving || displayStudents.length === 0}>
                  {saving ? "Saving..." : "Save Attendance"}
                </Button>
              </div>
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