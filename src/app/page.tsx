
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, AlertCircle } from 'lucide-react';
import { useAuth, useUser, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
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
        
        // Check if user is deactivated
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
        // Signup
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
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;
      
      const finalRole = email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase() ? 'PRIMARY_ADMIN' : role;
      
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
        studentIds: [],
      };

      await setDoc(doc(db, 'users', firebaseUser.uid), userProfile);

      if (finalRole === 'STUDENT') {
        await setDoc(doc(db, 'students', firebaseUser.uid), {
          id: firebaseUser.uid,
          name,
          email: email.toLowerCase(),
          className,
          rollNumber,
          gender,
          section: 'A',
        });
      } else if (finalRole === 'PARENT') {
        await setDoc(doc(db, 'parents', firebaseUser.uid), {
          id: firebaseUser.uid,
          name,
          email: email.toLowerCase(),
          phone,
          address,
          studentIds: [],
        });
      }

      toast({ title: "Account Created", description: `Your profile as ${finalRole.replace('_', ' ')} has been set up.` });
      router.push('/dashboard');
    } catch (error: any) {
      setError(error.message);
      setLoading(false);
    }
  };

  if (userLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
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
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-muted-foreground opacity-70">
            Developer Dar Suhail Ashraf
          </p>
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
                <AlertTitle className="font-bold">Access Issue</AlertTitle>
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

                  {role === 'STUDENT' && (
                    <div className="space-y-2">
                      <Label>Gender</Label>
                      <RadioGroup value={gender} onValueChange={(v) => setGender(v as Gender)} className="flex gap-6 p-1">
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="Male" id="g-male" />
                          <Label htmlFor="g-male">Male</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="Female" id="g-female" />
                          <Label htmlFor="g-female">Female</Label>
                        </div>
                      </RadioGroup>
                    </div>
                  )}

                  {role === 'PARENT' && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="phone">Contact Number</Label>
                        <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} required className="h-11" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="address">Residential Address</Label>
                        <Input id="address" value={address} onChange={(e) => setAddress(e.target.value)} required className="h-11" />
                      </div>
                    </>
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
                      <div className="space-y-2">
                        <Label htmlFor="qualification">Professional Qualification</Label>
                        <Input id="qualification" value={qualification} onChange={(e) => setQualification(e.target.value)} placeholder="e.g. M.Sc, B.Ed" required className="h-11" />
                      </div>
                    </>
                  )}

                  {role === 'STUDENT' && (
                    <>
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
                    </>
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
        <p className="text-[10px] font-black uppercase tracking-[0.3em]">
          Powered by School Management System
        </p>
        <p className="text-[9px] font-bold">
          All Rights Reserved &copy; {new Date().getFullYear()} Dar Suhail Ashraf
        </p>
      </footer>
    </div>
  );
}
