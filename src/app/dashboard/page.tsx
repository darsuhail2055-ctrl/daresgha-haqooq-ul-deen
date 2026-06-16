"use client"

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { currentUser, MOCK_STUDENTS, MOCK_NOTICES, MOCK_HOMEWORK } from '@/lib/mock-data';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { GraduationCap, Users, Calendar, ClipboardCheck, ArrowRight, MessageSquare, BookOpen, Clock } from 'lucide-react';
import Link from 'next/link';

export default function Dashboard() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const role = currentUser.role;

  return (
    <DashboardLayout user={currentUser}>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-primary">Welcome back, {currentUser.name.split(' ')[0]}!</h1>
          <p className="text-muted-foreground mt-1">Here is what is happening in ScholarLite today.</p>
        </div>

        {/* Top Stats - Role Dependent */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {role === 'ADMIN' && (
            <>
              <StatCard title="Total Students" value="102" icon={<Users className="text-primary" />} trend="+2 this month" />
              <StatCard title="Average Attendance" value="94.2%" icon={<ClipboardCheck className="text-accent" />} trend="Stable" />
              <StatCard title="Total Staff" value="12" icon={<GraduationCap className="text-primary" />} trend="All present" />
              <StatCard title="Classes" value="8" icon={<Calendar className="text-accent" />} trend="Active" />
            </>
          )}
          {(role === 'STUDENT' || role === 'PARENT') && (
            <>
              <StatCard title="Attendance" value="92%" icon={<ClipboardCheck className="text-primary" />} trend="High" />
              <StatCard title="Home Assignments" value="3 Pending" icon={<BookOpen className="text-accent" />} trend="Due this week" />
              <StatCard title="Upcoming Exams" value="2" icon={<Calendar className="text-primary" />} trend="Starting Oct 15" />
              <StatCard title="Recent Grade" value="A-" icon={<GraduationCap className="text-accent" />} trend="Mathematics" />
            </>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-8">
            {/* Notices Section */}
            <Card className="border-none shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg">Recent Notices</CardTitle>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/notices" className="flex items-center gap-2">View all <ArrowRight size={14} /></Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {MOCK_NOTICES.map((notice) => (
                  <div key={notice.id} className="p-4 rounded-lg bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold text-primary">{notice.title}</h3>
                      <Badge variant="secondary" className="text-[10px]">{notice.date}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">{notice.content}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Role specific content area */}
            {role === 'ADMIN' ? (
              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Recent Activity Logs</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {MOCK_STUDENTS[0].entryExitLogs.map((log, i) => (
                      <div key={i} className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-primary">
                          <Clock size={20} />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">{MOCK_STUDENTS[0].name} entered school</p>
                          <p className="text-xs text-muted-foreground">{log.date} at {log.entryTime}</p>
                        </div>
                        <Badge variant="outline" className="text-xs">Entry</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg">Upcoming Homework</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {MOCK_HOMEWORK.map((hw) => (
                    <div key={hw.id} className="flex items-center justify-between p-4 rounded-lg border border-border hover:border-primary/30 transition-all">
                      <div>
                        <p className="font-semibold">{hw.subject}</p>
                        <p className="text-sm text-muted-foreground">{hw.description}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-medium text-destructive">Due {hw.dueDate}</p>
                        <Button variant="link" size="sm" className="h-auto p-0 mt-1">Submit</Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar Column */}
          <div className="space-y-8">
            <Card className="border-none shadow-sm bg-primary text-primary-foreground">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <GraduationCap size={20} />
                  AI Progress Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm opacity-90 leading-relaxed">
                  Generate an AI-powered summary of {role === 'PARENT' ? "your child's" : "your"} performance this month.
                </p>
                <Button variant="secondary" className="w-full bg-white/20 hover:bg-white/30 border-none text-white font-medium">
                  Generate Report
                </Button>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">School Timetable</CardTitle>
                <CardDescription>Today's Schedule</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <ScheduleItem time="08:30" subject="Mathematics" room="Room 201" status="ongoing" />
                  <ScheduleItem time="09:30" subject="Science" room="Lab 1" />
                  <ScheduleItem time="10:30" subject="Recess" room="Cafeteria" variant="break" />
                  <ScheduleItem time="11:00" subject="History" room="Room 105" />
                </div>
                <Button variant="outline" className="w-full mt-2" size="sm">Full Timetable</Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

function StatCard({ title, value, icon, trend }: { title: string, value: string, icon: React.ReactNode, trend?: string }) {
  return (
    <Card className="border-none shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-2">
          <div className="p-2 bg-muted rounded-lg">{icon}</div>
          {trend && <span className="text-[10px] font-semibold text-accent">{trend}</span>}
        </div>
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">{title}</p>
          <p className="text-2xl font-bold text-foreground mt-1">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function ScheduleItem({ time, subject, room, status, variant }: { time: string, subject: string, room: string, status?: 'ongoing', variant?: 'break' }) {
  return (
    <div className={cn(
      "flex items-center gap-3 p-3 rounded-md border",
      status === 'ongoing' ? "border-primary bg-primary/5" : "border-border",
      variant === 'break' ? "bg-muted/50 opacity-60" : ""
    )}>
      <div className="text-xs font-bold text-muted-foreground w-10">{time}</div>
      <div className="flex-1">
        <p className="text-sm font-semibold">{subject}</p>
        <p className="text-[10px] text-muted-foreground uppercase">{room}</p>
      </div>
      {status === 'ongoing' && <Badge className="text-[9px] bg-primary animate-pulse">Live</Badge>}
    </div>
  );
}