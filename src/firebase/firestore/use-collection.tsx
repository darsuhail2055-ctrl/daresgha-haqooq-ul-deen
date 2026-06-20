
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
  const lastQueryRef = useRef<string | null>(null);

  useEffect(() => {
    if (!query) {
      setLoading(false);
      setData(null);
      return;
    }

    // Extract the path for diagnostic logging
    let collectionPath = 'unknown_collection';
    try {
      // @ts-ignore - access internal path for debugging purposes
      collectionPath = (query as any).path || (query as any)._query?.path?.segments?.join('/') || 'collection';
    } catch (e) {
      // Silent catch for path resolution
    }

    // Prevent re-triggering for the exact same query reference if we already have data
    // This helps with unstable query references even if useMemoFirebase is missed
    const queryKey = `${collectionPath}-${JSON.stringify((query as any)._query || {})}`;
    if (lastQueryRef.current === queryKey && !loading) {
      return;
    }
    lastQueryRef.current = queryKey;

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
      async (err) => {
        const permissionError = new FirestorePermissionError({
          path: collectionPath,
          operation: 'list',
        });
        
        errorEmitter.emit('permission-error', permissionError);
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [query]);

  return { data, loading, error };
}
