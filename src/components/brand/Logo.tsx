
'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  showText?: boolean;
  creditClassName?: string;
  size?: number;
}

export function Logo({ className, showText = true, creditClassName, size = 48 }: LogoProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full drop-shadow-sm"
        >
          {/* Shield Base (Security) */}
          <path
            d="M50 5L15 20V45C15 65 30 85 50 95C70 85 85 65 85 45V20L50 5Z"
            fill="currentColor"
            className="text-primary"
          />
          {/* School Building Outline (Institution) */}
          <path
            d="M35 60H65V75H35V60ZM40 65V70H45V65H40ZM55 65V70H60V65H55Z"
            fill="white"
            fillOpacity="0.4"
          />
          {/* Open Book (Knowledge) */}
          <path
            d="M30 40C30 38 32 36 34 36H50V58H34C31 58 30 56 30 54V40Z"
            fill="white"
          />
          <path
            d="M70 40C70 38 68 36 66 36H50V58H66C69 58 70 56 70 54V40Z"
            fill="white"
            fillOpacity="0.9"
          />
          {/* Graduation Cap (Achievement) */}
          <path
            d="M50 22L25 32L50 42L75 32L50 22Z"
            fill="white"
          />
          <path
            d="M70 34V45"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="70" cy="46" r="2" fill="white" />
        </svg>
      </div>
      
      {showText && (
        <div className="flex flex-col">
          <span className="font-extrabold text-xl tracking-tight leading-none text-primary">
            School Management System
          </span>
          <span className={cn("text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground mt-1", creditClassName)}>
            Developer Dar Suhail Ashraf
          </span>
        </div>
      )}
    </div>
  );
}
