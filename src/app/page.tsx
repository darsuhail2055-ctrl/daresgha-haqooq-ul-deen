
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { GraduationCap, ShieldCheck, UserCircle, Loader2, AlertCircle, Mail, MessageSquare, KeyRound } from 'lucide-react';
import { useAuth, useUser, useFirestore } from '@/firebase';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

  // Redirect if already logged in
  useEffect(() => {
    if (!userLoading && user) {
      router.push('/dashboard');
    }
  }, [user, userLoading, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // If Firebase Auth is not configured, we use demo login
    if (!auth) {
      setLoading(true);
      setTimeout(() => {
        handleDemoLogin();
        setLoading(false);
      }, 800);
      return;
    }
    
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      toast({ title: "Welcome back!", description: "Successfully signed in." });
      router.push('/dashboard');
    } catch (error: any) {
      let message = "Invalid credentials. Please try again.";
      if (error.code === 'auth/user-not-found') message = "No account found with this email.";
      if (error.code === 'auth/wrong-password') message = "Incorrect password.";
      if (error.code === 'auth/invalid-email') message = "The email address is invalid.";
      
      toast({
        variant: "destructive",
        title: "Login Failed",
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
      // Demo mode fallback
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
      // Demo mode fallback
      setTimeout(() => {
        toast({
          title: "Message Simulation",
          description: "Firebase not configured. Message would be stored in Firestore.",
        });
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
        toast({
          title: "Message Sent",
          description: "An administrator will review your request shortly.",
        });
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

  const openMailTo = () => {
    window.location.href = "mailto:admin@scholarlite.edu?subject=Support Request&body=Hi Admin, I need help with my ScholarLite account...";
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
          <p className="text-muted-foreground max-w-xs mt-2">The stable, lightweight management platform for modern schools.</p>
        </div>
      </div>

      {!auth && (
        <Alert className="max-w-md mb-8 border-amber-200 bg-amber-50/50 backdrop-blur-sm">
          <AlertCircle className="h-4 w-4 text-amber-600" />
          <AlertTitle className="text-amber-800 font-bold">Development Mode</AlertTitle>
          <AlertDescription className="text-amber-700 text-xs">
            Firebase is not fully configured. Using localized Demo Mode for evaluation.
          </AlertDescription>
        </Alert>
      )}

      <Card className="w-full max-w-md border-none shadow-2xl bg-card/80 backdrop-blur-xl">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">Login</CardTitle>
          <CardDescription className="text-center">
            {auth ? 'Enter your credentials to access your dashboard' : 'Use the quick launch button below'}
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleLogin}>
          <CardContent className="space-y-4">
            {auth ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <UserCircle className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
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
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                  </div>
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
                  Simulation environment ready. Clicking sign-in will generate a secure local session for testing purposes.
                </p>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-5 pb-8">
            <Button className="w-full font-bold h-12 text-base shadow-lg hover:shadow-primary/20" type="submit" disabled={loading}>
              {loading && <Loader2 className="animate-spin mr-2" size={20} />}
              {auth ? (loading ? "Authenticating..." : "Sign In") : "Launch Demo Portal"}
            </Button>
            
            <div className="flex items-center justify-center gap-6 w-full pt-2 border-t border-border">
              <Dialog open={isResetOpen} onOpenChange={setIsResetOpen}>
                <DialogTrigger asChild>
                  <button type="button" className="text-xs text-primary hover:underline font-semibold transition-all">Forgot Password?</button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <KeyRound className="text-primary" size={20} />
                      Reset Password
                    </DialogTitle>
                    <DialogDescription>
                      We'll send a password recovery link to your account email.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleResetPassword} className="grid gap-4 py-4">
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
                  </form>
                </DialogContent>
              </Dialog>

              <div className="w-px h-3 bg-border"></div>

              <Dialog open={isContactOpen} onOpenChange={setIsContactOpen}>
                <DialogTrigger asChild>
                  <button type="button" className="text-xs text-primary hover:underline font-semibold transition-all">Support Desk</button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <MessageSquare className="text-primary" size={20} />
                      Support Request
                    </DialogTitle>
                    <DialogDescription>
                      Send a message directly to the system administrator.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleContactAdmin} className="grid gap-4 py-4">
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
                      <Button type="button" variant="outline" onClick={openMailTo} className="w-full h-11">
                        <Mail size={18} className="mr-2" />
                        Open Mail App
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </CardFooter>
        </form>
      </Card>

      <div className="mt-12 text-sm text-muted-foreground flex items-center gap-8 opacity-60">
        <span className="flex items-center gap-2 font-medium"><div className="w-1.5 h-1.5 rounded-full bg-primary"></div> Enterprise Grade</span>
        <span className="flex items-center gap-2 font-medium"><div className="w-1.5 h-1.5 rounded-full bg-primary"></div> End-to-End Encryption</span>
      </div>
    </div>
  );
}
