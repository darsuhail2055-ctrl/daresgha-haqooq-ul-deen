'use client';

import { useState, useEffect } from 'react';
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

  useEffect(() => {
    if (!query) {
      setLoading(false);
      setData(null);
      return;
    }

    // Extract the path for diagnostic logging
    let collectionPath = 'unknown';
    try {
      // Attempt to extract path from internal query object for debugging
      // @ts-ignore - access internal path if possible
      collectionPath = query.path || query._query?.path?.toString() || 'collection';
    } catch (e) {}

    if (process.env.NODE_ENV === 'development') {
      console.log(`[Firestore Query] LISTING: ${collectionPath}`);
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
