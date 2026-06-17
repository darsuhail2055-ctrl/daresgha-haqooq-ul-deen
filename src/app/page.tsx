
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
    subject: 'Password Recovery',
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) {
      handleDemoLogin();
      return;
    }
    
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.push('/dashboard');
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Login Failed",
        description: error.message || "Invalid credentials. Please try again.",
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
      toast({ variant: "destructive", title: "Missing Email", description: "Please enter your email address to receive a reset link." });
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
        description: "Password reset email sent. Please check your inbox for instructions.",
      });
      setIsResetOpen(false);
      setResetEmail('');
    } catch (error: any) {
      let message = "Could not send reset email. Please try again.";
      if (error.code === 'auth/user-not-found') message = "No account found with this email address.";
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
    setSupportLoading(true);

    if (!db) {
      toast({
        title: "Message Simulation",
        description: "Firebase is not configured. Message would be stored in Firestore.",
      });
      setSupportLoading(false);
      setIsContactOpen(false);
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
        setSupportForm({ name: '', email: '', subject: 'Password Recovery', message: '' });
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
    window.location.href = "mailto:admin@scholarlite.edu?subject=Support Request&body=Hi Admin, I need help with...";
  };

  if (userLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="mb-8 flex flex-col items-center text-center space-y-2">
        <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/20">
          <GraduationCap size={40} />
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight text-primary">ScholarLite</h1>
        <p className="text-muted-foreground max-w-xs">Secure, stable, and lightweight management for your school.</p>
      </div>

      {!auth && (
        <Alert className="max-w-md mb-6 border-amber-200 bg-amber-50">
          <AlertCircle className="h-4 w-4 text-amber-600" />
          <AlertTitle className="text-amber-800">Demo Mode Active</AlertTitle>
          <AlertDescription className="text-amber-700">
            Firebase is not configured. You can still use the app in demo mode.
          </AlertDescription>
        </Alert>
      )}

      <Card className="w-full max-w-md border-none shadow-xl">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">Login</CardTitle>
          <CardDescription className="text-center">
            {auth ? 'Enter your credentials to access your dashboard' : 'Use Demo Mode to explore the application'}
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
                      className="pl-10"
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
                      className="pl-10"
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="py-4 text-center text-sm text-muted-foreground italic">
                No setup required for Demo Mode. Just click below.
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button className="w-full font-semibold h-11" type="submit" disabled={loading}>
              {loading ? <Loader2 className="animate-spin mr-2" size={18} /> : null}
              {auth ? (loading ? "Authenticating..." : "Sign In") : "Launch Demo Mode"}
            </Button>
            
            <div className="text-center text-xs text-muted-foreground flex flex-col gap-2">
              <div className="flex items-center justify-center gap-2">
                <Dialog open={isResetOpen} onOpenChange={setIsResetOpen}>
                  <DialogTrigger asChild>
                    <button type="button" className="text-primary hover:underline font-medium">Forgot Password?</button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        <KeyRound className="text-primary" size={20} />
                        Reset Password
                      </DialogTitle>
                      <DialogDescription>
                        Enter your email address and we'll send you a link to reset your password.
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
                        />
                      </div>
                      <Button type="submit" disabled={resetLoading} className="w-full">
                        {resetLoading && <Loader2 className="animate-spin mr-2" size={16} />}
                        Send Reset Link
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
                <span className="text-muted-foreground">|</span>
                <Dialog open={isContactOpen} onOpenChange={setIsContactOpen}>
                  <DialogTrigger asChild>
                    <button type="button" className="text-primary hover:underline font-medium">Contact Admin</button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle>Contact Support</DialogTitle>
                      <DialogDescription>
                        Need help? Send a message to the school administrator.
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleContactAdmin} className="grid gap-4 py-4">
                      <div className="grid gap-2">
                        <Label htmlFor="support-name">Name</Label>
                        <Input 
                          id="support-name" 
                          value={supportForm.name} 
                          onChange={(e) => setSupportForm({...supportForm, name: e.target.value})}
                          placeholder="Your full name" 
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
                          placeholder="Where can we reach you?" 
                          required 
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="support-message">Message</Label>
                        <Textarea 
                          id="support-message" 
                          value={supportForm.message} 
                          onChange={(e) => setSupportForm({...supportForm, message: e.target.value})}
                          placeholder="Explain your issue..." 
                          className="min-h-[100px]"
                          required 
                        />
                      </div>
                      <div className="flex flex-col gap-2 pt-2">
                        <Button type="submit" disabled={supportLoading}>
                          {supportLoading && <Loader2 className="animate-spin mr-2" size={16} />}
                          <MessageSquare size={16} className="mr-2" />
                          Send Message
                        </Button>
                        <Button type="button" variant="outline" onClick={openMailTo}>
                          <Mail size={16} className="mr-2" />
                          Direct Email Support
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </CardFooter>
        </form>
      </Card>

      <div className="mt-8 text-sm text-muted-foreground flex items-center gap-6">
        <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-accent"></div> Fast</span>
        <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-accent"></div> Secure</span>
        <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-accent"></div> Modern</span>
      </div>
    </div>
  );
}
