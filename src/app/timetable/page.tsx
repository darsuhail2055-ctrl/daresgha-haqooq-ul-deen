
"use client"

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Calendar as CalendarIcon, Clock, Loader2 } from 'lucide-react';
import { User } from '@/lib/types';
import { doc } from 'firebase/firestore';

export default function TimetablePage() {
  const { user: authUser, loading: authLoading } = useUser();
  const db = useFirestore();

  const profileRef = useMemoFirebase(() => {
    if (!db || !authUser) return null;
    return doc(db, 'users', authUser.uid);
  }, [db, authUser]);
  
  const { data: profile, loading: profileLoading } = useDoc<User>(profileRef);

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const slots = [
    { time: '08:30 - 09:30', Monday: 'Math', Tuesday: 'Science', Wednesday: 'Math', Thursday: 'History', Friday: 'Science' },
    { time: '09:30 - 10:30', Monday: 'English', Tuesday: 'History', Wednesday: 'English', Thursday: 'Math', Friday: 'English' },
    { time: '10:30 - 11:00', Monday: 'Recess', Tuesday: 'Recess', Wednesday: 'Recess', Thursday: 'Recess', Friday: 'Recess' },
    { time: '11:00 - 12:00', Monday: 'Science', Tuesday: 'Math', Wednesday: 'Science', Thursday: 'English', Friday: 'Math' },
    { time: '12:00 - 01:00', Monday: 'PE', Tuesday: 'Arts', Wednesday: 'Arts', Thursday: 'PE', Friday: 'Music' },
  ];

  if (authLoading || profileLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  if (!profile) return null;

  return (
    <DashboardLayout user={profile}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-primary">Class Timetable</h1>
          <p className="text-muted-foreground">Weekly schedule for Grade 5 - Section A</p>
        </div>

        <Card className="border-none shadow-sm overflow-hidden">
          <CardHeader className="bg-primary text-primary-foreground">
            <CardTitle className="text-lg flex items-center gap-2">
              <CalendarIcon size={18} />
              Weekly Schedule
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-40 flex items-center gap-2"><Clock size={14} /> Time</TableHead>
                  {days.map(day => <TableHead key={day}>{day}</TableHead>)}
                </TableRow>
              </TableHeader>
              <TableBody>
                {slots.map((slot, i) => (
                  <TableRow key={i} className={slot.Monday === 'Recess' ? 'bg-muted/30 italic' : ''}>
                    <TableCell className="font-semibold text-xs text-muted-foreground">{slot.time}</TableCell>
                    <TableCell className={slot.Monday === 'Recess' ? 'text-accent' : 'font-medium'}>{slot.Monday}</TableCell>
                    <TableCell className={slot.Tuesday === 'Recess' ? 'text-accent' : 'font-medium'}>{slot.Tuesday}</TableCell>
                    <TableCell className={slot.Wednesday === 'Recess' ? 'text-accent' : 'font-medium'}>{slot.Wednesday}</TableCell>
                    <TableCell className={slot.Thursday === 'Recess' ? 'text-accent' : 'font-medium'}>{slot.Thursday}</TableCell>
                    <TableCell className={slot.Friday === 'Recess' ? 'text-accent' : 'font-medium'}>{slot.Friday}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
