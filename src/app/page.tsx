
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { GraduationCap, ShieldCheck, UserCircle, Loader2, Play } from 'lucide-react';
import { useAuth, useUser } from '@/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const auth = useAuth();
  const { user, loading: userLoading } = useUser();
  const { toast } = useToast();

  useEffect(() => {
    // In development mode (no auth instance), useUser returns a mock user immediately.
    // However, we want to stay on the login page until the user clicks "Launch Demo"
    // unless they are already "logged in" via Firebase.
    if (!userLoading && user && auth) {
      router.push('/dashboard');
    }
  }, [user, userLoading, router, auth]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) {
      toast({
        variant: "destructive",
        title: "Configuration Missing",
        description: "Please use Demo Mode or configure Firebase environment variables.",
      });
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

  const handleLaunchDemo = () => {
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
                <input 
                  id="email" 
                  type="email" 
                  placeholder="admin@scholarlite.edu" 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm pl-10"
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
                <input 
                  id="password" 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm pl-10"
                />
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button className="w-full font-semibold h-11" type="submit" disabled={loading}>
              {loading ? "Authenticating..." : "Sign In"}
            </Button>
            
            {!auth && (
              <Button variant="secondary" className="w-full gap-2 font-bold" onClick={handleLaunchDemo} type="button">
                <Play size={16} fill="currentColor" />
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
