
'use client';

import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Plus, MoreVertical, Edit2, Trash2, Mail, Phone, User as UserIcon, Loader2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { collection, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { Parent, User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function ParentsPage() {
  const { user, loading: authLoading } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingParent, setEditingParent] = useState<Parent | null>(null);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState<Partial<Parent>>({
    name: '',
    email: '',
    phone: '',
    studentIds: [],
  });

  const profileDocRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);
  const { data: profileData, loading: profileLoading } = useDoc<User>(profileDocRef);

  const isAdmin = profileData?.role === 'PRIMARY_ADMIN' || profileData?.role === 'SUB_ADMIN';

  const parentsQuery = useMemoFirebase(() => {
    if (!db || !isAdmin) return null;
    return collection(db, 'parents');
  }, [db, isAdmin]);

  const { data: parents, loading: loadingParents } = useCollection<Parent>(parentsQuery);

  const filteredParents = (parents || []).filter(p => 
    p.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleOpenDialog = (parent?: Parent) => {
    if (!isAdmin) return;
    if (parent) {
      setEditingParent(parent);
      setFormData(parent);
    } else {
      setEditingParent(null);
      setFormData({ name: '', email: '', phone: '', studentIds: [] });
    }
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (!db || !isAdmin) return;
    if (!formData.name || !formData.email) {
      toast({ variant: "destructive", title: "Validation Error", description: "Name and Email are required." });
      return;
    }

    setSaving(true);
    const parentId = editingParent?.id || `p_${Date.now()}`;
    const docRef = doc(db, 'parents', parentId);
    
    const payload = {
      ...formData,
      id: parentId,
      studentIds: formData.studentIds || [],
    } as Parent;

    setDoc(docRef, payload, { merge: true })
      .then(() => {
        toast({ title: editingParent ? "Parent Updated" : "Parent Registered", description: `${formData.name} is now in the system.` });
        setIsDialogOpen(false);
      })
      .catch(async (err) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: editingParent ? 'update' : 'create',
          requestResourceData: payload,
        }));
      })
      .finally(() => setSaving(false));
  };

  const handleDelete = (id: string) => {
    if (!db || !isAdmin) return;
    if (!confirm("Remove this parent record? Links to students will be broken.")) return;
    
    const docRef = doc(db, 'parents', id);
    deleteDoc(docRef)
      .then(() => {
        toast({ title: "Parent Record Removed" });
      })
      .catch(async (err) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: docRef.path,
          operation: 'delete',
        }));
      });
  };

  if (authLoading || profileLoading) return <div className="flex items-center justify-center h-screen"><Loader2 className="animate-spin text-primary" /></div>;

  if (!isAdmin) {
    return (
      <DashboardLayout user={profileData as User || { role: 'STUDENT' }}>
        <div className="max-w-2xl mx-auto mt-12 text-center space-y-4">
          <div className="w-16 h-16 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mx-auto">
            <AlertTriangle size={32} />
          </div>
          <h2 className="text-2xl font-bold">Access Restricted</h2>
          <p className="text-muted-foreground">Only system administrators can manage parent registry records.</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout user={profileData as User}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-primary tracking-tight">Parent Management</h1>
            <p className="text-muted-foreground">Oversee parent profiles and verified family links.</p>
          </div>
          <Button className="font-bold shadow-md hover:shadow-lg transition-all" onClick={() => handleOpenDialog()}>
            <Plus size={18} className="mr-2" /> Register New Parent
          </Button>
        </div>

        <Card className="border-none shadow-sm">
          <div className="p-6 border-b border-border/50">
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input 
                placeholder="Search name or email..." 
                className="pl-10 h-10 border-primary/20 focus-visible:ring-primary/50" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <CardContent className="p-6">
            {loadingParents ? (
              <div className="flex justify-center p-12"><Loader2 className="animate-spin text-primary" /></div>
            ) : filteredParents.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredParents.map((parent) => (
                  <Card key={parent.id} className="border border-border/50 hover:border-primary/40 group transition-all">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between">
                        <div className="flex gap-4">
                          <Avatar className="w-12 h-12 border border-primary/10 shadow-sm">
                            <AvatarFallback className="bg-primary/5 text-primary"><UserIcon size={24} /></AvatarFallback>
                          </Avatar>
                          <div className="space-y-1">
                            <h3 className="font-bold text-foreground leading-none">{parent.name}</h3>
                            <div className="flex flex-col gap-1 mt-2">
                              <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                <Mail size={12} className="text-primary/60" /> {parent.email}
                              </span>
                              {parent.phone && (
                                <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                  <Phone size={12} className="text-primary/60" /> {parent.phone}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full opacity-50 group-hover:opacity-100 transition-opacity">
                              <MoreVertical size={16} />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem className="gap-2" onClick={() => handleOpenDialog(parent)}><Edit2 size={14} /> Update Info</DropdownMenuItem>
                            <DropdownMenuItem className="gap-2 text-destructive font-semibold" onClick={() => handleDelete(parent.id)}><Trash2 size={14} /> Delete Record</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      <div className="mt-4 pt-4 border-t border-border/50 flex items-center justify-between">
                        <div className="flex flex-col">
                          <span className="text-[9px] text-muted-foreground font-black uppercase tracking-tighter">Verified Linkage</span>
                          <span className="text-xs font-bold text-primary">{parent.studentIds?.length || 0} Children</span>
                        </div>
                        {parent.studentIds && parent.studentIds.length > 0 && (
                          <ShieldCheck size={16} className="text-green-600" />
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-16 text-muted-foreground">
                 {searchTerm ? "No match found for your search." : "No registered parent records found in the system."}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">{editingParent ? 'Update Parent Profile' : 'Register New Parent'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-5 py-4">
            <div className="grid gap-2">
              <Label htmlFor="p-name">Full Legal Name</Label>
              <Input id="p-name" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder="e.g. Robert Johnson" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="p-email">Primary Email Address</Label>
              <Input id="p-email" type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} placeholder="robert@example.com" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="p-phone">Contact Phone Number</Label>
              <Input id="p-phone" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} placeholder="+1 (555) 000-0000" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving} className="font-bold min-w-[120px]">
              {saving ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
              {editingParent ? 'Update Record' : 'Save Record'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
