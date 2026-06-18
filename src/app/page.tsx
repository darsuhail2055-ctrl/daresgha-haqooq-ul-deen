
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { GraduationCap, Loader2, ShieldCheck, AlertCircle } from 'lucide-react';
import { useAuth, useUser, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Role, Gender, User } from '@/lib/types';
import { FaceCapture } from '@/components/auth/FaceCapture';
import { verifyFace } from '@/ai/flows/verify-face-flow';

const PRIMARY_ADMIN_EMAIL = 'darsuhail2055@gmail.com';

export default function LoginPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [step, setStep] = useState<'info' | 'face'>('info');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  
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
  const [capturedFace, setCapturedFace] = useState<string | null>(null);

  // Login temp storage for student
  const [pendingStudentUser, setPendingStudentUser] = useState<User | null>(null);

  const router = useRouter();
  const auth = useAuth();
  const db = useFirestore();
  const { user, loading: userLoading } = useUser();
  const { toast } = useToast();

  useEffect(() => {
    if (!userLoading && user && step === 'info') {
      // If user is already logged in and not in middle of face verification, go to dashboard
      // But we need to check if it's a student who hasn't verified face in THIS session
      // For this MVP, we'll assume the initial redirect is fine if they were already authenticated
      router.push('/dashboard');
    }
  }, [user, userLoading, router, step]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !db) return;
    
    setLoading(true);
    try {
      if (mode === 'login') {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const firebaseUser = userCredential.user;
        
        // Fetch profile to check role
        const profileSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
        const profile = profileSnap.data() as User;

        if (profile?.role === 'STUDENT') {
          // Student requires face verification
          setPendingStudentUser(profile);
          setStep('face');
          setLoading(false);
        } else {
          toast({ title: "Welcome back!", description: "Successfully signed in." });
          router.push('/dashboard');
        }
      } else {
        // Signup - Step 1
        if (!name) {
          toast({ variant: "destructive", title: "Error", description: "Please enter your name." });
          setLoading(false);
          return;
        }

        if (role === 'STUDENT') {
          setStep('face');
          setLoading(false);
        } else {
          await finalizeSignup(null);
        }
      }
    } catch (error: any) {
      console.error("Auth error:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Authentication failed.",
      });
      setLoading(false);
    }
  };

  const finalizeSignup = async (faceData: string | null) => {
    if (!auth || !db) return;
    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;
      
      const finalRole = email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase() ? 'PRIMARY_ADMIN' : role;
      
      const userProfile: User = {
        id: firebaseUser.uid,
        name,
        email: email.toLowerCase(),
        role: finalRole,
        gender: finalRole === 'STUDENT' ? gender : undefined,
        phone: (finalRole === 'TEACHER' || finalRole === 'PARENT') ? phone : undefined,
        address: finalRole === 'PARENT' ? address : undefined,
        subject: finalRole === 'TEACHER' ? subject : undefined,
        qualification: finalRole === 'TEACHER' ? qualification : undefined,
        className: finalRole === 'STUDENT' ? className : undefined,
        rollNumber: finalRole === 'STUDENT' ? rollNumber : undefined,
        studentIds: [],
        faceData: faceData || undefined,
        isFaceEnrolled: !!faceData,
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
          faceData: faceData || undefined,
          isFaceEnrolled: !!faceData,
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
      toast({ variant: "destructive", title: "Signup Error", description: error.message });
      setLoading(false);
    }
  };

  const handleFaceVerification = async () => {
    if (!capturedFace) return;
    setLoading(true);

    try {
      if (mode === 'signup') {
        await finalizeSignup(capturedFace);
      } else {
        // Login verification
        if (!pendingStudentUser?.faceData) {
          toast({ variant: "destructive", title: "Access Denied", description: "Face data not found for this account. Please contact admin." });
          setLoading(false);
          return;
        }

        const result = await verifyFace({
          enrolledFaceDataUri: pendingStudentUser.faceData,
          capturedFaceDataUri: capturedFace
        });

        if (result.isMatch) {
          toast({ title: "Identity Verified", description: "Welcome back, student!" });
          router.push('/dashboard');
        } else {
          toast({ variant: "destructive", title: "Verification Failed", description: "Face does not match our records. Access denied." });
          // Log out user for security
          if (auth) await signOut(auth);
          setStep('info');
          setPendingStudentUser(null);
          setLoading(false);
        }
      }
    } catch (error: any) {
      toast({ variant: "destructive", title: "Verification Error", description: "An error occurred during face verification. Please try again." });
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
            {step === 'info' ? (mode === 'login' ? 'Welcome Back' : 'Create Account') : 'Face Verification'}
          </CardTitle>
          <CardDescription className="text-center">
            {step === 'info' 
              ? (mode === 'login' ? 'Login to access your dashboard' : 'Join our school community today')
              : 'Secure biometric authentication for student safety'}
          </CardDescription>
        </CardHeader>
        
        {step === 'info' ? (
          <form onSubmit={handleAuth}>
            <CardContent className="space-y-4">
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
                {mode === 'login' ? "Continue" : (role === 'STUDENT' ? "Continue to Face Setup" : "Register Profile")}
              </Button>
              <Button variant="ghost" className="w-full" type="button" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
                {mode === 'login' ? "New user? Create an account" : "Already have an account? Login"}
              </Button>
            </CardFooter>
          </form>
        ) : (
          <div className="p-6">
            <FaceCapture 
              onCapture={setCapturedFace} 
              title={mode === 'signup' ? "Enroll Your Face" : "Identity Check"}
              description={mode === 'signup' 
                ? "This photo will be used to verify your identity during future logins." 
                : "Please look directly at the camera to verify your identity."}
            />
            <div className="mt-8 space-y-4">
              <Button 
                onClick={handleFaceVerification} 
                className="w-full font-bold h-12 gap-2" 
                disabled={loading || !capturedFace}
              >
                {loading ? <Loader2 className="animate-spin" size={18} /> : <ShieldCheck size={18} />}
                {mode === 'signup' ? 'Complete Enrollment' : 'Verify and Sign In'}
              </Button>
              <Button 
                variant="ghost" 
                className="w-full" 
                onClick={() => {
                  setStep('info');
                  setCapturedFace(null);
                }}
                disabled={loading}
              >
                Go Back
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
