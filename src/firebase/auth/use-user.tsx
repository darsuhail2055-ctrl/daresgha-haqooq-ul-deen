
'use client';

import { useState, useEffect } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { useAuth } from '../provider';

/**
 * Hook to manage and return the currently authenticated Firebase user.
 * Provides a mock user if Firebase is not configured (Development Fallback).
 */
export function useUser() {
  const auth = useAuth();
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Development Fallback: If auth is unavailable, check if we've "logged in" via demo mode
    if (!auth) {
      const isDemoSession = typeof window !== 'undefined' && localStorage.getItem('scholarlite_demo_session') === 'true';
      if (isDemoSession) {
        setUser({
          uid: 'dev-admin',
          email: 'admin@scholarlite.edu',
          displayName: 'ScholarLite Admin',
          role: 'ADMIN' // Explicitly add role for mock user
        } as any);
      }
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [auth]);

  return { user, loading };
}
