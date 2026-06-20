
'use client';

import { useState, useEffect, useRef } from 'react';
import {
  Query,
  onSnapshot,
  DocumentData,
} from 'firebase/firestore';
import { errorEmitter } from '../error-emitter';
import { FirestorePermissionError } from '../errors';

/**
 * Custom hook to subscribe to a Firestore collection or query.
 * Automatically emits diagnostic errors if permissions are denied.
 */
export function useCollection<T = DocumentData>(query: Query<T> | null) {
  const [data, setData] = useState<T[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const lastQueryKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!query) {
      setLoading(false);
      setData(null);
      return;
    }

    // Extract a simple path for diagnostic logging and deduplication
    let collectionPath = 'unknown_collection';
    try {
      // @ts-ignore - access internal path for debugging purposes
      collectionPath = (query as any).path || (query as any)._query?.path?.segments?.join('/') || 'collection';
    } catch (e) {
      // Silent catch for path resolution
    }

    // Use path as a key for basic stability check
    const queryKey = collectionPath;
    if (lastQueryKeyRef.current === queryKey && !loading && data !== null) {
      return;
    }
    lastQueryKeyRef.current = queryKey;

    if (process.env.NODE_ENV === 'development') {
      console.log(`[Firestore Query] STARTING: ${collectionPath}`);
    }

    setLoading(true);
    const unsubscribe = onSnapshot(
      query,
      (snapshot) => {
        const items = snapshot.docs.map((doc) => ({
          ...doc.data(),
          id: doc.id,
        })) as T[];
        setData(items);
        setLoading(false);
        setError(null);
      },
      async (err: any) => {
        if (err.code === 'permission-denied') {
          const permissionError = new FirestorePermissionError({
            path: collectionPath,
            operation: 'list',
          });
          errorEmitter.emit('permission-error', permissionError);
        } else if (process.env.NODE_ENV === 'development') {
          console.warn(`[Firestore Query] Operational error (non-permission): ${err.message}`);
        }
        
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [query]);

  return { data, loading, error };
}
