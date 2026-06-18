
'use client';

import React, { useEffect, useState } from 'react';
import { Logo } from './Logo';
import { cn } from '@/lib/utils';

export function SplashScreen() {
  const [isVisible, setIsVisible] = useState(true);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    const timer = setTimeout(() => {
      setIsVisible(false);
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  if (!isMounted || !isVisible) return null;

  return (
    <div className={cn(
      "fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-background transition-opacity duration-1000",
      !isVisible && "opacity-0 pointer-events-none"
    )}>
      <div className="animate-in fade-in zoom-in duration-1000 flex flex-col items-center">
        <Logo size={120} showText={false} className="mb-6" />
        <h1 className="text-4xl font-black text-primary tracking-tighter mb-2">
          School Management System
        </h1>
        <p className="text-sm font-bold uppercase tracking-[0.3em] text-muted-foreground opacity-70">
          Developer Dar Suhail Ashraf
        </p>
        
        <div className="mt-12 w-48 h-1 bg-muted rounded-full overflow-hidden">
          <div className="h-full bg-primary animate-[loading_2s_ease-in-out_infinite]" />
        </div>
      </div>

      <style jsx global>{`
        @keyframes loading {
          0% { width: 0%; transform: translateX(-100%); }
          50% { width: 100%; transform: translateX(0%); }
          100% { width: 0%; transform: translateX(100%); }
        }
      `}</style>
    </div>
  );
}
