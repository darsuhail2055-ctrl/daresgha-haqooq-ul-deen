'use client';

import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Plus, MoreVertical, Edit2, Trash2, UserCircle, Loader2, ShieldAlert } from 'lucide-react';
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
  const { data: profileData } = useDoc<any>(profileDocRef);

  const studentsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return collection(db, 'students');
  }, [db, user]);

  const { data: students, loading: studentsLoading } = useCollection<Student>(studentsQuery);

  const filteredStudents = (students || []).filter(s => 
    s.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.rollNumber?.includes(searchTerm)
  );

  const isAdmin = profileData?.role === 'ADMIN';

  const handleOpenDialog = (student?: Student) => {
    if (!isAdmin) return;
    if (student) {
      setEditingStudent(student);
      setFormData(student);
    } else {
      setEditingStudent(null);
      setFormData({
        name: '',
        email: '',
        rollNumber: '',
        className: '',
        section: '',
      });
    }
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (!db || !isAdmin) return;
    if (!formData.name || !formData.rollNumber) {
      toast({ variant: "destructive", title: "Missing fields", description: "Name and Roll Number are required." });
      return;
    }

    setSaving(true);
    const studentId = editingStudent?.id || `s_${Date.now()}`;
    const docRef = doc(db, 'students', studentId);
    
    const payload = {
      ...formData,
      id: studentId,
    } as Student;

    setDoc(docRef, payload, { merge: true })
      .then(() => {
        toast({ title: editingStudent ? "Student Updated" : "Student Added", description: `${formData.name} has been saved.` });
        setIsDialogOpen(false);
      })
      .catch(async (err) => {
        const permissionError = new FirestorePermissionError({
          path: docRef.path,
          operation: editingStudent ? 'update' : 'create',
          requestResourceData: payload,
        });
        errorEmitter.emit('permission-error', permissionError);
      })
      .finally(() => setSaving(false));
  };

  const handleDelete = (id: string) => {
    if (!db || !isAdmin) return;
    if (!confirm("Are you sure you want to delete this student record?")) return;
    const docRef = doc(db, 'students', id);
    deleteDoc(docRef)
      .then(() => {
        toast({ title: "Student Deleted", description: "The record has been permanently removed." });
      })
      .catch(async (err) => {
        const permissionError = new FirestorePermissionError({
          path: docRef.path,
          operation: 'delete',
        });
        errorEmitter.emit('permission-error', permissionError);
      });
  };

  if (userLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  const displayUser = profileData as User || { role: 'STUDENT' };

  return (
    <DashboardLayout user={displayUser}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary">Student Registry</h1>
            <p className="text-muted-foreground">Comprehensive record of all school students.</p>
          </div>
          {isAdmin && (
            <Button className="gap-2 font-semibold" onClick={() => handleOpenDialog()}>
              <Plus size={18} />
              Add New Student
            </Button>
          )}
        </div>

        <Card className="border-none shadow-sm">
          <div className="p-6 border-b border-border/50">
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input 
                placeholder="Search students..." 
                className="pl-10 h-10" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <CardContent className="p-6">
            {studentsLoading ? (
              <div className="flex justify-center p-8 text-muted-foreground flex-col items-center gap-2">
                <Loader2 className="animate-spin" />
                <span>Loading Registry...</span>
              </div>
            ) : filteredStudents.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredStudents.map((student) => (
                  <Card key={student.id} className="border border-border/50 hover:shadow-md transition-all group">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex gap-4">
                          <Avatar className="w-12 h-12 border-2 border-primary/10">
                            <AvatarImage src={`https://picsum.photos/seed/${student.id}/100/100`} />
                            <AvatarFallback><UserCircle /></AvatarFallback>
                          </Avatar>
                          <div>
                            <h3 className="font-bold text-foreground group-hover:text-primary transition-colors">{student.name}</h3>
                            <p className="text-xs text-muted-foreground">Roll: {student.rollNumber}</p>
                            <p className="text-xs font-medium text-accent mt-1">{student.className} - {student.section}</p>
                          </div>
                        </div>
                        {isAdmin && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreVertical size={16} />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem className="gap-2" onClick={() => handleOpenDialog(student)}><Edit2 size={14} /> Edit</DropdownMenuItem>
                              <DropdownMenuItem className="gap-2 text-destructive" onClick={() => handleDelete(student.id)}><Trash2 size={14} /> Delete</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                      
                      <div className="mt-6 pt-6 border-t border-border flex items-center justify-between">
                        <p className="text-xs font-medium text-muted-foreground truncate max-w-[150px]">{student.email || 'No email'}</p>
                        <Button variant="secondary" size="sm" className="h-8 text-xs" asChild>
                           <Link href="/academics">View Stats</Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                {searchTerm ? "No students found matching your search." : "No student records found."}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {isAdmin && (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>{editingStudent ? 'Edit Student Profile' : 'Register New Student'}</DialogTitle>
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
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="roll">Roll Number</Label>
                  <Input id="roll" value={formData.rollNumber} onChange={(e) => setFormData({...formData, rollNumber: e.target.value})} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="class">Class</Label>
                  <Input id="class" value={formData.className} onChange={(e) => setFormData({...formData, className: e.target.value})} />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="section">Section</Label>
                <Input id="section" value={formData.section} onChange={(e) => setFormData({...formData, section: e.target.value})} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={saving}>Cancel</Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 className="animate-spin" size={16} /> : null}
                {editingStudent ? 'Save Changes' : 'Register Student'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </DashboardLayout>
  );
}