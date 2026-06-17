
'use client';

import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Plus, MoreVertical, Edit2, Trash2, Mail, Phone, User as UserIcon, Loader2, AlertTriangle } from 'lucide-react';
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

  const { data: parents, loading } = useCollection<Parent>(parentsQuery);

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
      setFormData({
        name: '',
        email: '',
        phone: '',
        studentIds: [],
      });
    }
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (!db || !isAdmin) return;
    if (!formData.name || !formData.email) {
      toast({ variant: "destructive", title: "Missing fields", description: "Name and Email are required." });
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
        toast({ title: editingParent ? "Parent Updated" : "Parent Added", description: `${formData.name}'s record has been saved.` });
        setIsDialogOpen(false);
      })
      .catch(async (err) => {
        const permissionError = new FirestorePermissionError({
          path: docRef.path,
          operation: editingParent ? 'update' : 'create',
          requestResourceData: payload,
        });
        errorEmitter.emit('permission-error', permissionError);
      })
      .finally(() => setSaving(false));
  };

  const handleDelete = (id: string) => {
    if (!db || !isAdmin) return;
    if (!confirm("Are you sure you want to delete this parent record?")) return;
    const docRef = doc(db, 'parents', id);
    deleteDoc(docRef)
      .then(() => {
        toast({ title: "Parent Deleted" });
      })
      .catch(async (err) => {
        const permissionError = new FirestorePermissionError({
          path: docRef.path,
          operation: 'delete',
        });
        errorEmitter.emit('permission-error', permissionError);
      });
  };

  if (authLoading || profileLoading) return <div className="flex items-center justify-center h-screen"><Loader2 className="animate-spin" /></div>;

  if (!isAdmin) {
    return (
      <DashboardLayout user={profileData as User || { role: 'STUDENT' }}>
        <Alert variant="destructive" className="max-w-2xl mx-auto mt-10">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Administrative Access Only</AlertTitle>
          <AlertDescription>
            You do not have permission to manage parent records.
          </AlertDescription>
        </Alert>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout user={profileData as User}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary">Parent Management</h1>
            <p className="text-muted-foreground">Manage parent contacts and child links.</p>
          </div>
          <Button className="gap-2 font-semibold" onClick={() => handleOpenDialog()}>
            <Plus size={18} />
            Add New Parent
          </Button>
        </div>

        <Card className="border-none shadow-sm">
          <div className="p-6 border-b border-border/50">
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input 
                placeholder="Search parents..." 
                className="pl-10 h-10" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <CardContent className="p-6">
            {loading ? (
              <div className="flex justify-center p-8 text-muted-foreground flex-col items-center gap-2">
                <Loader2 className="animate-spin" />
                <span>Loading Parents...</span>
              </div>
            ) : filteredParents.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredParents.map((parent) => (
                  <Card key={parent.id} className="border border-border/50 hover:shadow-md transition-all">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex gap-4">
                          <Avatar className="w-12 h-12 border-2 border-primary/10">
                            <AvatarFallback><UserIcon size={20} /></AvatarFallback>
                          </Avatar>
                          <div>
                            <h3 className="font-bold text-foreground">{parent.name}</h3>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                              <Mail size={12} /> {parent.email}
                            </div>
                            {parent.phone && (
                              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                                <Phone size={12} /> {parent.phone}
                              </div>
                            )}
                          </div>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreVertical size={16} />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem className="gap-2" onClick={() => handleOpenDialog(parent)}><Edit2 size={14} /> Edit</DropdownMenuItem>
                            <DropdownMenuItem className="gap-2 text-destructive" onClick={() => handleDelete(parent.id)}><Trash2 size={14} /> Delete Record</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      <div className="mt-4 pt-4 border-t border-border">
                        <p className="text-[10px] text-muted-foreground uppercase font-bold">Linked Students</p>
                        <p className="text-xs mt-1">{parent.studentIds?.length || 0} students linked</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                 {searchTerm ? "No parents found matching your search." : "No parent records found."}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{editingParent ? 'Edit Parent Profile' : 'Register New Parent'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Full Name</Label>
              <Input id="name" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email">Email Address</Label>
              <Input id="email" type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input id="phone" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="animate-spin" size={16} /> : null}
              Save Parent
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
