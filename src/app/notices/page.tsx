
"use client"

import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useCollection, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Megaphone, Plus, Calendar, User, Search, Loader2, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { collection, query, orderBy, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { Notice, User as UserType } from '@/lib/types';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export default function NoticesPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<Partial<Notice>>({
    title: '',
    content: '',
    audience: 'ALL'
  });

  const profileDocRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);
  const { data: profileData } = useDoc<any>(profileDocRef);

  const isAdmin = profileData?.role === 'PRIMARY_ADMIN' || profileData?.role === 'SUB_ADMIN';

  const noticesQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(collection(db, 'notices'), orderBy('date', 'desc'));
  }, [db, user]);

  const { data: notices, loading } = useCollection<Notice>(noticesQuery);

  const filteredNotices = (notices || []).filter(n => 
    n.title?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    n.content?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSaveNotice = () => {
    if (!db || !isAdmin) return;
    if (!formData.title || !formData.content) {
      toast({ variant: "destructive", title: "Validation Error", description: "Title and content are required." });
      return;
    }

    setSaving(true);
    const noticeId = `n_${Date.now()}`;
    const docRef = doc(db, 'notices', noticeId);
    const data = {
      ...formData,
      id: noticeId,
      date: format(new Date(), 'yyyy-MM-dd')
    } as Notice;

    setDoc(docRef, data)
      .then(() => {
        toast({ title: "Notice Posted", description: "The announcement is now visible to all users." });
        setIsDialogOpen(false);
        setFormData({ title: '', content: '', audience: 'ALL' });
      })
      .catch(async (err) => {
        const permissionError = new FirestorePermissionError({
          path: docRef.path,
          operation: 'create',
          requestResourceData: data,
        });
        errorEmitter.emit('permission-error', permissionError);
      })
      .finally(() => setSaving(false));
  };

  const handleDeleteNotice = (noticeId: string) => {
    if (!db || !isAdmin) return;
    if (!confirm("Are you sure you want to delete this announcement?")) return;

    const docRef = doc(db, 'notices', noticeId);
    deleteDoc(docRef)
      .then(() => {
        toast({ title: "Notice Deleted" });
      })
      .catch(async (err) => {
        const permissionError = new FirestorePermissionError({
          path: docRef.path,
          operation: 'delete',
        });
        errorEmitter.emit('permission-error', permissionError);
      });
  };

  if (!user) return null;
  const displayUser = profileData as UserType || { role: 'STUDENT' };

  return (
    <DashboardLayout user={displayUser}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary">Notice Board</h1>
            <p className="text-muted-foreground">School-wide announcements and updates.</p>
          </div>
          {isAdmin && (
            <Button className="gap-2 font-semibold" onClick={() => setIsDialogOpen(true)}>
              <Plus size={18} />
              Post New Notice
            </Button>
          )}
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
          {loading ? (
            <div className="text-center py-12 text-muted-foreground flex flex-col items-center gap-2">
              <Loader2 className="animate-spin" />
              <span>Loading notices...</span>
            </div>
          ) : filteredNotices.length > 0 ? (
            filteredNotices.map((notice) => (
              <Card key={notice.id} className="border-none shadow-sm hover:shadow-md transition-all group relative">
                <CardHeader className="flex flex-row items-start justify-between space-y-0">
                  <div className="space-y-1 pr-12">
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
                  
                  {isAdmin && (
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleDeleteNotice(notice.id)}
                    >
                      <Trash2 size={18} />
                    </Button>
                  )}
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
              {searchTerm ? "No notices found matching your search." : "The notice board is currently empty."}
            </Card>
          )}
        </div>
      </div>

      {isAdmin && (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Post New Notice</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="title">Notice Title</Label>
                <Input id="title" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} placeholder="e.g. Annual Sports Day" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="content">Announcement Content</Label>
                <Textarea id="content" value={formData.content} onChange={(e) => setFormData({...formData, content: e.target.value})} placeholder="Describe the announcement..." className="min-h-[150px]" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="audience">Target Audience</Label>
                <select 
                  id="audience" 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                  value={formData.audience as string}
                  onChange={(e) => setFormData({...formData, audience: e.target.value as any})}
                >
                  <option value="ALL">Everyone</option>
                  <option value="STUDENT">Students Only</option>
                  <option value="PARENT">Parents Only</option>
                  <option value="TEACHER">Teachers Only</option>
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={saving}>Cancel</Button>
              <Button onClick={handleSaveNotice} disabled={saving}>
                {saving ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
                Post Announcement
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </DashboardLayout>
  );
}
