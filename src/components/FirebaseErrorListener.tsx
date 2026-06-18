'use client';

import { useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { useToast } from '@/hooks/use-toast';
import { getAuth } from 'firebase/auth';

/**
 * Centrally listens for Firestore permission errors and logs detailed diagnostic information.
 * Only logs to console in development and shows a user-friendly toast.
 */
export function FirebaseErrorListener() {
  const { toast } = useToast();

  useEffect(() => {
    const handlePermissionError = (error: FirestorePermissionError) => {
      const auth = typeof window !== 'undefined' ? getAuth() : null;
      const currentUser = auth?.currentUser;
      const uid = currentUser?.uid || 'UNAUTHENTICATED';
      
      if (process.env.NODE_ENV === 'development') {
        console.warn(`🛡️ FIRESTORE PERMISSION DENIED: [${error.context.operation}] at [${error.context.path}] for User [${uid}]`);
      }

      toast({
        variant: 'destructive',
        title: 'Access Restointed',
        description: `Permission denied for ${error.context.operation} at ${error.context.path}. Syncing session...`,
      });
    };

    errorEmitter.on('permission-error', handlePermissionError);
    return () => {
      errorEmitter.off('permission-error', handlePermissionError);
    };
  }, [toast]);

  return null;
}
