'use client';

import { useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { useToast } from '@/hooks/use-toast';
import { getAuth } from 'firebase/auth';

export function FirebaseErrorListener() {
  const { toast } = useToast();

  useEffect(() => {
    const handlePermissionError = (error: FirestorePermissionError) => {
      const auth = typeof window !== 'undefined' ? getAuth() : null;
      const uid = auth?.currentUser?.uid || 'anonymous';

      // Detailed logging for developers
      if (process.env.NODE_ENV === 'development') {
        console.group('🔥 Firestore Permission Denied');
        console.error('Operation:', error.context.operation);
        console.error('Path:', error.context.path);
        console.error('User UID:', uid);
        if (error.context.requestResourceData) {
          console.error('Payload:', error.context.requestResourceData);
        }
        console.groupEnd();
      }

      // Surface a clean error to the user via a toast.
      toast({
        variant: 'destructive',
        title: 'Access Denied',
        description: `You don't have permission to ${error.context.operation} data at this location.`,
      });
    };

    errorEmitter.on('permission-error', handlePermissionError);
    return () => {
      errorEmitter.off('permission-error', handlePermissionError);
    };
  }, [toast]);

  return null;
}