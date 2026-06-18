
'use client';

import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useUser, useFirestore, useCollection, useMemoFirebase, useDoc } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Search, Plus, MoreVertical, Edit2, Trash2, Loader2, BookOpen, Link as LinkIcon, Users, ShieldCheck, ShieldAlert } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { collection, doc, setDoc, deleteDoc, updateDoc, arrayUnion } from 'firebase/firestore';
import { Student, User, Parent, Gender } from '@/lib/types';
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
  const [activeTab, setActiveTab] = useState('all');
  
  const [formData, setFormData] = useState<Partial<Student>>({
    name: '',
    email: '',
    rollNumber: '',
    admissionNumber: '',
    className: '',
    section: '',
    avatar: '',
    gender: 'Male',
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
      setFormData({ name: '', email: '', rollNumber: '', admissionNumber: '', className: '', section: '', avatar: '', gender: 'Male' });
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
    if (!formData.name || !formData.className) {
      toast({ variant: "destructive", title: "Validation Error", description: "Name and Class are required." });
      return;
    }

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
        errorEmitter.emit('permission-error', new FirestorePermissionError({ 
          path: docRef.path, 
          operation: editingStudent ? 'update' : 'create', 
          requestResourceData: payload 
        }));
      })
      .finally(() => setSaving(false));
  };

  const handleLinkParent = () => {
    if (!db || !linkingStudent || !selectedParentId) return;
    setSaving(true);

    const studentRef = doc(db, 'students', linkingStudent.id);
    const parentRef = doc(db, 'parents', selectedParentId);
    const parentUserRef = doc(db, 'users', selectedParentId);

    const updateStudent = updateDoc(studentRef, { parentId: selectedParentId });
    const updateParentRecord = updateDoc(parentRef, { studentIds: arrayUnion(linkingStudent.id) });
    const updateUserProfile = setDoc(parentUserRef, { 
      studentIds: arrayUnion(linkingStudent.id), 
      role: 'PARENT' 
    }, { merge: true });

    Promise.all([updateStudent, updateParentRecord, updateUserProfile])
      .then(() => {
        toast({ title: "Parent Linked", description: "The student has been successfully linked." });
        setIsLinkDialogOpen(false);
      })
      .catch((err) => {
        toast({ variant: "destructive", title: "Linking Failed", description: err.message });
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
        errorEmitter.emit('permission-error', new FirestorePermissionError({ 
          path: docRef.path, 
          operation: 'delete' 
        }));
      });
  };

  const filteredStudents = (students || []).filter(s => {
    const matchesSearch = s.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.rollNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.className?.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (activeTab === 'boys') return matchesSearch && s.gender === 'Male';
    if (activeTab === 'girls') return matchesSearch && s.gender === 'Female';
    return matchesSearch;
  });

  if (userLoading || profileLoading) return <div className="flex items-center justify-center h-screen"><Loader2 className="animate-spin text-primary" /></div>;

  return (
    <DashboardLayout user={profileData as User || { role: 'STUDENT' }}>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-primary">Student Registry</h1>
            <p className="text-muted-foreground">Manage school-wide academic and gender records.</p>
          </div>
          {isAdmin && (
            <Button onClick={() => handleOpenDialog()} className="font-bold shadow-md hover:shadow-lg transition-all">
              <Plus size={18} className="mr-2" /> Add Student
            </Button>
          )}
        </div>

        <Tabs defaultValue="all" onValueChange={setActiveTab} className="w-full">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <TabsList className="grid grid-cols-3 w-full sm:w-[400px]">
              <TabsTrigger value="all" className="flex gap-2"><Users size={14} /> All</TabsTrigger>
              <TabsTrigger value="boys">Boys</TabsTrigger>
              <TabsTrigger value="girls">Girls</TabsTrigger>
            </TabsList>
            
            <div className="relative max-w-md w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input 
                placeholder="Search name, roll, class..." 
                className="pl-10 h-10 border-primary/20 focus-visible:ring-primary/50" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <Card className="border-none shadow-sm">
            <CardContent className="p-6">
              {studentsLoading ? (
                <div className="flex justify-center py-12"><Loader2 className="animate-spin text-primary" /></div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredStudents.map(student => (
                    <Card key={student.id} className="hover:border-primary/50 transition-all border-border/50 shadow-sm group">
                      <CardContent className="p-5">
                        <div className="flex justify-between items-start">
                          <div className="flex gap-4">
                            <Avatar className="w-14 h-14 border-2 border-primary/10 shadow-sm">
                              <AvatarImage src={student.avatar || `https://picsum.photos/seed/${student.id}/150/150`} />
                              <AvatarFallback className="bg-primary/5 text-primary font-bold">{student.name[0]}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-bold text-lg leading-tight">{student.name}</p>
                              <div className="flex flex-col text-xs text-muted-foreground mt-1 gap-1">
                                <span>Roll: <span className="font-mono">{student.rollNumber}</span></span>
                                <div className="flex items-center gap-2">
                                  <Badge variant="secondary" className="w-fit text-[10px] px-1.5 py-0">{student.className}</Badge>
                                  <Badge variant="outline" className="w-fit text-[10px] px-1.5 py-0">{student.gender}</Badge>
                                </div>
                                <div className="flex items-center gap-1.5 mt-1">
                                  {student.isFaceEnrolled ? (
                                    <span className="flex items-center gap-1 text-green-600 text-[9px] font-black uppercase">
                                      <ShieldCheck size={10} /> Face Enrolled
                                    </span>
                                  ) : (
                                    <span className="flex items-center gap-1 text-amber-600 text-[9px] font-black uppercase">
                                      <ShieldAlert size={10} /> No Face Data
                                    </span>
                                  )}
                                </div>
                              </div>
                              {student.parentId && (
                                <div className="mt-2 flex items-center gap-1 text-[9px] text-accent font-black uppercase tracking-widest">
                                  <LinkIcon size={10} /> Linked to Parent
                                </div>
                              )}
                            </div>
                          </div>
                          {isAdmin && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full opacity-50 group-hover:opacity-100 transition-opacity">
                                  <MoreVertical size={16} />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleOpenDialog(student)} className="gap-2">
                                  <Edit2 size={14} /> Edit Record
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleOpenLinkDialog(student)} className="gap-2">
                                  <LinkIcon size={14} /> {student.parentId ? 'Change Parent' : 'Link Parent'}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleDelete(student.id)} className="text-destructive gap-2 font-semibold">
                                  <Trash2 size={14} /> Remove Student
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
                <div className="text-center py-20 bg-muted/20 rounded-xl border border-dashed flex flex-col items-center">
                  <BookOpen className="text-muted-foreground/30 mb-4" size={56} />
                  <h3 className="font-bold text-lg">No students found</h3>
                  <p className="text-muted-foreground text-sm">No {activeTab === 'all' ? '' : activeTab} match your criteria.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </Tabs>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingStudent ? 'Edit Student Record' : 'Register New Student'}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="s-name">Full Student Name</Label>
              <Input id="s-name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="e.g. Alice Johnson" />
            </div>
            <div className="grid gap-2">
              <Label>Gender</Label>
              <RadioGroup value={formData.gender as Gender} onValueChange={(v) => setFormData({...formData, gender: v as Gender})} className="flex gap-4">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="Male" id="edit-g-male" />
                  <Label htmlFor="edit-g-male">Male</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="Female" id="edit-g-female" />
                  <Label htmlFor="edit-g-female">Female</Label>
                </div>
              </RadioGroup>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="s-roll">Roll Number</Label>
                <Input id="s-roll" value={formData.rollNumber} onChange={e => setFormData({...formData, rollNumber: e.target.value})} placeholder="e.g. 101" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="s-class">Assigned Class</Label>
                <Input id="s-class" value={formData.className} onChange={e => setFormData({...formData, className: e.target.value})} placeholder="e.g. Grade 5" />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="s-avatar">Avatar URL (Optional)</Label>
              <Input id="s-avatar" value={formData.avatar} onChange={e => setFormData({...formData, avatar: e.target.value})} placeholder="https://..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving} className="font-bold">
              {saving ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
              {editingStudent ? 'Update Record' : 'Save New Student'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isLinkDialogOpen} onOpenChange={setIsLinkDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Link Student to Parent</DialogTitle></DialogHeader>
          <div className="py-4 space-y-4">
            <Alert className="bg-accent/5 border-accent/20">
              <LinkIcon className="h-4 w-4 text-accent" />
              <AlertTitle className="text-accent">Linking Policy</AlertTitle>
              <AlertDescription className="text-xs">
                Linking a parent allows them to view attendance and grades for <strong>{linkingStudent?.name}</strong>.
              </AlertDescription>
            </Alert>
            <div className="grid gap-2">
              <Label>Search Parent Accounts</Label>
              <select 
                className="w-full h-11 border border-primary/20 rounded-md px-3 text-sm focus:ring-2 focus:ring-primary/50 outline-none bg-background shadow-sm"
                value={selectedParentId}
                onChange={(e) => setSelectedParentId(e.target.value)}
              >
                <option value="">Select a verified parent account...</option>
                {parents?.map(p => (
                  <option key={p.id} value={p.id}>{p.name} — {p.email}</option>
                ))}
              </select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsLinkDialogOpen(false)} disabled={saving}>Cancel</Button>
            <Button onClick={handleLinkParent} disabled={saving || !selectedParentId} className="bg-accent hover:bg-accent/90 text-white font-bold">
              {saving ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
              Establish Secure Link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
