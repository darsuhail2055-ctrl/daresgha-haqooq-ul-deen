'use client';

import { useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { useToast } from '@/hooks/use-toast';

export function FirebaseErrorListener() {
  const { toast } = useToast();

  useEffect(() => {
    const handlePermissionError = (error: FirestorePermissionError) => {
      // Detailed logging for developers
      if (process.env.NODE_ENV === 'development') {
        console.group('🔥 Firestore Permission Denied');
        console.error('Operation:', error.context.operation);
        console.error('Path:', error.context.path);
        if (error.context.requestResourceData) {
          console.error('Payload:', error.context.requestResourceData);
        }
        console.groupEnd();
      }

      // Surface a clean error to the user via a toast.
      toast({
        variant: 'destructive',
        title: 'Access Denied',
        description: `You don't have permission to ${error.context.operation} at this location.`,
      });
    };

    errorEmitter.on('permission-error', handlePermissionError);
    return () => {
      errorEmitter.off('permission-error', handlePermissionError);
    };
  }, [toast]);

  return null;
}