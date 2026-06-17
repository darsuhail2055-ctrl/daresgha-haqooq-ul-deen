'use client';

import { useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { useToast } from '@/hooks/use-toast';
import { getAuth } from 'firebase/auth';

/**
 * Centrally listens for Firestore permission errors and logs detailed diagnostic information.
 * This helps identify if errors occur because of missing auth state or incorrect rules.
 */
export function FirebaseErrorListener() {
  const { toast } = useToast();

  useEffect(() => {
    const handlePermissionError = (error: FirestorePermissionError) => {
      // Access the auth instance directly to check the real-time state
      const auth = typeof window !== 'undefined' ? getAuth() : null;
      const currentUser = auth?.currentUser;
      const uid = currentUser?.uid || 'UNAUTHENTICATED';
      const email = currentUser?.email || 'N/A';

      // Detailed logging for debugging
      console.group('🛡️ FIREBASE PERMISSION DENIED');
      console.error('Operation:', error.context.operation);
      console.error('Path:', error.context.path);
      console.error('User UID:', uid);
      console.error('User Email:', email);
      console.error('Auth Status:', currentUser ? 'Authenticated' : 'Unauthenticated');
      if (error.context.requestResourceData) {
        console.error('Payload:', error.context.requestResourceData);
      }
      console.groupEnd();

      // Surface a clean error to the user via a toast.
      toast({
        variant: 'destructive',
        title: 'Access Denied',
        description: `Permission denied: ${error.context.operation} at ${error.context.path}. (User: ${uid})`,
      });
    };

    errorEmitter.on('permission-error', handlePermissionError);
    return () => {
      errorEmitter.off('permission-error', handlePermissionError);
    };
  }, [toast]);

  return null;
}
