
'use client';

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { User, GradeRecord, Student } from '@/lib/types';
import { Loader2, BookOpen, GraduationCap } from 'lucide-react';
import { collection, query, where, doc } from 'firebase/firestore';
import { useState, useEffect } from 'react';

export default function AcademicsPage() {
  const { user, loading: userLoading } = useUser();
  const db = useFirestore();
  const [activeStudentId, setActiveStudentId] = useState<string | null>(null);

  const profileRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);
  const { data: profile, loading: profileLoading } = useDoc<User>(profileRef);

  useEffect(() => {
    if (profile) {
      if (profile.role === 'STUDENT') {
        setActiveStudentId(profile.id);
      } else if (profile.role === 'PARENT' && profile.studentIds?.length) {
        setActiveStudentId(profile.studentIds[0]);
      }
    }
  }, [profile]);

  const gradesQuery = useMemoFirebase(() => {
    if (!db || !activeStudentId) return null;
    return query(collection(db, 'grades'), where('studentId', '==', activeStudentId));
  }, [db, activeStudentId]);

  const { data: grades, loading: gradesLoading } = useCollection<any>(gradesQuery);

  const studentRef = useMemoFirebase(() => {
    if (!db || !activeStudentId) return null;
    return doc(db, 'students', activeStudentId);
  }, [db, activeStudentId]);
  const { data: student } = useDoc<Student>(studentRef);

  if (userLoading || profileLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  if (!profile) return null;

  return (
    <DashboardLayout user={profile as User}>
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-bold text-primary">Academic Records</h1>
            <p className="text-muted-foreground">Comprehensive view of performance and progress {student ? `for ${student.name}` : ''}.</p>
          </div>
          {profile?.role === 'PARENT' && (profile.studentIds?.length || 0) > 1 && (
            <select 
              className="h-9 px-3 border rounded-md text-sm bg-background"
              onChange={(e) => setActiveStudentId(e.target.value)}
              value={activeStudentId || ''}
            >
              {profile.studentIds?.map(id => <option key={id} value={id}>Child ID: {id}</option>)}
            </select>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <GraduationCap className="text-primary" size={20} />
                Subject Grades
              </CardTitle>
              <CardDescription>Academic year summary</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {gradesLoading ? (
                <div className="flex justify-center py-10"><Loader2 className="animate-spin text-primary" /></div>
              ) : grades && grades.length > 0 ? (
                grades.map((grade, i) => (
                  <div key={i} className="p-4 rounded-lg border border-border hover:bg-muted/10 transition-colors">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-semibold">{grade.subject}</span>
                      <Badge className="bg-primary text-white">{grade.grade}%</Badge>
                    </div>
                    {grade.comments && <p className="text-xs text-muted-foreground italic">"{grade.comments}"</p>}
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground/40">
                  <BookOpen size={48} className="mb-2" />
                  <p className="text-sm italic">No grades recorded for this student yet.</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Stats & Insight</CardTitle>
              <CardDescription>Performance analytics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-4 rounded-lg bg-muted/30">
                  <span className="text-sm font-medium">Average Score</span>
                  <span className="font-bold text-primary">
                    {grades && grades.length > 0 
                      ? (grades.reduce((acc: number, curr: any) => acc + curr.grade, 0) / grades.length).toFixed(1) + '%'
                      : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between items-center p-4 rounded-lg bg-muted/30">
                  <span className="text-sm font-medium">Rank in Class</span>
                  <span className="font-bold">Evaluating...</span>
                </div>
                <div className="flex justify-between items-center p-4 rounded-lg bg-muted/30">
                  <span className="text-sm font-medium">Grade Point Avg</span>
                  <span className="font-bold text-green-600">3.8</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
