
'use client';

import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Search, Plus, MoreVertical, Edit2, Trash2, UserCircle, Loader2, BookOpen, Fingerprint, AlertCircle, Link as LinkIcon, Unlink } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { collection, doc, setDoc, deleteDoc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { Student, User, Parent } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function StudentsPage() {
  const { user, loading: userLoading } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isLinkDialogOpen, setIsLinkDialogOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [linkingStudent, setLinkingStudent] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);
  const [selectedParentId, setSelectedParentId] = useState('');
  
  const [formData, setFormData] = useState<Partial<Student>>({
    name: '',
    email: '',
    rollNumber: '',
    admissionNumber: '',
    className: '',
    section: '',
    avatar: '',
  });

  const profileDocRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);
  const { data: profileData, loading: profileLoading } = useDoc<User>(profileDocRef);

  const isAdmin = profileData?.role === 'PRIMARY_ADMIN' || profileData?.role === 'SUB_ADMIN';
  const isStaff = isAdmin || profileData?.role === 'TEACHER';

  const studentsQuery = useMemoFirebase(() => {
    if (!db || !isStaff) return null;
    return collection(db, 'students');
  }, [db, isStaff]);

  const parentsQuery = useMemoFirebase(() => {
    if (!db || !isStaff) return null;
    return collection(db, 'parents');
  }, [db, isStaff]);

  const { data: students, loading: studentsLoading } = useCollection<Student>(studentsQuery);
  const { data: parents } = useCollection<Parent>(parentsQuery);

  const handleOpenDialog = (student?: Student) => {
    if (!isAdmin) return;
    if (student) {
      setEditingStudent(student);
      setFormData(student);
    } else {
      setEditingStudent(null);
      setFormData({ name: '', email: '', rollNumber: '', admissionNumber: '', className: '', section: '', avatar: '' });
    }
    setIsDialogOpen(true);
  };

  const handleOpenLinkDialog = (student: Student) => {
    setLinkingStudent(student);
    setSelectedParentId(student.parentId || '');
    setIsLinkDialogOpen(true);
  };

  const handleSave = () => {
    if (!db || !isAdmin) return;
    setSaving(true);
    const studentId = editingStudent?.id || `s_${Date.now()}`;
    const docRef = doc(db, 'students', studentId);
    const payload = { ...formData, id: studentId } as Student;

    setDoc(docRef, payload, { merge: true })
      .then(() => {
        toast({ title: "Success", description: "Student record has been saved successfully." });
        setIsDialogOpen(false);
      })
      .catch(async (err) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({ path: docRef.path, operation: 'write', requestResourceData: payload }));
      })
      .finally(() => setSaving(false));
  };

  const handleLinkParent = () => {
    if (!db || !linkingStudent || !selectedParentId) return;
    setSaving(true);

    const studentRef = doc(db, 'students', linkingStudent.id);
    const parentRef = doc(db, 'parents', selectedParentId);
    const parentUserRef = doc(db, 'users', selectedParentId);

    const promises = [
      updateDoc(studentRef, { parentId: selectedParentId }),
      updateDoc(parentRef, { studentIds: arrayUnion(linkingStudent.id) }),
      // Use setDoc with merge: true for the user document to ensure it exists and has studentIds
      setDoc(parentUserRef, { studentIds: arrayUnion(linkingStudent.id), role: 'PARENT' }, { merge: true })
    ];

    Promise.all(promises)
      .then(() => {
        toast({ title: "Parent Linked", description: "The student has been successfully linked." });
        setIsLinkDialogOpen(false);
      })
      .catch((err) => {
        console.error("Linking error:", err);
        toast({ variant: "destructive", title: "Linking Failed", description: err.message || "An unexpected error occurred." });
      })
      .finally(() => setSaving(false));
  };

  const handleUnlinkParent = (student: Student) => {
    if (!db || !student.parentId || !confirm("Are you sure you want to unlink this student from their parent?")) return;
    setSaving(true);

    const studentRef = doc(db, 'students', student.id);
    const parentRef = doc(db, 'parents', student.parentId);
    const parentUserRef = doc(db, 'users', student.parentId);

    const promises = [
      updateDoc(studentRef, { parentId: null }),
      updateDoc(parentRef, { studentIds: arrayRemove(student.id) }),
      updateDoc(parentUserRef, { studentIds: arrayRemove(student.id) })
    ];

    Promise.all(promises)
      .then(() => {
        toast({ title: "Unlinked", description: "Parent link removed." });
      })
      .catch((err) => {
        toast({ variant: "destructive", title: "Unlink Failed", description: err.message });
      })
      .finally(() => setSaving(false));
  };

  const handleDelete = (id: string) => {
    if (!db || !isAdmin) return;
    if (!confirm("Are you sure you want to delete this student record? This cannot be undone.")) return;
    
    const docRef = doc(db, 'students', id);
    deleteDoc(docRef)
      .then(() => {
        toast({ title: "Student Deleted" });
      })
      .catch((err) => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({ path: docRef.path, operation: 'delete' }));
      });
  };

  const filteredStudents = (students || []).filter(s => 
    s.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.rollNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.className?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (userLoading || profileLoading) return <div className="flex items-center justify-center h-screen"><Loader2 className="animate-spin text-primary" /></div>;

  return (
    <DashboardLayout user={profileData as User || { role: 'STUDENT' }}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-primary">Student Registry</h1>
            <p className="text-muted-foreground">Manage school-wide academic records.</p>
          </div>
          {isAdmin && (
            <Button onClick={() => handleOpenDialog()} className="font-bold">
              <Plus size={18} className="mr-2" /> Add Student
            </Button>
          )}
        </div>

        <Card className="border-none shadow-sm">
          <CardHeader>
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input 
                placeholder="Search name, roll, class..." 
                className="pl-10" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </CardHeader>
          <CardContent>
            {studentsLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="animate-spin" /></div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredStudents.map(student => (
                  <Card key={student.id} className="hover:border-primary/50 transition-all border-border/50 shadow-sm">
                    <CardContent className="p-5">
                      <div className="flex justify-between items-start">
                        <div className="flex gap-4">
                          <Avatar className="w-12 h-12 border-2 border-primary/10">
                            <AvatarImage src={student.avatar || `https://picsum.photos/seed/${student.id}/150/150`} />
                            <AvatarFallback>{student.name[0]}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-bold text-lg">{student.name}</p>
                            <div className="flex flex-col text-xs text-muted-foreground">
                              <span>Roll: {student.rollNumber}</span>
                              <Badge variant="secondary" className="mt-1 w-fit">{student.className}</Badge>
                            </div>
                            {student.parentId && (
                              <div className="mt-2 flex items-center gap-1 text-[10px] text-accent font-bold uppercase">
                                <LinkIcon size={10} /> Linked
                              </div>
                            )}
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
                              <DropdownMenuItem onClick={() => handleOpenDialog(student)} className="gap-2">
                                <Edit2 size={14} /> Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleOpenLinkDialog(student)} className="gap-2">
                                <LinkIcon size={14} /> {student.parentId ? 'Change Parent' : 'Link Parent'}
                              </DropdownMenuItem>
                              {student.parentId && (
                                <DropdownMenuItem onClick={() => handleUnlinkParent(student)} className="gap-2 text-amber-600">
                                  <Unlink size={14} /> Unlink Parent
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem onClick={() => handleDelete(student.id)} className="text-destructive gap-2">
                                <Trash2 size={14} /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
            {!studentsLoading && filteredStudents.length === 0 && (
              <div className="text-center py-20 bg-muted/20 rounded-xl border border-dashed">
                <BookOpen className="mx-auto text-muted-foreground/30 mb-4" size={48} />
                <p className="text-muted-foreground">No students found matching your search.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingStudent ? 'Edit Student' : 'New Student'}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid gap-2">
              <Label>Full Name</Label>
              <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Full student name" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Roll No.</Label>
                <Input value={formData.rollNumber} onChange={e => setFormData({...formData, rollNumber: e.target.value})} placeholder="e.g. 101" />
              </div>
              <div className="grid gap-2">
                <Label>Class</Label>
                <Input value={formData.className} onChange={e => setFormData({...formData, className: e.target.value})} placeholder="e.g. Grade 5" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
              Save Record
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isLinkDialogOpen} onOpenChange={setIsLinkDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Link Student to Parent</DialogTitle></DialogHeader>
          <div className="py-4 space-y-4">
            <p className="text-sm text-muted-foreground">Select a parent account to link with <strong>{linkingStudent?.name}</strong>. This allows the parent to view academic results and attendance.</p>
            <div className="grid gap-2">
              <Label>Select Parent</Label>
              <select 
                className="w-full h-10 border rounded-md px-3 text-sm focus:ring-2 focus:ring-primary outline-none bg-background"
                value={selectedParentId}
                onChange={(e) => setSelectedParentId(e.target.value)}
              >
                <option value="">Choose a parent...</option>
                {parents?.map(p => (
                  <option key={p.id} value={p.id}>{p.name} ({p.email})</option>
                ))}
              </select>
              {parents?.length === 0 && <p className="text-xs text-destructive italic">No parent records found. Create a parent record first.</p>}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsLinkDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleLinkParent} disabled={saving || !selectedParentId}>
              {saving ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
              Link Account
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
