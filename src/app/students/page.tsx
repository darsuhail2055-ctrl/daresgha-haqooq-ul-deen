
'use client';

import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Plus, MoreVertical, Edit2, Trash2, UserCircle, Loader2 } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { collection, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { Student, User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import Link from 'next/link';

export default function StudentsPage() {
  const { user, loading: userLoading } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState<Partial<Student>>({
    name: '',
    email: '',
    rollNumber: '',
    className: '',
    section: '',
  });

  const profileDocRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);
  const { data: profileData } = useDoc<User>(profileDocRef);

  const studentsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return collection(db, 'students');
  }, [db, user]);

  const { data: students, loading: studentsLoading } = useCollection<Student>(studentsQuery);

  const isAdmin = profileData?.role === 'PRIMARY_ADMIN' || profileData?.role === 'SUB_ADMIN';
  const isPrimary = profileData?.role === 'PRIMARY_ADMIN';

  const handleOpenDialog = (student?: Student) => {
    if (!isAdmin) return;
    if (student) {
      setEditingStudent(student);
      setFormData(student);
    } else {
      setEditingStudent(null);
      setFormData({ name: '', email: '', rollNumber: '', className: '', section: '' });
    }
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (!db || !isAdmin) return;
    setSaving(true);
    const studentId = editingStudent?.id || `s_${Date.now()}`;
    const docRef = doc(db, 'students', studentId);
    const payload = { ...formData, id: studentId } as Student;

    setDoc(docRef, payload, { merge: true })
      .then(() => {
        toast({ title: "Success", description: "Student record saved." });
        setIsDialogOpen(false);
      })
      .catch(async (err) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({ path: docRef.path, operation: 'write', requestResourceData: payload }));
      })
      .finally(() => setSaving(false));
  };

  const handleDelete = (id: string) => {
    if (!db || !isPrimary) {
      toast({ variant: "destructive", title: "Denied", description: "Only Primary Admin can delete records." });
      return;
    }
    if (!confirm("Delete this student?")) return;
    deleteDoc(doc(db, 'students', id))
      .then(() => toast({ title: "Removed" }));
  };

  if (userLoading) return <div className="flex items-center justify-center h-screen"><Loader2 className="animate-spin" /></div>;

  return (
    <DashboardLayout user={profileData as User || { role: 'STUDENT' }}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold text-primary">Student Registry</h1>
          {isAdmin && <Button onClick={() => handleOpenDialog()}><Plus size={18} className="mr-2" /> Add Student</Button>}
        </div>

        <Card className="border-none shadow-sm">
          <CardHeader>
             <Input 
                placeholder="Search by name or roll number..." 
                className="max-w-sm" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
          </CardHeader>
          <CardContent>
            {studentsLoading ? <Loader2 className="animate-spin mx-auto" /> : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(students || []).filter(s => s.name?.toLowerCase().includes(searchTerm.toLowerCase())).map(student => (
                  <Card key={student.id} className="group hover:border-primary transition-colors">
                    <CardContent className="p-4 flex justify-between items-start">
                      <div className="flex gap-3">
                        <Avatar><AvatarFallback>{student.name[0]}</AvatarFallback></Avatar>
                        <div>
                          <p className="font-bold">{student.name}</p>
                          <p className="text-xs text-muted-foreground">Roll: {student.rollNumber}</p>
                          <Badge variant="secondary" className="mt-1">{student.className}</Badge>
                        </div>
                      </div>
                      {isAdmin && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreVertical size={16} /></Button></DropdownMenuTrigger>
                          <DropdownMenuContent>
                            <DropdownMenuItem onClick={() => handleOpenDialog(student)}><Edit2 size={14} className="mr-2" /> Edit</DropdownMenuItem>
                            {isPrimary && <DropdownMenuItem onClick={() => handleDelete(student.id)} className="text-destructive"><Trash2 size={14} className="mr-2" /> Delete</DropdownMenuItem>}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingStudent ? 'Edit' : 'Add'} Student</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <Input placeholder="Full Name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
            <Input placeholder="Roll Number" value={formData.rollNumber} onChange={e => setFormData({...formData, rollNumber: e.target.value})} />
            <Input placeholder="Class" value={formData.className} onChange={e => setFormData({...formData, className: e.target.value})} />
          </div>
          <DialogFooter>
            <Button onClick={handleSave} disabled={saving}>{saving && <Loader2 className="animate-spin mr-2" />} Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
