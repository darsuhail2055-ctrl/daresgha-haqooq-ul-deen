
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { GraduationCap, Loader2, AlertCircle } from 'lucide-react';
import { useAuth, useUser, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Role, Gender, User } from '@/lib/types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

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
      <div className="mb-8 flex flex-col items-center text-center space-y-2">
        <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center text-primary-foreground shadow-lg">
          <GraduationCap size={36} />
        </div>
        <h1 className="text-3xl font-bold text-primary">ScholarLite</h1>
        <p className="text-muted-foreground">Modern School Management</p>
      </div>

      <Card className="w-full max-w-lg shadow-xl border-none">
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-center">
            {mode === 'login' ? 'Welcome Back' : 'Create Account'}
          </CardTitle>
          <CardDescription className="text-center">
            {mode === 'login' ? 'Login to access your dashboard' : 'Join our school community today'}
          </CardDescription>
        </CardHeader>
        
        <form onSubmit={handleAuth}>
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>

            {mode === 'signup' && (
              <div className="space-y-6 pt-4 border-t">
                <div className="space-y-2">
                  <Label>Register As</Label>
                  <RadioGroup value={role} onValueChange={(v) => setRole(v as Role)} className="flex flex-wrap gap-4">
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="STUDENT" id="r-student" />
                      <Label htmlFor="r-student">Student</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="PARENT" id="r-parent" />
                      <Label htmlFor="r-parent">Parent</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="TEACHER" id="r-teacher" />
                      <Label htmlFor="r-teacher">Teacher</Label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="space-y-4 animate-in fade-in duration-300">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
                  </div>

                  {role === 'STUDENT' && (
                    <div className="space-y-2">
                      <Label>Gender</Label>
                      <RadioGroup value={gender} onValueChange={(v) => setGender(v as Gender)} className="flex gap-4">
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
                        <Label htmlFor="phone">Phone Number</Label>
                        <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} required />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="address">Address</Label>
                        <Input id="address" value={address} onChange={(e) => setAddress(e.target.value)} required />
                      </div>
                    </>
                  )}

                  {role === 'TEACHER' && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone Number</Label>
                        <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} required />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="subject">Subject Expertise</Label>
                        <Input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Mathematics" required />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="qualification">Qualification</Label>
                        <Input id="qualification" value={qualification} onChange={(e) => setQualification(e.target.value)} placeholder="e.g. M.Sc, B.Ed" required />
                      </div>
                    </>
                  )}

                  {role === 'STUDENT' && (
                    <>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="class">Class/Grade</Label>
                          <Input id="class" value={className} onChange={(e) => setClassName(e.target.value)} required />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="roll">Roll Number</Label>
                          <Input id="roll" value={rollNumber} onChange={(e) => setRollNumber(e.target.value)} required />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button className="w-full font-bold h-12" type="submit" disabled={loading}>
              {loading ? <Loader2 className="animate-spin mr-2" /> : null}
              {mode === 'login' ? "Login" : "Register Profile"}
            </Button>
            <Button variant="ghost" className="w-full" type="button" onClick={() => {
              setMode(mode === 'login' ? 'signup' : 'login');
              setError(null);
            }}>
              {mode === 'login' ? "New user? Create an account" : "Already have an account? Login"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
