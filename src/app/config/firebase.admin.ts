import { deleteApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, type Firestore } from 'firebase/firestore';
import { firebaseConfig } from './env';
import { logger } from '@/src/shared/lib/logger';

const ADMIN_APP_NAME = 'hotel-palace-admin';

function getOrCreateAdminApp(): FirebaseApp {
  const existing = getApps().find((a) => a.name === ADMIN_APP_NAME);
  if (existing) return existing;
  return initializeApp(
    {
      apiKey: firebaseConfig.apiKey,
      authDomain: firebaseConfig.authDomain,
      projectId: firebaseConfig.projectId,
      storageBucket: firebaseConfig.storageBucket,
      messagingSenderId: firebaseConfig.messagingSenderId,
      appId: firebaseConfig.appId,
    },
    ADMIN_APP_NAME,
  );
}

export const adminApp: FirebaseApp = getOrCreateAdminApp();
export const adminDb: Firestore = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);
export const adminAuth: Auth = getAuth(adminApp);

let connectionTested = false;

export async function testAdminFirestoreConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(adminDb, 'settings', 'hotel'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      logger.error('Please check your Firebase configuration (Firestore client is offline).');
    }
  }
}

/**
 * Creates a short-lived isolated Firebase app instance to provision a new staff
 * Email/Password Auth user without disturbing the currently signed-in admin session (R5).
 */
export async function withProvisionerAuth<T>(fn: (provisionAuth: Auth) => Promise<T>): Promise<T> {
  const appName = `hotel-palace-provisioner-${Date.now()}`;
  const secondaryApp = initializeApp(
    {
      apiKey: firebaseConfig.apiKey,
      authDomain: firebaseConfig.authDomain,
      projectId: firebaseConfig.projectId,
      storageBucket: firebaseConfig.storageBucket,
      messagingSenderId: firebaseConfig.messagingSenderId,
      appId: firebaseConfig.appId,
    },
    appName,
  );
  const secondaryAuth = getAuth(secondaryApp);
  try {
    return await fn(secondaryAuth);
  } finally {
    try {
      await secondaryAuth.signOut();
    } catch {
      // Ignore cleanup sign-out error
    }
    try {
      await deleteApp(secondaryApp);
    } catch {
      // Ignore cleanup deleteApp error
    }
  }
}
