
'use client';

import { useState, useEffect } from 'react';
import {
  Query,
  onSnapshot,
  DocumentData,
  CollectionReference,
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

  useEffect(() => {
    if (!query) {
      setLoading(false);
      setData(null);
      return;
    }

    // Extract the path for diagnostic logging
    // CollectionReference has .path, Query objects might not directly
    let collectionPath = 'unknown_collection';
    try {
      // In Firebase v9 SDK, query objects have a 'converter' or 'type' but path is nested
      // @ts-ignore - access internal path for debugging purposes
      collectionPath = (query as any).path || (query as any)._query?.path?.segments?.join('/') || 'collection';
    } catch (e) {
      console.warn('Could not resolve collection path for logging', e);
    }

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
        // Create the rich, contextual error asynchronously.
        const permissionError = new FirestorePermissionError({
          path: collectionPath,
          operation: 'list',
        });
        
        // Emit the error with the global error emitter
        errorEmitter.emit('permission-error', permissionError);
        
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [query]);

  return { data, loading, error };
}
