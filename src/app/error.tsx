
'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertCircle, RefreshCcw } from 'lucide-react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Application Crash:', error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-md w-full text-center space-y-6 animate-in fade-in zoom-in duration-300">
        <div className="w-20 h-20 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mx-auto">
          <AlertCircle size={40} />
        </div>
        
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Something went wrong</h1>
          <p className="text-muted-foreground text-sm">
            An unexpected error occurred. We've logged the details and are working on it.
          </p>
        </div>

        {process.env.NODE_ENV === 'development' && (
          <div className="p-4 bg-muted rounded-lg text-left overflow-auto max-h-40">
            <p className="text-xs font-mono text-destructive break-all">{error.message}</p>
            {error.stack && (
              <pre className="mt-2 text-[10px] text-muted-foreground leading-tight">
                {error.stack.split('\n').slice(0, 5).join('\n')}
              </pre>
            )}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <Button onClick={() => reset()} className="w-full gap-2">
            <RefreshCcw size={16} />
            Try Again
          </Button>
          <Button variant="ghost" onClick={() => window.location.href = '/'} className="w-full">
            Return to Login
          </Button>
        </div>
      </div>
    </div>
  );
}
