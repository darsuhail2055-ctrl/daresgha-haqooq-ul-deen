
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { GraduationCap, ShieldCheck, UserCircle, Loader2, AlertCircle, Mail, MessageSquare, KeyRound } from 'lucide-react';
import { useAuth, useUser, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, sendPasswordResetEmail, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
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
        
        // Primary Admin check on login to ensure role persistence
        if (db && firebaseUser.email === PRIMARY_ADMIN_EMAIL) {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userData = {
            id: firebaseUser.uid,
            name: name || firebaseUser.displayName || 'Suhail Admin',
            email: firebaseUser.email,
            role: 'ADMIN',
          };
          setDoc(userDocRef, userData, { merge: true });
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
            role: email === PRIMARY_ADMIN_EMAIL ? 'ADMIN' : 'STUDENT',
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
      if (error.code === 'auth/user-not-found') message = "No account found with this email.";
      if (error.code === 'auth/wrong-password') message = "Incorrect password.";
      if (error.code === 'auth/invalid-email') message = "The email address is invalid.";
      if (error.code === 'auth/email-already-in-use') message = "This email is already registered.";
      if (error.code === 'auth/weak-password') message = "Password should be at least 6 characters.";
      if (error.code === 'auth/invalid-credential') message = "Invalid credentials. Please check your email and password.";
      if (error.code === 'auth/configuration-not-found') {
        message = "Email/Password authentication is not enabled in the Firebase Console.";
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
    if (!resetEmail) {
      toast({ variant: "destructive", title: "Missing Email", description: "Please enter your email address." });
      return;
    }

    setResetLoading(true);
    if (!auth) {
      setTimeout(() => {
        toast({
          title: "Demo Mode Success",
          description: "In production, a password reset email would be sent to " + resetEmail,
        });
        setResetLoading(false);
        setIsResetOpen(false);
        setResetEmail('');
      }, 1000);
      return;
    }

    try {
      await sendPasswordResetEmail(auth, resetEmail);
      toast({
        title: "Reset Email Sent",
        description: "Please check your inbox for the reset link.",
      });
      setIsResetOpen(false);
      setResetEmail('');
    } catch (error: any) {
      let message = "Could not send reset email. Please try again.";
      if (error.code === 'auth/user-not-found') message = "No account found with this email.";
      if (error.code === 'auth/invalid-email') message = "The email address is invalid.";
      if (error.code === 'auth/configuration-not-found') {
        message = "Email/Password authentication is not enabled in the Firebase Console.";
      }
      
      toast({
        variant: "destructive",
        title: "Reset Failed",
        description: message,
      });
    } finally {
      setResetLoading(false);
    }
  };

  const handleContactAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportForm.name || !supportForm.email || !supportForm.message) {
      toast({ variant: "destructive", title: "Missing Fields", description: "Please fill out all required fields." });
      return;
    }

    setSupportLoading(true);

    if (!db) {
      setTimeout(() => {
        toast({ title: "Message Simulation", description: "Firebase not configured. Message would be stored in Firestore." });
        setSupportLoading(false);
        setIsContactOpen(false);
      }, 800);
      return;
    }

    const messageId = `msg_${Date.now()}`;
    const docRef = doc(db, 'support_messages', messageId);
    const payload = {
      ...supportForm,
      id: messageId,
      timestamp: new Date().toISOString()
    };

    setDoc(docRef, payload)
      .then(() => {
        toast({ title: "Message Sent", description: "An administrator will review your request shortly." });
        setIsContactOpen(false);
        setSupportForm({ name: '', email: '', subject: 'Support Request', message: '' });
      })
      .catch(async (error) => {
        const permissionError = new FirestorePermissionError({
          path: docRef.path,
          operation: 'create',
          requestResourceData: payload,
        });
        errorEmitter.emit('permission-error', permissionError);
      })
      .finally(() => {
        setSupportLoading(false);
      });
  };

  if (userLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center space-y-4">
        <Loader2 className="animate-spin text-primary" size={40} />
        <p className="text-sm text-muted-foreground animate-pulse">Initializing ScholarLite...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="mb-10 flex flex-col items-center text-center space-y-3">
        <div className="w-20 h-20 bg-primary rounded-3xl flex items-center justify-center text-primary-foreground shadow-2xl shadow-primary/30 transform hover:scale-105 transition-transform duration-300">
          <GraduationCap size={48} />
        </div>
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-primary">ScholarLite</h1>
          <p className="text-muted-foreground max-w-xs mt-2">Professional school management platform.</p>
        </div>
      </div>

      {!auth && (
        <Alert className="max-w-md mb-8 border-amber-200 bg-amber-50/50 backdrop-blur-sm">
          <AlertCircle className="h-4 w-4 text-amber-600" />
          <AlertTitle className="text-amber-800 font-bold">Development Mode</AlertTitle>
          <AlertDescription className="text-amber-700 text-xs">
            Firebase is not configured. Using Demo Mode for evaluation.
          </AlertDescription>
        </Alert>
      )}

      <Card className="w-full max-w-md border-none shadow-2xl bg-card/80 backdrop-blur-xl">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">
            {mode === 'login' ? 'Login' : 'Create Account'}
          </CardTitle>
          <CardDescription className="text-center">
            {mode === 'login' ? 'Access your administrative dashboard' : 'Register your profile'}
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleAuth}>
          <CardContent className="space-y-4">
            {auth ? (
              <>
                {mode === 'signup' && (
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <div className="relative">
                      <UserCircle className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                      <Input 
                        id="name" 
                        type="text" 
                        placeholder="John Doe" 
                        className="pl-10 h-11"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required={mode === 'signup'} 
                      />
                    </div>
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                    <Input 
                      id="email" 
                      type="email" 
                      placeholder="admin@scholarlite.edu" 
                      className="pl-10 h-11"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                    <Input 
                      id="password" 
                      type="password" 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required 
                      className="pl-10 h-11"
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="py-6 text-center">
                <p className="text-sm text-muted-foreground italic bg-muted/50 p-4 rounded-lg">
                  Simulation environment ready. Clicking sign-in will generate a secure local session.
                </p>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-4 pb-8">
            <Button className="w-full font-bold h-12 text-base shadow-lg" type="submit" disabled={loading}>
              {loading && <Loader2 className="animate-spin mr-2" size={20} />}
              {auth ? (mode === 'login' ? (loading ? "Authenticating..." : "Sign In") : "Create Account") : "Launch Demo Portal"}
            </Button>
            
            <div className="flex flex-col gap-2 w-full pt-4 border-t border-border">
              <Button 
                variant="ghost" 
                size="sm" 
                type="button" 
                className="text-primary font-semibold"
                onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
              >
                {mode === 'login' ? "Don't have an account? Sign Up" : "Already have an account? Login"}
              </Button>

              <div className="flex items-center justify-center gap-4">
                <Dialog open={isResetOpen} onOpenChange={setIsResetOpen}>
                  <DialogTrigger asChild>
                    <button type="button" className="text-xs text-muted-foreground hover:text-primary transition-all">Forgot Password?</button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2 text-xl font-bold">
                        <KeyRound className="text-primary" size={20} />
                        Reset Password
                      </DialogTitle>
                      <DialogDescription className="text-muted-foreground mt-2">
                        We'll send a password recovery link to your email.
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleResetPassword} className="grid gap-4 py-6">
                      <div className="grid gap-2">
                        <Label htmlFor="reset-email">Account Email</Label>
                        <Input 
                          id="reset-email" 
                          type="email"
                          value={resetEmail} 
                          onChange={(e) => setResetEmail(e.target.value)}
                          placeholder="your-email@example.com" 
                          required 
                          className="h-11"
                        />
                      </div>
                      <Button type="submit" disabled={resetLoading} className="w-full h-11 font-bold">
                        {resetLoading && <Loader2 className="animate-spin mr-2" size={18} />}
                        Send Reset Link
                      </Button>
                      <DialogFooter>
                        <Button type="button" variant="ghost" onClick={() => setIsResetOpen(false)} className="w-full">Cancel</Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>

                <div className="w-px h-3 bg-border"></div>

                <Dialog open={isContactOpen} onOpenChange={setIsContactOpen}>
                  <DialogTrigger asChild>
                    <button type="button" className="text-xs text-muted-foreground hover:text-primary transition-all">Support Desk</button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2 text-xl font-bold">
                        <MessageSquare className="text-primary" size={20} />
                        Support Request
                      </DialogTitle>
                      <DialogDescription className="text-muted-foreground mt-2">
                        Send a message directly to the administrator.
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleContactAdmin} className="grid gap-4 py-6">
                      <div className="grid gap-2">
                        <Label htmlFor="support-name">Your Name</Label>
                        <Input 
                          id="support-name" 
                          value={supportForm.name} 
                          onChange={(e) => setSupportForm({...supportForm, name: e.target.value})}
                          placeholder="John Doe" 
                          required 
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="support-email">Contact Email</Label>
                        <Input 
                          id="support-email" 
                          type="email"
                          value={supportForm.email} 
                          onChange={(e) => setSupportForm({...supportForm, email: e.target.value})}
                          placeholder="jdoe@example.com" 
                          required 
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="support-message">Message Details</Label>
                        <Textarea 
                          id="support-message" 
                          value={supportForm.message} 
                          onChange={(e) => setSupportForm({...supportForm, message: e.target.value})}
                          placeholder="Describe the issue you're facing..." 
                          className="min-h-[120px]"
                          required 
                        />
                      </div>
                      <div className="flex flex-col gap-3 pt-4">
                        <Button type="submit" disabled={supportLoading} className="w-full h-11 font-bold">
                          {supportLoading && <Loader2 className="animate-spin mr-2" size={18} />}
                          Send Request
                        </Button>
                        <DialogFooter>
                          <Button type="button" variant="ghost" onClick={() => setIsContactOpen(false)} className="w-full">Cancel</Button>
                        </DialogFooter>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
