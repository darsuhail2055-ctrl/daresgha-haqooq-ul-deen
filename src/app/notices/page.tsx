
'use client';

import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useCollection, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Megaphone, Plus, Calendar, User, Search, Loader2, Trash2, AlertCircle, Users, ShieldAlert } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { collection, query, orderBy, doc, setDoc, deleteDoc, where } from 'firebase/firestore';
import { Notice, User as UserType, Role } from '@/lib/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
  const { data: profileData } = useDoc<UserType>(profileDocRef);

  const isAdmin = profileData?.role === 'PRIMARY_ADMIN' || profileData?.role === 'SUB_ADMIN';

  const noticesQuery = useMemoFirebase(() => {
    if (!db || !user || !profileData) return null;
    const ref = collection(db, 'notices');
    
    // Admins see everything. Others see ALL + their specific role
    if (isAdmin) {
      return query(ref, orderBy('date', 'desc'));
    }
    
    // For non-admins, we'll fetch all and filter in-memory for the MVP to avoid complex array-contains queries
    // or if the rules allow, we can do a simple query
    return query(ref, orderBy('date', 'desc'));
  }, [db, user, profileData?.role, isAdmin]);

  const { data: notices, loading: loadingNotices } = useCollection<Notice>(noticesQuery);

  const filteredNotices = (notices || []).filter(n => {
    const matchesSearch = n.title?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          n.content?.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (!matchesSearch) return false;
    if (isAdmin) return true;

    // Filter by audience for non-admins
    if (n.audience === 'ALL') return true;
    if (Array.isArray(n.audience)) {
      return n.audience.includes(profileData?.role as Role);
    }
    return n.audience === profileData?.role;
  });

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
        toast({ title: "Notification Sent", description: "The announcement has been published to the selected audience." });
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
  const displayUser = profileData || { role: 'STUDENT', name: 'Institutional User' } as UserType;

  return (
    <DashboardLayout user={displayUser}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-primary tracking-tight">Notification Center</h1>
            <p className="text-muted-foreground">Official school communication and broadcast history.</p>
          </div>
          {isAdmin && (
            <Button className="gap-2 font-bold shadow-md hover:shadow-lg transition-all" onClick={() => setIsDialogOpen(true)}>
              <Plus size={18} />
              Send Notification
            </Button>
          )}
        </div>

        <div className="max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <Input 
              placeholder="Search announcements..." 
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
              <p className="text-sm font-medium text-muted-foreground italic">Fetching history...</p>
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
                      <span className="flex items-center gap-1.5"><User size={12} className="text-primary/60" /> Institutional Admin</span>
                    </div>
                  </div>
                  <Badge variant="outline" className="capitalize text-[10px] border-primary/20 text-primary bg-primary/5">
                    {notice.audience === 'ALL' ? 'Broadcast' : Array.isArray(notice.audience) ? notice.audience.join(', ') : notice.audience}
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
              <h3 className="font-bold text-lg text-muted-foreground">No Notifications</h3>
              <p className="text-muted-foreground text-sm max-w-xs mx-auto">
                {searchTerm ? "No match found." : "There are currently no active announcements."}
              </p>
            </div>
          )}
        </div>
      </div>

      {isAdmin && (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-[550px]">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold tracking-tight">Create Notification</DialogTitle>
            </DialogHeader>
            <div className="grid gap-6 py-4">
              <div className="grid gap-2">
                <Label htmlFor="n-title" className="font-bold">Title</Label>
                <Input id="n-title" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} placeholder="e.g. Campus Closure" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="n-content" className="font-bold">Message Body</Label>
                <Textarea id="n-content" value={formData.content} onChange={(e) => setFormData({...formData, content: e.target.value})} placeholder="Enter the announcement details..." className="min-h-[150px]" />
              </div>
              <div className="grid gap-2">
                <Label className="font-bold">Recipient Group</Label>
                <Select value={formData.audience as string} onValueChange={(v) => setFormData({...formData, audience: v as any})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select target audience" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Institutional Users</SelectItem>
                    <SelectItem value="STUDENT">Students Only</SelectItem>
                    <SelectItem value="PARENT">Parents Only</SelectItem>
                    <SelectItem value="TEACHER">Teaching Staff</SelectItem>
                    <SelectItem value="SUB_ADMIN">Administration Staff</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={saving}>Cancel</Button>
              <Button onClick={handleSaveNotice} disabled={saving} className="font-bold min-w-[120px]">
                {saving ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
                Send Now
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </DashboardLayout>
  );
}
