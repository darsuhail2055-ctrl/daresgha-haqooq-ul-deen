
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { GraduationCap, ShieldCheck, UserCircle, Loader2, AlertCircle, Mail, MessageSquare, KeyRound } from 'lucide-react';
import { useAuth, useUser, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, sendPasswordResetEmail, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

const PRIMARY_ADMIN_EMAIL = 'darsuhail2055@gmail.com';

export default function LoginPage() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [supportLoading, setSupportLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  
  const [supportForm, setSupportForm] = useState({
    name: '',
    email: '',
    subject: 'Support Request',
    message: ''
  });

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
    
    if (!auth) {
      handleDemoLogin();
      return;
    }
    
    setLoading(true);
    try {
      if (mode === 'login') {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const firebaseUser = userCredential.user;
        
        // Ensure Primary Admin role persists on every login for the specific email
        if (db && firebaseUser.email === PRIMARY_ADMIN_EMAIL) {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          setDoc(userDocRef, {
            id: firebaseUser.uid,
            name: name || firebaseUser.displayName || 'Primary Admin',
            email: firebaseUser.email,
            role: 'PRIMARY_ADMIN',
          }, { merge: true });
        }
        
        toast({ title: "Welcome back!", description: "Successfully signed in." });
      } else {
        if (!name) {
          toast({ variant: "destructive", title: "Missing Name", description: "Please enter your full name." });
          setLoading(false);
          return;
        }
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const firebaseUser = userCredential.user;
        
        if (db) {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userData = {
            id: firebaseUser.uid,
            name: name,
            email: email,
            role: email === PRIMARY_ADMIN_EMAIL ? 'PRIMARY_ADMIN' : 'STUDENT',
          };
          
          setDoc(userDocRef, userData)
            .catch(async (err) => {
              const permissionError = new FirestorePermissionError({
                path: userDocRef.path,
                operation: 'create',
                requestResourceData: userData,
              });
              errorEmitter.emit('permission-error', permissionError);
            });
        }
        toast({ title: "Account Created", description: "Your profile has been successfully set up." });
      }
      router.push('/dashboard');
    } catch (error: any) {
      console.error("Auth error:", error);
      let message = "An error occurred. Please try again.";
      if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        message = "Invalid credentials. Please check your email and password.";
      } else if (error.code === 'auth/email-already-in-use') {
        message = "This email is already registered.";
      }
      
      toast({
        variant: "destructive",
        title: mode === 'login' ? "Login Failed" : "Sign Up Failed",
        description: message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = () => {
    localStorage.setItem('scholarlite_demo_session', 'true');
    window.dispatchEvent(new Event('storage'));
    router.push('/dashboard');
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail) return;

    setResetLoading(true);
    if (!auth) {
      setTimeout(() => {
        toast({ title: "Demo Mode", description: "Reset email simulation complete." });
        setResetLoading(false);
        setIsResetOpen(false);
      }, 800);
      return;
    }

    try {
      await sendPasswordResetEmail(auth, resetEmail);
      toast({ title: "Reset Email Sent", description: "Please check your inbox." });
      setIsResetOpen(false);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Reset Failed", description: error.message });
    } finally {
      setResetLoading(false);
    }
  };

  const handleContactAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportForm.name || !supportForm.email || !supportForm.message) return;

    setSupportLoading(true);
    if (!db) {
      setTimeout(() => {
        setIsContactOpen(false);
        setSupportLoading(false);
      }, 800);
      return;
    }

    const messageId = `msg_${Date.now()}`;
    const docRef = doc(db, 'support_messages', messageId);
    const payload = { ...supportForm, id: messageId, timestamp: new Date().toISOString() };

    setDoc(docRef, payload)
      .then(() => {
        toast({ title: "Message Sent", description: "Admin will review shortly." });
        setIsContactOpen(false);
      })
      .catch(async (error) => {
        const permissionError = new FirestorePermissionError({
          path: docRef.path,
          operation: 'create',
          requestResourceData: payload,
        });
        errorEmitter.emit('permission-error', permissionError);
      })
      .finally(() => setSupportLoading(false));
  };

  if (userLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="mb-10 flex flex-col items-center text-center space-y-3">
        <div className="w-20 h-20 bg-primary rounded-3xl flex items-center justify-center text-primary-foreground shadow-2xl">
          <GraduationCap size={48} />
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight text-primary">ScholarLite</h1>
      </div>

      <Card className="w-full max-w-md border-none shadow-2xl bg-card/80 backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-center">
            {mode === 'login' ? 'Login' : 'Create Account'}
          </CardTitle>
          <CardDescription className="text-center">
            Professional school management platform
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleAuth}>
          <CardContent className="space-y-4">
            {mode === 'signup' && (
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <div className="relative">
                  <UserCircle className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                  <Input id="name" type="text" placeholder="John Doe" className="pl-10" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                <Input id="email" type="email" placeholder="admin@scholarlite.edu" className="pl-10" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="pl-10" />
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4 pb-8">
            <Button className="w-full font-bold h-12" type="submit" disabled={loading}>
              {loading && <Loader2 className="animate-spin mr-2" size={20} />}
              {mode === 'login' ? "Sign In" : "Create Account"}
            </Button>
            
            <Button variant="ghost" size="sm" type="button" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
              {mode === 'login' ? "Need an account? Sign Up" : "Have an account? Login"}
            </Button>

            <div className="flex items-center justify-center gap-4 pt-4 border-t w-full">
              <Dialog open={isResetOpen} onOpenChange={setIsResetOpen}>
                <DialogTrigger asChild>
                  <button type="button" className="text-xs text-muted-foreground hover:text-primary">Forgot Password?</button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Reset Password</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <Input placeholder="your@email.com" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} />
                    <Button onClick={handleResetPassword} disabled={resetLoading}>Send Reset Link</Button>
                  </div>
                </DialogContent>
              </Dialog>
              <div className="w-px h-3 bg-border"></div>
              <Dialog open={isContactOpen} onOpenChange={setIsContactOpen}>
                <DialogTrigger asChild>
                  <button type="button" className="text-xs text-muted-foreground hover:text-primary">Support Desk</button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Contact Admin</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <Input placeholder="Your Name" value={supportForm.name} onChange={(e) => setSupportForm({...supportForm, name: e.target.value})} />
                    <Input placeholder="Your Email" value={supportForm.email} onChange={(e) => setSupportForm({...supportForm, email: e.target.value})} />
                    <Textarea placeholder="How can we help?" value={supportForm.message} onChange={(e) => setSupportForm({...supportForm, message: e.target.value})} />
                    <Button onClick={handleContactAdmin} disabled={supportLoading}>Send Message</Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
