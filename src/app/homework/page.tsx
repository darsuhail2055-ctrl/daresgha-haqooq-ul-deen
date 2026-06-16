
"use client"

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Calendar, Book, Clock } from 'lucide-react';
import { MOCK_HOMEWORK } from '@/lib/mock-data';
import { User } from '@/lib/types';

export default function HomeworkPage() {
  const { user } = useUser();

  if (!user) return null;

  return (
    <DashboardLayout user={user as unknown as User}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-primary">Homework & Assignments</h1>
          <p className="text-muted-foreground">Track pending tasks and deadlines.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {MOCK_HOMEWORK.map((item) => (
            <Card key={item.id} className="border-none shadow-sm border-l-4 border-l-accent">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg text-primary">{item.subject}</CardTitle>
                    <CardDescription>{item.className}</CardDescription>
                  </div>
                  <Badge variant="outline" className="text-accent border-accent">Pending</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-foreground">{item.description}</p>
                <div className="flex items-center gap-4 pt-4 border-t border-border">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Calendar size={14} className="text-accent" />
                    Due: {item.dueDate}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock size={14} className="text-accent" />
                    Standard Time
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          
          {MOCK_HOMEWORK.length === 0 && (
            <div className="col-span-full py-12 text-center text-muted-foreground">
              <BookOpen size={48} className="mx-auto mb-4 opacity-20" />
              <p>No pending homework assignments found.</p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
