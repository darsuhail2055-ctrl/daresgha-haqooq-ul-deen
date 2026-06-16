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
  // Check if API key exists. If not, we return nulls to avoid SDK crashes.
  if (!firebaseConfig.apiKey || firebaseConfig.apiKey.trim() === '') {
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
    console.error('Firebase initialization error:', error);
    return { firebaseApp: null, firestore: null, auth: null };
  }
}

export * from './provider';
export * from './client-provider';
export { useCollection } from './firestore/use-collection';
export { useDoc } from './firestore/use-doc';
export { useUser } from './auth/use-user';
export { useMemoFirebase } from './use-memo-firebase';
