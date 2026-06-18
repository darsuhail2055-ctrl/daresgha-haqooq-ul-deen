
'use client';

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Calendar, Clock, Loader2 } from 'lucide-react';
import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { collection, query, orderBy, limit, doc } from 'firebase/firestore';
import { User, Homework } from '@/lib/types';

export default function HomeworkPage() {
  const { user, loading: userLoading } = useUser();
  const db = useFirestore();

  const profileRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);
  const { data: profile, loading: profileLoading } = useDoc<User>(profileRef);

  const homeworkQuery = useMemoFirebase(() => {
    if (!db || !profile) return null;
    // Admins/Teachers see all, Parents/Students filtered by class if possible
    // For MVP, we list recent homework
    return query(collection(db, 'homework'), orderBy('dueDate', 'asc'), limit(10));
  }, [db, profile?.id]);

  const { data: homeworks, loading: homeworkLoading } = useCollection<Homework>(homeworkQuery);

  if (userLoading || profileLoading) {
    return <div className="flex items-center justify-center h-screen"><Loader2 className="animate-spin" /></div>;
  }

  if (!profile) return null;

  return (
    <DashboardLayout user={profile as User}>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-primary">Homework & Assignments</h1>
          <p className="text-muted-foreground">Track pending tasks and approaching deadlines.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {homeworkLoading ? (
            <div className="col-span-full py-20 flex justify-center"><Loader2 className="animate-spin text-primary" /></div>
          ) : homeworks && homeworks.length > 0 ? (
            homeworks.map((item) => (
              <Card key={item.id} className="border-none shadow-sm border-l-4 border-l-accent overflow-hidden hover:shadow-md transition-all">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg text-primary">{item.subject}</CardTitle>
                      <CardDescription>{item.className}</CardDescription>
                    </div>
                    <Badge variant="outline" className="text-accent border-accent bg-accent/5">Assigned</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-foreground leading-relaxed">{item.description}</p>
                  <div className="flex items-center gap-4 pt-4 border-t border-border">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar size={14} className="text-accent" />
                      Due: <span className="font-bold">{item.dueDate}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock size={14} className="text-accent" />
                      11:59 PM
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="col-span-full py-24 text-center bg-muted/20 rounded-xl border border-dashed border-border/50">
              <BookOpen size={64} className="mx-auto mb-4 opacity-10 text-primary" />
              <h3 className="font-bold text-lg text-muted-foreground">Clean Slate</h3>
              <p className="text-muted-foreground text-sm">No homework assignments found at this time.</p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
