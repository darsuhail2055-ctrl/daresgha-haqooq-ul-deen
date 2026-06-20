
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
import { Notice, User as UserType, Role } from '@/lib/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function NoticesPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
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
    return query(collection(db, 'notices'), orderBy('date', 'desc'));
  }, [db, user, profileData?.role]);

  const { data: notices, loading: loadingNotices } = useCollection<Notice>(noticesQuery);

  const filteredNotices = (notices || []).filter(n => {
    const matchesSearch = n.title?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          n.content?.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (!matchesSearch) return false;
    if (isAdmin) return true;

    if (n.audience === 'ALL') return true;
    if (Array.isArray(n.audience)) {
      return n.audience.includes(profileData?.role as Role);
    }
    return n.audience === profileData?.role;
  });

  const handleSaveNotice = () => {
    if (!db || !isAdmin) return;
    if (!formData.title || !formData.content) {
      toast({ variant: "destructive", title: "Validation Required", description: "Please provide a title and content." });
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
        toast({ title: "Notification Sent", description: "Announcement published." });
        setIsDialogOpen(false);
        setFormData({ title: '', content: '', audience: 'ALL' });
      })
      .catch((err) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: 'create',
          requestResourceData: data,
        }));
      })
      .finally(() => setSaving(false));
  };

  const executeDelete = () => {
    if (!db || !deleteConfirmId || !isAdmin) return;

    const docRef = doc(db, 'notices', deleteConfirmId);
    deleteDoc(docRef)
      .then(() => {
        toast({ title: "Notice Removed" });
      })
      .catch((err) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: 'delete',
        }));
      })
      .finally(() => setDeleteConfirmId(null));
  };

  if (!user) return null;
  const displayUser = profileData || { role: 'STUDENT', name: 'Institutional User' } as UserType;

  return (
    <DashboardLayout user={displayUser}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight uppercase italic">Notification Center</h1>
            <p className="text-muted-foreground font-bold uppercase text-[10px] tracking-widest">Broadcast History & Management</p>
          </div>
          {isAdmin && (
            <Button className="gap-2 font-black uppercase tracking-widest bg-primary hover:bg-primary/90 rounded-2xl h-12 px-6" onClick={() => setIsDialogOpen(true)}>
              <Plus size={18} />
              New Broadcast
            </Button>
          )}
        </div>

        <div className="max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <Input 
              placeholder="Filter announcements..." 
              className="pl-10 h-12 bg-white/5 border-white/10 rounded-2xl focus-visible:ring-primary font-bold text-white" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5">
          {loadingNotices ? (
            <div className="text-center py-20 flex flex-col items-center gap-4">
              <Loader2 className="animate-spin text-primary" size={32} />
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">Syncing Communications...</p>
            </div>
          ) : filteredNotices.length > 0 ? (
            filteredNotices.map((notice) => (
              <Card key={notice.id} className="border-white/5 bg-zinc-950/40 shadow-xl rounded-3xl group relative overflow-hidden backdrop-blur-xl">
                <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-primary/40"></div>
                <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-4">
                  <div className="space-y-2 pr-12">
                    <CardTitle className="text-xl font-black text-white uppercase italic tracking-tight flex items-center gap-3">
                      <Megaphone size={20} className="text-primary" />
                      {notice.title}
                    </CardTitle>
                    <div className="flex items-center gap-4 text-[9px] text-muted-foreground uppercase font-black tracking-widest">
                      <span className="flex items-center gap-1.5"><Calendar size={12} className="text-primary/60" /> {notice.date}</span>
                      <span className="flex items-center gap-1.5"><User size={12} className="text-primary/60" /> System Admin</span>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-[9px] font-black uppercase tracking-widest border-primary/20 text-primary bg-primary/5 py-1 px-3 rounded-xl">
                    {notice.audience === 'ALL' ? 'Public' : 'Targeted'}
                  </Badge>
                  
                  {isAdmin && (
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity text-primary hover:text-white hover:bg-primary/20 rounded-xl"
                      onClick={() => setDeleteConfirmId(notice.id)}
                    >
                      <Trash2 size={18} />
                    </Button>
                  )}
                </CardHeader>
                <CardContent>
                  <p className="text-white/80 leading-relaxed text-sm whitespace-pre-wrap font-medium">
                    {notice.content}
                  </p>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="text-center py-24 bg-white/2 rounded-3xl border-2 border-dashed border-white/5 flex flex-col items-center gap-4">
              <Megaphone className="text-white/5" size={80} />
              <h3 className="font-black uppercase tracking-widest text-muted-foreground">Empty Airwaves</h3>
              <p className="text-[10px] font-bold text-muted-foreground/50 uppercase tracking-widest">No active communications found.</p>
            </div>
          )}
        </div>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="bg-zinc-950 border-white/10 rounded-3xl sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black text-white uppercase italic tracking-tighter">System Broadcast</DialogTitle>
          </DialogHeader>
          <div className="grid gap-6 py-6">
            <div className="grid gap-2">
              <Label htmlFor="n-title" className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Notice Title</Label>
              <Input id="n-title" value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} className="h-12 bg-white/5 border-white/10 rounded-xl font-bold text-white" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="n-content" className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Message Payload</Label>
              <Textarea id="n-content" value={formData.content} onChange={(e) => setFormData({...formData, content: e.target.value})} className="min-h-[150px] bg-white/5 border-white/10 rounded-xl font-bold text-white" />
            </div>
            <div className="grid gap-2">
              <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Audience Registry</Label>
              <Select value={formData.audience as string} onValueChange={(v) => setFormData({...formData, audience: v as any})}>
                <SelectTrigger className="h-12 bg-white/5 border-white/10 rounded-xl text-white font-bold">
                  <SelectValue placeholder="Target Audience" />
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 border-white/10 text-white">
                  <SelectItem value="ALL">All Institutional Users</SelectItem>
                  <SelectItem value="STUDENT">Student Registry</SelectItem>
                  <SelectItem value="PARENT">Parent Registry</SelectItem>
                  <SelectItem value="TEACHER">Teaching Staff</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsDialogOpen(false)} className="font-black uppercase tracking-widest text-[10px] text-white">Cancel</Button>
            <Button onClick={handleSaveNotice} disabled={saving} className="bg-primary hover:bg-primary/90 font-black uppercase tracking-widest px-8 rounded-xl">
              {saving ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
              Publish Now
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteConfirmId} onOpenChange={(open) => !open && setDeleteConfirmId(null)}>
        <AlertDialogContent className="bg-zinc-950 border-white/10 rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-black text-white uppercase italic">Purge Communication?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/60 font-bold">
              This will permanently remove the announcement from all institutional dashboards. This action is irreversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white/5 text-white border-none rounded-xl font-black uppercase text-[10px]">Keep Notice</AlertDialogCancel>
            <AlertDialogAction onClick={executeDelete} className="bg-primary hover:bg-primary/90 text-white rounded-xl font-black uppercase text-[10px]">Confirm Purge</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
