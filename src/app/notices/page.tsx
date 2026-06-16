
"use client"

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Megaphone, Plus, Calendar, User, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { collection, query, orderBy } from 'firebase/firestore';
import { Notice, User as UserType } from '@/lib/types';
import { MOCK_NOTICES } from '@/lib/mock-data';
import { useState } from 'react';

export default function NoticesPage() {
  const { user } = useUser();
  const db = useFirestore();
  const [searchTerm, setSearchTerm] = useState('');

  const noticesQuery = useMemoFirebase(() => db ? query(collection(db, 'notices'), orderBy('date', 'desc')) : null, [db]);
  const { data: notices, loading } = useCollection<Notice>(noticesQuery);

  const displayNotices = notices || MOCK_NOTICES;
  const filteredNotices = displayNotices.filter(n => 
    n.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    n.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!user) return null;

  return (
    <DashboardLayout user={user as unknown as UserType}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary">Notice Board</h1>
            <p className="text-muted-foreground">Stay updated with the latest school announcements.</p>
          </div>
          <Button className="gap-2 font-semibold">
            <Plus size={18} />
            Post New Notice
          </Button>
        </div>

        <div className="max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <Input 
              placeholder="Search announcements..." 
              className="pl-10" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {loading && db ? (
            <div className="text-center py-12 text-muted-foreground">Loading notices...</div>
          ) : filteredNotices.length > 0 ? (
            filteredNotices.map((notice) => (
              <Card key={notice.id} className="border-none shadow-sm hover:shadow-md transition-all">
                <CardHeader className="flex flex-row items-start justify-between space-y-0">
                  <div className="space-y-1">
                    <CardTitle className="text-xl text-primary flex items-center gap-2">
                      <Megaphone size={20} className="text-accent" />
                      {notice.title}
                    </CardTitle>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><Calendar size={12} /> {notice.date}</span>
                      <span className="flex items-center gap-1"><User size={12} /> Admin</span>
                    </div>
                  </div>
                  <Badge variant="secondary" className="capitalize">
                    {Array.isArray(notice.audience) ? notice.audience.join(', ') : notice.audience}
                  </Badge>
                </CardHeader>
                <CardContent>
                  <p className="text-foreground leading-relaxed">
                    {notice.content}
                  </p>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card className="p-12 text-center text-muted-foreground border-dashed">
              No notices found matching your search.
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
