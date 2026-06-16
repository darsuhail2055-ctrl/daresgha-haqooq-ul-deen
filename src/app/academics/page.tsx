
"use client"

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { currentUser, MOCK_STUDENTS } from '@/lib/mock-data';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useUser } from '@/firebase';
import { User } from '@/lib/types';
import { Loader2, BookOpen } from 'lucide-react';

export default function AcademicsPage() {
  const { user, loading } = useUser();
  
  // Use first student for display in academics summary
  const student = MOCK_STUDENTS[0];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  return (
    <DashboardLayout user={user as unknown as User || currentUser}>
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-primary">Academic Records</h1>
          <p className="text-muted-foreground">Comprehensive view of performance and progress for {student.name}.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Subject Grades</CardTitle>
              <CardDescription>Academic year 2023-24</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {student.grades && student.grades.length > 0 ? (
                student.grades.map((grade, i) => (
                  <div key={i} className="p-4 rounded-lg border border-border">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-semibold">{grade.subject}</span>
                      <Badge className="bg-accent text-white">{grade.grade}%</Badge>
                    </div>
                    {grade.comments && <p className="text-xs text-muted-foreground italic">"{grade.comments}"</p>}
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground opacity-50">
                  <BookOpen size={40} className="mb-2" />
                  <p className="text-sm italic">No grades recorded yet.</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Attendance Summary</CardTitle>
              <CardDescription>Academic Year Pattern</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-4 rounded-lg bg-muted/30">
                  <span className="text-sm font-medium">Total Classes</span>
                  <span className="font-bold">180</span>
                </div>
                <div className="flex justify-between items-center p-4 rounded-lg bg-muted/30">
                  <span className="text-sm font-medium">Present Days</span>
                  <span className="font-bold text-green-600">165</span>
                </div>
                <div className="flex justify-between items-center p-4 rounded-lg bg-muted/30">
                  <span className="text-sm font-medium">Attendance Percentage</span>
                  <span className="font-bold text-primary">91.6%</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
