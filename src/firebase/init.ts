
'use client';

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getFirestore, Firestore, initializeFirestore } from 'firebase/firestore';
import { getAuth, Auth } from 'firebase/auth';
import { firebaseConfig } from './config';

/**
 * Validates the Firebase configuration and initializes services.
 * Returns null for services if the configuration is incomplete.
 */
export function initializeFirebase(): { 
  firebaseApp: FirebaseApp | null; 
  firestore: Firestore | null; 
  auth: Auth | null 
} {
  const isConfigValid = !!(firebaseConfig.apiKey && firebaseConfig.projectId);

  if (!isConfigValid) {
    if (process.env.NODE_ENV === 'development') {
      console.warn('Firebase: Configuration missing or invalid. Application is running in Demo Fallback Mode.');
    }
    return { firebaseApp: null, firestore: null, auth: null };
  }

  try {
    const firebaseApp = getApps().length === 0 
      ? initializeApp(firebaseConfig) 
      : getApp();
      
    // Initialize Firestore with settings to improve connectivity in cloud/proxy environments
    // forcing experimentalForceLongPolling helps bypass gRPC-web connectivity issues
    let firestore: Firestore;
    try {
      firestore = initializeFirestore(firebaseApp, {
        experimentalForceLongPolling: true,
      });
    } catch (e) {
      // If already initialized (common during Next.js Hot Module Replacement), retrieve the instance
      firestore = getFirestore(firebaseApp);
    }

    const auth = getAuth(firebaseApp);

    return { firebaseApp, firestore, auth };
  } catch (error) {
    console.error('Firebase initialization error:', error);
    return { firebaseApp: null, firestore: null, auth: null };
  }
}
