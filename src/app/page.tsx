
"use client"

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { GraduationCap, ShieldCheck, UserCircle, AlertCircle, PlayCircle, Loader2 } from 'lucide-react';
import { useAuth, useUser } from '@/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function LoginPage() {
  const [email, setEmail] = useState('admin@scholarlite.edu');
  const [password, setPassword] = useState('password');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const auth = useAuth();
  const { user, loading: userLoading } = useUser();
  const { toast } = useToast();

  // If already logged in (or in demo mode), redirect to dashboard
  useEffect(() => {
    if (!userLoading && user) {
      router.push('/dashboard');
    }
  }, [user, userLoading, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) {
      router.push('/dashboard');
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

  const handleDemoMode = () => {
    router.push('/dashboard');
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
        <Alert variant="default" className="max-w-md mb-6 border-accent/50 bg-accent/5">
          <AlertCircle className="h-4 w-4 text-accent" />
          <AlertTitle className="text-accent">Development Mode</AlertTitle>
          <AlertDescription>
            Firebase is not configured. You can use the Demo Mode to explore the application features.
          </AlertDescription>
        </Alert>
      )}

      <Card className="w-full max-w-md border-none shadow-xl">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">Login</CardTitle>
          <CardDescription className="text-center">Enter your credentials to access your dashboard</CardDescription>
        </CardHeader>
        <form onSubmit={handleLogin}>
          <CardContent className="space-y-4">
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
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            {auth ? (
              <Button className="w-full font-semibold h-11" type="submit" disabled={loading}>
                {loading ? "Authenticating..." : "Sign In"}
              </Button>
            ) : (
              <Button className="w-full font-semibold h-11 bg-accent hover:bg-accent/90" type="button" onClick={handleDemoMode}>
                <PlayCircle className="mr-2" size={20} />
                Launch Demo Mode
              </Button>
            )}
            <div className="text-center text-xs text-muted-foreground">
              Forgot your password? <button type="button" className="text-primary hover:underline font-medium">Contact Admin</button>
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
