"use client"

import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { currentUser, MOCK_STUDENTS } from '@/lib/mock-data';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { GraduationCap, Sparkles, BookOpen, AlertCircle } from 'lucide-react';
import { generateStudentProgressSummary, StudentProgressSummaryOutput } from '@/ai/flows/student-progress-summary-flow';

export default function AcademicsPage() {
  const [aiReport, setAiReport] = useState<StudentProgressSummaryOutput | null>(null);
  const [loading, setLoading] = useState(false);

  const student = MOCK_STUDENTS[0];

  const handleGenerateAI = async () => {
    setLoading(true);
    try {
      // Simulate real flow call
      const result = await generateStudentProgressSummary({
        studentName: student.name,
        attendanceRecords: student.attendance,
        gradeRecords: student.grades
      });
      setAiReport(result);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout user={currentUser}>
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-primary">Academic Records</h1>
          <p className="text-muted-foreground">Comprehensive view of performance and progress.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-none shadow-sm">
            <CardHeader>
              <CardTitle>Subject Grades</CardTitle>
              <CardDescription>Academic year 2023-24</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {student.grades.map((grade, i) => (
                <div key={i} className="p-4 rounded-lg border border-border">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-semibold">{grade.subject}</span>
                    <Badge className="bg-accent text-white">{grade.grade}%</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground italic">"{grade.comments}"</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm bg-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles size={20} className="text-accent" />
                AI Insight Report
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Our AI analyzes attendance patterns and academic performance to provide a personalized summary for growth.
              </p>
              {!aiReport ? (
                <Button 
                  className="w-full h-11 font-bold shadow-lg shadow-primary/20" 
                  onClick={handleGenerateAI}
                  disabled={loading}
                >
                  {loading ? "Analyzing Data..." : "Generate AI Summary"}
                </Button>
              ) : (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
                  <div className="p-4 rounded-lg bg-white border border-border">
                    <h4 className="font-bold text-primary text-sm mb-2">Summary</h4>
                    <p className="text-sm leading-relaxed">{aiReport.summary}</p>
                  </div>
                  
                  <div className="space-y-3">
                    <h4 className="font-bold text-primary text-sm">Key Strengths</h4>
                    <ul className="space-y-2">
                      {aiReport.strengths.map((s, i) => (
                        <li key={i} className="flex gap-2 text-xs items-start">
                          <div className="mt-1 w-1.5 h-1.5 rounded-full bg-green-500 shrink-0"></div>
                          {s}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-bold text-primary text-sm">Areas for Improvement</h4>
                    <ul className="space-y-2">
                      {aiReport.areasForImprovement.map((a, i) => (
                        <li key={i} className="flex gap-2 text-xs items-start">
                          <div className="mt-1 w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></div>
                          {a}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Button variant="outline" className="w-full text-xs" onClick={() => setAiReport(null)}>
                    Clear and Regenerate
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}