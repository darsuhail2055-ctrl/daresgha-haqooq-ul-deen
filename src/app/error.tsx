
'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertCircle, RefreshCcw, Home } from 'lucide-react';
import Link from 'next/link';

/**
 * Global Error Boundary for Next.js 15 App Router.
 * Provides a hardened, user-friendly recovery screen.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an external service or console for monitoring
    console.error('PROD_ERROR_BOUNDARY:', {
      message: error.message,
      digest: error.digest,
      stack: error.stack,
    });
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <div className="max-w-md w-full text-center space-y-8 animate-in fade-in zoom-in duration-300">
        <div className="relative mx-auto w-24 h-24">
          <div className="absolute inset-0 bg-destructive/20 rounded-full animate-pulse"></div>
          <div className="relative z-10 w-full h-full bg-destructive/10 text-destructive rounded-full flex items-center justify-center">
            <AlertCircle size={48} />
          </div>
        </div>
        
        <div className="space-y-3">
          <h1 className="text-3xl font-extrabold tracking-tight text-primary">Oops! Something snapped.</h1>
          <p className="text-muted-foreground text-sm leading-relaxed">
            ScholarLite encountered an unexpected issue. Don't worry, your data is safe. 
            We've logged the incident and are looking into it.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <Button onClick={() => reset()} className="w-full font-bold h-12 shadow-lg hover:shadow-xl transition-all">
            <RefreshCcw size={18} className="mr-2" />
            Reload Component
          </Button>
          <Button variant="outline" className="w-full h-12" asChild>
            <Link href="/dashboard">
              <Home size={18} className="mr-2" />
              Back to Dashboard
            </Link>
          </Button>
        </div>

        <div className="pt-8 text-[10px] text-muted-foreground font-mono uppercase tracking-widest opacity-50">
          Error Digest: {error.digest || 'Internal Runtime Failure'}
        </div>
      </div>
    </div>
  );
}
