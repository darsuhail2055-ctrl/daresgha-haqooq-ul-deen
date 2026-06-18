
'use client';

import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useCollection, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Megaphone, Plus, Calendar, User, Search, Loader2, Trash2, AlertCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { collection, query, orderBy, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { Notice, User as UserType } from '@/lib/types';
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

  const { data: notices, loading: loadingNotices } = useCollection<Notice>(noticesQuery);

  const filteredNotices = (notices || []).filter(n => 
    n.title?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    n.content?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSaveNotice = () => {
    if (!db || !isAdmin) return;
    if (!formData.title || !formData.content) {
      toast({ variant: "destructive", title: "Validation Required", description: "Please provide a title and content for the notice." });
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
        toast({ title: "Announcement Published", description: "The notice is now active and visible to your audience." });
        setIsDialogOpen(false);
        setFormData({ title: '', content: '', audience: 'ALL' });
      })
      .catch(async (err) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: 'create',
          requestResourceData: data,
        }));
      })
      .finally(() => setSaving(false));
  };

  const handleDeleteNotice = (noticeId: string) => {
    if (!db || !isAdmin) return;
    if (!confirm("Permanently delete this announcement? This action cannot be reversed.")) return;

    const docRef = doc(db, 'notices', noticeId);
    deleteDoc(docRef)
      .then(() => {
        toast({ title: "Notice Removed" });
      })
      .catch(async (err) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: 'delete',
        }));
      });
  };

  if (!user) return null;
  const displayUser = profileData as UserType || { role: 'STUDENT' };

  return (
    <DashboardLayout user={displayUser}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-primary tracking-tight">Notice Board</h1>
            <p className="text-muted-foreground">Official school communication and announcements.</p>
          </div>
          {isAdmin && (
            <Button className="gap-2 font-bold shadow-md hover:shadow-lg transition-all" onClick={() => setIsDialogOpen(true)}>
              <Plus size={18} />
              Publish Announcement
            </Button>
          )}
        </div>

        <div className="max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <Input 
              placeholder="Search by keyword..." 
              className="pl-10 h-10 border-primary/20 focus-visible:ring-primary/50" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5">
          {loadingNotices ? (
            <div className="text-center py-20 flex flex-col items-center gap-4">
              <Loader2 className="animate-spin text-primary" size={32} />
              <p className="text-sm font-medium text-muted-foreground italic">Fetching announcements...</p>
            </div>
          ) : filteredNotices.length > 0 ? (
            filteredNotices.map((notice) => (
              <Card key={notice.id} className="border-none shadow-sm hover:shadow-md transition-all group relative overflow-hidden">
                <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-primary/40"></div>
                <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                  <div className="space-y-1 pr-12">
                    <CardTitle className="text-xl text-primary flex items-center gap-2">
                      <Megaphone size={20} className="text-accent" />
                      {notice.title}
                    </CardTitle>
                    <div className="flex items-center gap-4 text-[10px] text-muted-foreground uppercase font-black tracking-widest">
                      <span className="flex items-center gap-1.5"><Calendar size={12} className="text-primary/60" /> {notice.date}</span>
                      <span className="flex items-center gap-1.5"><User size={12} className="text-primary/60" /> Admin Office</span>
                    </div>
                  </div>
                  <Badge variant="outline" className="capitalize text-[10px] border-primary/20 text-primary bg-primary/5">
                    {Array.isArray(notice.audience) ? notice.audience.join(', ') : notice.audience}
                  </Badge>
                  
                  {isAdmin && (
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10 rounded-full"
                      onClick={() => handleDeleteNotice(notice.id)}
                    >
                      <Trash2 size={18} />
                    </Button>
                  )}
                </CardHeader>
                <CardContent>
                  <p className="text-foreground/90 leading-relaxed text-sm whitespace-pre-wrap">
                    {notice.content}
                  </p>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="text-center py-20 bg-muted/20 rounded-xl border-2 border-dashed border-border/50 flex flex-col items-center">
              <AlertCircle className="text-muted-foreground/30 mb-4" size={56} />
              <h3 className="font-bold text-lg text-muted-foreground">Notice Board Empty</h3>
              <p className="text-muted-foreground text-sm max-w-xs mx-auto">
                {searchTerm ? "No announcements match your current search criteria." : "There are currently no active announcements on the board."}
              </p>
            </div>
          )}
        </div>
      </div>

      {isAdmin && (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-[550px]">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold tracking-tight">Publish New Notice</DialogTitle>
            </DialogHeader>
            <div className="grid gap-6 py-4">
              <div className="grid gap-2">
                <Label htmlFor="n-title" className="font-bold">Subject / Title</Label>
                <Input id="n-title" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} placeholder="e.g. Upcoming Semester Break" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="n-content" className="font-bold">Announcement Details</Label>
                <Textarea id="n-content" value={formData.content} onChange={(e) => setFormData({...formData, content: e.target.value})} placeholder="Provide the full details of the notice here..." className="min-h-[180px] leading-relaxed" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="n-audience" className="font-bold">Target Audience Visibility</Label>
                <select 
                  id="n-audience" 
                  className="flex h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:ring-2 focus-visible:ring-primary/50 shadow-sm"
                  value={formData.audience as string}
                  onChange={(e) => setFormData({...formData, audience: e.target.value as any})}
                >
                  <option value="ALL">Broad Broadcast (Everyone)</option>
                  <option value="STUDENT">Students Only</option>
                  <option value="PARENT">Parents Only</option>
                  <option value="TEACHER">Staff & Teachers Only</option>
                </select>
                <p className="text-[10px] text-muted-foreground italic">This announcement will only be visible to the selected group on their dashboards.</p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={saving}>Discard Draft</Button>
              <Button onClick={handleSaveNotice} disabled={saving} className="font-bold min-w-[150px]">
                {saving ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
                Publish Announcement
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </DashboardLayout>
  );
}
