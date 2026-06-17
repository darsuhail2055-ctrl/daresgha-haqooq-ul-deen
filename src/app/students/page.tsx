
'use client';

import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Plus, MoreVertical, Edit2, Trash2, UserCircle, Loader2, BookOpen, Fingerprint, AlertCircle } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { collection, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { Student, User } from '@/lib/types';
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
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);
  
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

  // Only list students if the user is staff. 
  // Students and Parents will see a permission error if they try to list the whole collection.
  const studentsQuery = useMemoFirebase(() => {
    if (!db || !isStaff) return null;
    return collection(db, 'students');
  }, [db, isStaff]);

  const { data: students, loading: studentsLoading } = useCollection<Student>(studentsQuery);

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

  const handleDelete = (id: string) => {
    if (!db || !isAdmin) {
      toast({ variant: "destructive", title: "Denied", description: "Insufficient permissions to delete." });
      return;
    }
    if (!confirm("Are you sure you want to permanently delete this student record?")) return;
    deleteDoc(doc(db, 'students', id))
      .then(() => toast({ title: "Record Removed" }));
  };

  const filteredStudents = (students || []).filter(s => 
    s.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.rollNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.admissionNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.className?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (userLoading || profileLoading) return <div className="flex items-center justify-center h-screen"><Loader2 className="animate-spin text-primary" /></div>;

  if (!isStaff) {
    return (
      <DashboardLayout user={profileData as User}>
        <Alert variant="destructive" className="max-w-2xl mx-auto mt-10">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Access Restricted</AlertTitle>
          <AlertDescription>
            You do not have permission to view the full student registry.
          </AlertDescription>
        </Alert>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout user={profileData as User || { role: 'STUDENT' }}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary">Student Registry</h1>
            <p className="text-muted-foreground">Manage centralized academic records.</p>
          </div>
          {isAdmin && (
            <Button onClick={() => handleOpenDialog()} className="bg-primary hover:bg-primary/90 font-bold">
              <Plus size={18} className="mr-2" /> Add New Student
            </Button>
          )}
        </div>

        <Card className="border-none shadow-sm">
          <CardHeader className="pb-4">
             <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                <Input 
                  placeholder="Search by name, roll, class, or admission #..." 
                  className="pl-10 h-11 border-primary/20" 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
             </div>
          </CardHeader>
          <CardContent>
            {studentsLoading ? (
              <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
                <Loader2 className="animate-spin mb-4" />
                <p>Retrieving student records...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredStudents.map(student => (
                  <Card key={student.id} className="group hover:border-primary/50 transition-all border-border/50 shadow-none hover:shadow-md bg-card/50">
                    <CardContent className="p-5">
                      <div className="flex justify-between items-start">
                        <div className="flex gap-4">
                          <Avatar className="w-12 h-12 border-2 border-primary/10">
                            <AvatarImage src={student.avatar || `https://picsum.photos/seed/${student.id}/150/150`} />
                            <AvatarFallback>{student.name[0]}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-bold text-lg leading-tight">{student.name}</p>
                            <div className="flex flex-col gap-0.5 mt-1">
                              <span className="text-xs text-muted-foreground flex items-center gap-1">
                                <Fingerprint size={10} /> {student.rollNumber} (Roll)
                              </span>
                              <span className="text-xs text-muted-foreground">
                                Adm: {student.admissionNumber || 'N/A'}
                              </span>
                            </div>
                            <div className="flex gap-2 mt-2">
                              <Badge variant="secondary" className="text-[10px] h-5">{student.className}</Badge>
                              <Badge variant="outline" className="text-[10px] h-5">{student.section}</Badge>
                            </div>
                          </div>
                        </div>
                        {isAdmin && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                                <MoreVertical size={16} />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleOpenDialog(student)} className="gap-2">
                                <Edit2 size={14} /> Edit Profile
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleDelete(student.id)} className="text-destructive gap-2">
                                <Trash2 size={14} /> Delete Record
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {filteredStudents.length === 0 && (
                  <div className="col-span-full py-20 text-center text-muted-foreground border-2 border-dashed border-muted rounded-xl">
                    <BookOpen size={48} className="mx-auto mb-4 opacity-20" />
                    <p>No student records found matching your query.</p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle className="text-xl">{editingStudent ? 'Edit Student Profile' : 'Register New Student'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Full Name</Label>
              <Input id="name" placeholder="John Doe" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="roll">Roll Number</Label>
                <Input id="roll" placeholder="101" value={formData.rollNumber} onChange={e => setFormData({...formData, rollNumber: e.target.value})} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="adm">Admission Number</Label>
                <Input id="adm" placeholder="ADM-2024-001" value={formData.admissionNumber} onChange={e => setFormData({...formData, admissionNumber: e.target.value})} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="class">Grade/Class</Label>
                <Input id="class" placeholder="Grade 5" value={formData.className} onChange={e => setFormData({...formData, className: e.target.value})} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="section">Section</Label>
                <Input id="section" placeholder="A" value={formData.section} onChange={e => setFormData({...formData, section: e.target.value})} />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="avatar">Avatar URL</Label>
              <Input id="avatar" placeholder="https://..." value={formData.avatar} onChange={e => setFormData({...formData, avatar: e.target.value})} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving} className="bg-primary font-bold">
              {saving ? <Loader2 className="animate-spin mr-2" /> : null}
              {editingStudent ? 'Update Record' : 'Create Record'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
