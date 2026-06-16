
'use client';

import { useState, useEffect } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { useAuth } from '../provider';
import { currentUser } from '@/lib/mock-data';

/**
 * Hook to manage and return the currently authenticated Firebase user.
 * Falls back to a mock user in development mode if Firebase is not configured.
 */
export function useUser() {
  const auth = useAuth();
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // If auth is not available (Firebase not configured), provide mock user
    if (!auth) {
      setUser(currentUser as unknown as FirebaseUser);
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
