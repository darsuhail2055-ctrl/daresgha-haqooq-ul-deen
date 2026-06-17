
'use client';

import { useState, useEffect } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { useAuth } from '../provider';

/**
 * Hook to manage and return the currently authenticated Firebase user.
 * Provides a mock user if Firebase is not configured (Demo/Development Mode).
 */
export function useUser() {
  const auth = useAuth();
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // If auth is unavailable, check for a demo session
    if (!auth) {
      const checkDemoSession = () => {
        const isDemoSession = typeof window !== 'undefined' && localStorage.getItem('scholarlite_demo_session') === 'true';
        if (isDemoSession) {
          setUser({
            uid: 'dev-admin',
            email: 'admin@scholarlite.edu',
            displayName: 'ScholarLite Admin',
            role: 'ADMIN'
          } as any);
        } else {
          setUser(null);
        }
        setLoading(false);
      };

      // Delay slightly to feel natural and ensure providers are ready
      const timeout = setTimeout(checkDemoSession, 100);
      
      // Listen for storage changes to handle "Demo Login" button clicks reactively
      window.addEventListener('storage', checkDemoSession);
      return () => {
        clearTimeout(timeout);
        window.removeEventListener('storage', checkDemoSession);
      };
    }

    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    }, (error) => {
      console.error("Auth state change error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [auth]);

  return { user, loading };
}
