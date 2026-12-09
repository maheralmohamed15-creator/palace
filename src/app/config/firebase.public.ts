import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getFirestore, type Firestore } from 'firebase/firestore/lite';
import { appCheckSiteKey, firebaseConfig } from './env';
import { logger } from '@/src/shared/lib/logger';

const PUBLIC_APP_NAME = 'hotel-palace-public';

function getOrCreatePublicApp(): FirebaseApp {
  const existing = getApps().find((a) => a.name === PUBLIC_APP_NAME);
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
    PUBLIC_APP_NAME,
  );
}

export const publicApp: FirebaseApp = getOrCreatePublicApp();
export const publicDb: Firestore = getFirestore(publicApp, firebaseConfig.firestoreDatabaseId);

let appCheckInitialized = false;

export async function initOptionalAppCheck(): Promise<void> {
  if (appCheckInitialized || !appCheckSiteKey || typeof window === 'undefined') return;
  appCheckInitialized = true;
  try {
    const { initializeAppCheck, ReCaptchaV3Provider } = await import('firebase/app-check');
    initializeAppCheck(publicApp, {
      provider: new ReCaptchaV3Provider(appCheckSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    logger.warn('Optional App Check initialization skipped', err);
  }
}
