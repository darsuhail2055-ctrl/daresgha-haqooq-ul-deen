
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, AlertCircle, Link as LinkIcon, Search } from 'lucide-react';
import { useAuth, useUser, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, getDoc, collection, query, where, getDocs, writeBatch } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Role, Gender, User } from '@/lib/types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Logo } from '@/components/brand/Logo';

const PRIMARY_ADMIN_EMAIL = 'darsuhail2055@gmail.com';

export default function LoginPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Registration Fields
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('STUDENT');
  const [gender, setGender] = useState<Gender>('Male');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [subject, setSubject] = useState('');
  const [qualification, setQualification] = useState('');
  const [className, setClassName] = useState('');
  const [rollNumber, setRollNumber] = useState('');

  // Parent Linking Fields
  const [targetRollNumber, setTargetRollNumber] = useState('');
  const [targetStudentName, setTargetStudentName] = useState('');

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
          setError("Your account has been deactivated. Please contact the administrator.");
          await auth.signOut();
          setLoading(false);
          return;
        }
        toast({ title: "Welcome back!", description: "Successfully signed in." });
        router.push('/dashboard');
      } else {
        if (!name) {
          setError("Please enter your name.");
          setLoading(false);
          return;
        }
        await finalizeSignup();
      }
    } catch (error: any) {
      console.error("Auth error:", error);
      setError(error.message || "Authentication failed.");
      setLoading(false);
    }
  };

  const finalizeSignup = async () => {
    if (!auth || !db) return;
    try {
      // 1. Create the Auth user first so we have a UID and are signed in for subsequent lookups/writes
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;
      const finalRole = email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase() ? 'PRIMARY_ADMIN' : role;

      let linkedStudentId: string | null = null;

      // 2. Parent Linking Logic (Now the user is signed in, so they can query the students collection)
      if (finalRole === 'PARENT') {
        if (targetRollNumber || targetStudentName) {
          const studentsRef = collection(db, 'students');
          let studentQuery;

          if (targetRollNumber) {
            studentQuery = query(studentsRef, where('rollNumber', '==', targetRollNumber));
          } else {
            studentQuery = query(studentsRef, where('name', '==', targetStudentName));
          }

          const querySnapshot = await getDocs(studentQuery);
          if (!querySnapshot.empty) {
            if (querySnapshot.size > 1 && !targetRollNumber) {
              // Note: In a real app we might handle this better, but for signup we take the first or error
              setError("Multiple students found with that name. Please provide a Roll Number for precise identification.");
              // We created the auth account but didn't finish profile. 
              // Cleanup or let them update profile later. For MVP, we proceed or throw.
            } else {
              linkedStudentId = querySnapshot.docs[0].id;
            }
          }
        }
      }

      // 3. Commit profile and role-specific data via batch
      const batch = writeBatch(db);

      const userProfile: User = {
        id: firebaseUser.uid,
        name,
        email: email.toLowerCase(),
        role: finalRole,
        status: 'Active',
        gender: finalRole === 'STUDENT' ? gender : undefined,
        phone: (finalRole === 'TEACHER' || finalRole === 'PARENT') ? phone : undefined,
        address: finalRole === 'PARENT' ? address : undefined,
        subject: finalRole === 'TEACHER' ? subject : undefined,
        qualification: finalRole === 'TEACHER' ? qualification : undefined,
        className: finalRole === 'STUDENT' ? className : undefined,
        rollNumber: finalRole === 'STUDENT' ? rollNumber : undefined,
        studentIds: linkedStudentId ? [linkedStudentId] : [],
      };

      batch.set(doc(db, 'users', firebaseUser.uid), userProfile);

      if (finalRole === 'STUDENT') {
        batch.set(doc(db, 'students', firebaseUser.uid), {
          id: firebaseUser.uid,
          name,
          email: email.toLowerCase(),
          className,
          rollNumber,
          gender,
          section: 'A',
        });
      } else if (finalRole === 'PARENT') {
        batch.set(doc(db, 'parents', firebaseUser.uid), {
          id: firebaseUser.uid,
          name,
          email: email.toLowerCase(),
          phone,
          address,
          studentIds: linkedStudentId ? [linkedStudentId] : [],
        });

        if (linkedStudentId) {
          batch.update(doc(db, 'students', linkedStudentId), {
            parentId: firebaseUser.uid
          });
        }
      }

      await batch.commit();
      
      toast({ 
        title: "Account Created", 
        description: linkedStudentId 
          ? `Successfully linked to your child's records.` 
          : `Your profile as ${finalRole.replace('_', ' ')} has been set up.` 
      });
      
      router.push('/dashboard');
    } catch (error: any) {
      console.error("Signup finalization error:", error);
      setError(error.message || "An error occurred during profile creation.");
      setLoading(false);
    }
  };

  if (userLoading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-primary" size={40} /></div>;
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

      <Card className="w-full max-w-lg shadow-2xl border-none bg-card/50 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-2xl font-black text-center tracking-tight">
            {mode === 'login' ? 'Authentication' : 'Registration'}
          </CardTitle>
          <CardDescription className="text-center font-medium">
            {mode === 'login' ? 'Secure login to your educational portal' : 'Join our verified school community'}
          </CardDescription>
        </CardHeader>
        
        <form onSubmit={handleAuth}>
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle className="font-bold">Error</AlertTitle>
                <AlertDescription className="text-xs">{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Institutional Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Security Password</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="h-11" />
            </div>

            {mode === 'signup' && (
              <div className="space-y-6 pt-4 border-t">
                <div className="space-y-2">
                  <Label className="text-xs font-black uppercase tracking-widest opacity-70">Define Your Role</Label>
                  <RadioGroup value={role} onValueChange={(v) => setRole(v as Role)} className="grid grid-cols-3 gap-2">
                    <div className="flex items-center space-x-2 border rounded-lg p-3 cursor-pointer hover:bg-muted/50">
                      <RadioGroupItem value="STUDENT" id="r-student" />
                      <Label htmlFor="r-student" className="cursor-pointer">Student</Label>
                    </div>
                    <div className="flex items-center space-x-2 border rounded-lg p-3 cursor-pointer hover:bg-muted/50">
                      <RadioGroupItem value="PARENT" id="r-parent" />
                      <Label htmlFor="r-parent" className="cursor-pointer">Parent</Label>
                    </div>
                    <div className="flex items-center space-x-2 border rounded-lg p-3 cursor-pointer hover:bg-muted/50">
                      <RadioGroupItem value="TEACHER" id="r-teacher" />
                      <Label htmlFor="r-teacher" className="cursor-pointer">Teacher</Label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="space-y-4 animate-in fade-in duration-300">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Legal Name</Label>
                    <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required className="h-11" />
                  </div>

                  {role === 'PARENT' && (
                    <div className="space-y-4 p-4 rounded-xl bg-primary/5 border border-primary/20">
                      <div className="flex items-center gap-2 mb-2">
                        <LinkIcon size={16} className="text-primary" />
                        <Label className="text-xs font-black uppercase text-primary">Student Linkage (Verification)</Label>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="targetRoll">Student Roll Number (Primary)</Label>
                        <Input 
                          id="targetRoll" 
                          value={targetRollNumber} 
                          onChange={(e) => setTargetRollNumber(e.target.value)} 
                          placeholder="e.g. 101" 
                          className="h-10"
                        />
                      </div>
                      <div className="relative py-2">
                        <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-muted-foreground/20" /></div>
                        <div className="relative flex justify-center text-[10px] uppercase font-bold text-muted-foreground"><span className="bg-background px-2">OR</span></div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="targetName">Student Full Name</Label>
                        <Input 
                          id="targetName" 
                          value={targetStudentName} 
                          onChange={(e) => setTargetStudentName(e.target.value)} 
                          placeholder="e.g. Alice Johnson" 
                          className="h-10"
                        />
                      </div>
                      <p className="text-[10px] text-muted-foreground italic mt-2">
                        Linking is optional but required to view your child's records.
                      </p>
                    </div>
                  )}

                  {role === 'TEACHER' && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="phone">Contact Number</Label>
                        <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} required className="h-11" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="subject">Subject Expertise</Label>
                        <Input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Mathematics" required className="h-11" />
                      </div>
                    </>
                  )}

                  {role === 'STUDENT' && (
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="class">Class/Grade</Label>
                        <Input id="class" value={className} onChange={(e) => setClassName(e.target.value)} required className="h-11" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="roll">Roll Number</Label>
                        <Input id="roll" value={rollNumber} onChange={(e) => setRollNumber(e.target.value)} required className="h-11" />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button className="w-full font-black h-12 text-md shadow-lg" type="submit" disabled={loading}>
              {loading ? <Loader2 className="animate-spin mr-2" /> : null}
              {mode === 'login' ? "Access Dashboard" : "Establish Profile"}
            </Button>
            <Button variant="ghost" className="w-full text-xs font-bold uppercase tracking-widest opacity-60" type="button" onClick={() => {
              setMode(mode === 'login' ? 'signup' : 'login');
              setError(null);
            }}>
              {mode === 'login' ? "New User Registration" : "Return to Authentication"}
            </Button>
          </CardFooter>
        </form>
      </Card>
      
      <footer className="mt-12 text-center space-y-2 opacity-40">
        <p className="text-[10px] font-black uppercase tracking-[0.3em]">Powered by School Management System</p>
        <p className="text-[9px] font-bold">All Rights Reserved &copy; {new Date().getFullYear()} Dar Suhail Ashraf</p>
      </footer>
    </div>
  );
}
