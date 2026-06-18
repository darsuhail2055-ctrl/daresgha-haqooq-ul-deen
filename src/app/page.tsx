
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, AlertCircle, Search as SearchIcon, KeyRound, Mail } from 'lucide-react';
import { useAuth, useUser, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { doc, getDoc, writeBatch, collection, query, where, getDocs } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Role, Gender, User, Student } from '@/lib/types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Logo } from '@/components/brand/Logo';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

const PRIMARY_ADMIN_EMAIL = 'darsuhail2055@gmail.com';

export default function LoginPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(false);
  
  // Registration Fields
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('STUDENT');
  const [gender, setGender] = useState<Gender>('Male');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [className, setClassName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentNameSearch, setStudentNameSearch] = useState('');

  const router = useRouter();
  const auth = useAuth();
  const db = useFirestore();
  const { user, loading: userLoading } = useUser();
  const { toast } = useToast();

  useEffect(() => {
    if (!userLoading && user) {
      router.push('/dashboard');
    }
  }, [user, userLoading, router]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !db) return;
    
    setLoading(true);
    setError(null);
    try {
      if (mode === 'login') {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const userDoc = await getDoc(doc(db, 'users', cred.user.uid));
        if (userDoc.exists() && userDoc.data().status === 'Inactive') {
          setError("Account Deactivated. Contact System Admin.");
          await auth.signOut();
          setLoading(false);
          return;
        }
        toast({ title: "Authorized", description: "Dashboard session initialized." });
        router.push('/dashboard');
      } else {
        if (!name) {
          setError("Legal name is required.");
          setLoading(false);
          return;
        }
        await finalizeSignup();
      }
    } catch (err: any) {
      console.error("Auth Failure:", err);
      setError(err.message || "Credential verification failed.");
      setLoading(false);
    }
  };

  const finalizeSignup = async () => {
    if (!auth || !db) return;
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;
      
      const finalRole = email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase() ? 'PRIMARY_ADMIN' : role;
      let linkedStudentIds: string[] = [];
      const batch = writeBatch(db);

      if (finalRole === 'PARENT' && (studentSearch || studentNameSearch)) {
        const studentRefCol = collection(db, 'students');
        let q;
        if (studentSearch) {
          q = query(studentRefCol, where('rollNumber', '==', studentSearch));
        } else if (studentNameSearch) {
          q = query(studentRefCol, where('name', '==', studentNameSearch));
        }
        if (q) {
          const studentSnap = await getDocs(q);
          if (!studentSnap.empty) {
            const studentDoc = studentSnap.docs[0];
            linkedStudentIds.push(studentDoc.id);
            batch.update(doc(db, 'students', studentDoc.id), { parentId: firebaseUser.uid });
          }
        }
      }

      const userProfile: User = {
        id: firebaseUser.uid,
        name,
        email: email.toLowerCase(),
        role: finalRole,
        status: 'Active',
        gender: finalRole === 'STUDENT' ? (gender || 'Male') : null,
        phone: (finalRole === 'TEACHER' || finalRole === 'PARENT') ? (phone || null) : null,
        subject: finalRole === 'TEACHER' ? (subject || null) : null,
        className: finalRole === 'STUDENT' ? (className || null) : null,
        rollNumber: finalRole === 'STUDENT' ? (rollNumber || null) : null,
        studentIds: linkedStudentIds,
      };

      const cleanProfile = JSON.parse(JSON.stringify(userProfile));
      batch.set(doc(db, 'users', firebaseUser.uid), cleanProfile);

      if (finalRole === 'STUDENT') {
        const studentRecord: Student = {
          id: firebaseUser.uid,
          name,
          email: email.toLowerCase(),
          className,
          rollNumber,
          gender: gender || 'Male',
          section: 'A',
        };
        batch.set(doc(db, 'students', firebaseUser.uid), studentRecord);
      } else if (finalRole === 'PARENT') {
        batch.set(doc(db, 'parents', firebaseUser.uid), {
          id: firebaseUser.uid,
          name,
          email: email.toLowerCase(),
          phone: phone || null,
          studentIds: linkedStudentIds,
        });
      }

      await batch.commit();
      toast({ title: "Account Created", description: "Institutional profile verified." });
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || "Failed to establish institutional profile.");
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!auth || !resetEmail) return;
    setResetLoading(true);
    try {
      await sendPasswordResetEmail(auth, resetEmail);
      toast({ title: "Email Sent", description: "Check your inbox for password reset instructions." });
      setIsResetOpen(false);
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.message || "Failed to send reset email." });
    } finally {
      setResetLoading(false);
    }
  };

  if (userLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="mb-8 flex flex-col items-center text-center space-y-4">
        <Logo size={80} showText={false} />
        <div className="space-y-1">
          <h1 className="text-4xl font-black text-primary tracking-tighter">School Management System</h1>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground opacity-70">Developer Dar Suhail Ashraf</p>
        </div>
      </div>

      <Card className="w-full max-w-lg shadow-2xl border-none bg-card/50 backdrop-blur-xl overflow-y-auto max-h-[90vh]">
        <CardHeader>
          <CardTitle className="text-2xl font-black text-center tracking-tight">
            {mode === 'login' ? 'Authentication' : 'Institutional Registration'}
          </CardTitle>
          <CardDescription className="text-center font-medium">
            Authorized access only. Verified educational portal.
          </CardDescription>
        </CardHeader>
        
        <form onSubmit={handleAuth}>
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle className="font-bold">Access Denied</AlertTitle>
                <AlertDescription className="text-xs">{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Institutional ID (Email)</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-11" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Security Password</Label>
                {mode === 'login' && (
                  <Dialog open={isResetOpen} onOpenChange={setIsResetOpen}>
                    <DialogTrigger asChild>
                      <Button variant="link" className="px-0 font-bold text-xs text-primary" type="button">Forgot Password?</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Reset Password</DialogTitle>
                        <DialogDescription>Enter your institutional email to receive a reset link.</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label>Institutional Email</Label>
                          <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                            <Input placeholder="name@school.edu" className="pl-10" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} />
                          </div>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button onClick={handleForgotPassword} disabled={resetLoading || !resetEmail} className="w-full font-bold">
                          {resetLoading ? <Loader2 className="animate-spin mr-2" /> : <KeyRound className="mr-2" size={16} />}
                          Send Reset Link
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="h-11" />
            </div>

            {mode === 'signup' && (
              <div className="space-y-6 pt-4 border-t">
                <div className="space-y-2">
                  <Label className="text-xs font-black uppercase tracking-widest opacity-70">Assigned Role</Label>
                  <RadioGroup value={role} onValueChange={(v) => setRole(v as Role)} className="grid grid-cols-3 gap-2">
                    <div className="flex items-center space-x-2 border rounded-lg p-3 cursor-pointer">
                      <RadioGroupItem value="STUDENT" id="r-student" />
                      <Label htmlFor="r-student" className="cursor-pointer">Student</Label>
                    </div>
                    <div className="flex items-center space-x-2 border rounded-lg p-3 cursor-pointer">
                      <RadioGroupItem value="PARENT" id="r-parent" />
                      <Label htmlFor="r-parent" className="cursor-pointer">Parent</Label>
                    </div>
                    <div className="flex items-center space-x-2 border rounded-lg p-3 cursor-pointer">
                      <RadioGroupItem value="TEACHER" id="r-teacher" />
                      <Label htmlFor="r-teacher" className="cursor-pointer">Teacher</Label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Legal Name</Label>
                    <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required className="h-11" />
                  </div>

                  {role === 'STUDENT' && (
                    <>
                      <div className="space-y-2">
                        <Label>Gender</Label>
                        <RadioGroup value={gender as string} onValueChange={(v) => setGender(v as Gender)} className="flex gap-4">
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="Male" id="g-boy" />
                            <Label htmlFor="g-boy">Boy</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="Female" id="g-girl" />
                            <Label htmlFor="g-girl">Girl</Label>
                          </div>
                        </RadioGroup>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="class">Grade</Label>
                          <Input id="class" value={className} onChange={(e) => setClassName(e.target.value)} required className="h-11" />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="roll">Roll ID</Label>
                          <Input id="roll" value={rollNumber} onChange={(e) => setRollNumber(e.target.value)} required className="h-11" />
                        </div>
                      </div>
                    </>
                  )}

                  {role === 'PARENT' && (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="phone">Contact Number</Label>
                        <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} required className="h-11" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs font-bold text-primary flex items-center gap-1">
                          <SearchIcon size={12} /> Link Student Record (Optional)
                        </Label>
                        <div className="grid grid-cols-1 gap-2">
                          <Input id="child-roll" value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} placeholder="Student Roll Number" className="h-11" />
                          <div className="relative flex items-center">
                            <div className="flex-grow border-t"></div>
                            <span className="px-2 text-[10px] text-muted-foreground uppercase font-black">OR</span>
                            <div className="flex-grow border-t"></div>
                          </div>
                          <Input id="child-name" value={studentNameSearch} onChange={(e) => setStudentNameSearch(e.target.value)} placeholder="Student Full Name" className="h-11" />
                        </div>
                      </div>
                    </div>
                  )}

                  {role === 'TEACHER' && (
                    <div className="space-y-2">
                      <Label htmlFor="subject">Expertise</Label>
                      <Input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Mathematics" required className="h-11" />
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button className="w-full font-black h-12 text-md shadow-lg" type="submit" disabled={loading}>
              {loading ? <Loader2 className="animate-spin mr-2" /> : mode === 'login' ? "Authorize Session" : "Establish Profile"}
            </Button>
            <Button variant="ghost" className="w-full text-xs font-bold uppercase tracking-widest opacity-60" type="button" onClick={() => {
              setMode(mode === 'login' ? 'signup' : 'login');
              setError(null);
            }}>
              {mode === 'login' ? "New Registry" : "Existing Access"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
