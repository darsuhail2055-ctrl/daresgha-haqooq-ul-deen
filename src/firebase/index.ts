
'use client';

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getAuth, Auth } from 'firebase/auth';
import { firebaseConfig } from './config';

/**
 * Initializes Firebase with safe checks for configuration.
 * Returns null for services if configuration is missing or invalid.
 */
export function initializeFirebase(): { 
  firebaseApp: FirebaseApp | null; 
  firestore: Firestore | null; 
  auth: Auth | null 
} {
  // Pre-check: If no API key is provided, we cannot initialize Firebase.
  // Returning nulls prevents the SDK from throwing 'auth/invalid-api-key' or 'app/no-app' errors.
  if (!firebaseConfig.apiKey || firebaseConfig.apiKey === '') {
    if (typeof window !== 'undefined') {
      console.warn('Firebase configuration is missing. Authentication and database features will be unavailable.');
    }
    return { firebaseApp: null, firestore: null, auth: null };
  }

  try {
    const firebaseApp = getApps().length === 0 
      ? initializeApp(firebaseConfig) 
      : getApp();
      
    const firestore = getFirestore(firebaseApp);
    const auth = getAuth(firebaseApp);

    return { firebaseApp, firestore, auth };
  } catch (error) {
    if (typeof window !== 'undefined') {
      console.error('Error during Firebase initialization:', error);
    }
    return { firebaseApp: null, firestore: null, auth: null };
  }
}

export * from './provider';
export * from './client-provider';
export { useCollection } from './firestore/use-collection';
export { useDoc } from './firestore/use-doc';
export { useUser } from './auth/use-user';
export { useMemoFirebase } from './use-memo-firebase';
