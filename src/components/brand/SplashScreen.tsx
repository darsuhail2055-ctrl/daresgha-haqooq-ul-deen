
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
      "fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black transition-opacity duration-1000",
      !isVisible && "opacity-0 pointer-events-none"
    )}>
      <div className="animate-in fade-in zoom-in duration-1000 flex flex-col items-center text-center">
        <Logo size={140} showText={false} className="mb-8" />
        <h1 className="text-4xl font-black text-white tracking-tighter mb-2 uppercase italic selection:bg-primary/30">
          School Management System
        </h1>
        <div className="space-y-1">
          <p className="text-[10px] font-black uppercase tracking-[0.5em] text-primary">
            Scholar<span className="text-white">Lite</span>
          </p>
          <p className="text-[9px] font-black uppercase tracking-[0.3em] text-muted-foreground opacity-60">
            Developer: Dar Suhail Ashraf
          </p>
        </div>
        
        <div className="mt-16 w-64 h-1.5 bg-white/5 rounded-full overflow-hidden shadow-[0_0_15px_rgba(0,0,0,1)]">
          <div className="h-full bg-primary animate-[loading_2s_ease-in-out_infinite] shadow-[0_0_15px_rgba(255,0,0,0.5)]" />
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
