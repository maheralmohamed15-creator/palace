import appletFirebaseConfig from '@/firebase-applet-config.json';

export interface FirebaseRuntimeConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId: string;
}

export const firebaseConfig: FirebaseRuntimeConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || appletFirebaseConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || appletFirebaseConfig.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || appletFirebaseConfig.projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || appletFirebaseConfig.storageBucket,
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || appletFirebaseConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || appletFirebaseConfig.appId,
  firestoreDatabaseId:
    import.meta.env.VITE_FIREBASE_DATABASE_ID || appletFirebaseConfig.firestoreDatabaseId || '(default)',
};

export const imageKitEnv = {
  publicKey: (import.meta.env.VITE_IMAGEKIT_PUBLIC_KEY as string | undefined)?.trim() || '',
  urlEndpoint:
    (import.meta.env.VITE_IMAGEKIT_URL_ENDPOINT as string | undefined)?.trim().replace(/\/+$/, '') ||
    '',
};

export const appCheckSiteKey: string =
  (import.meta.env.VITE_APPCHECK_SITE_KEY as string | undefined)?.trim() || '';

export const siteOrigin: string =
  (import.meta.env.VITE_SITE_URL as string | undefined)?.trim().replace(/\/+$/, '') ||
  (typeof window !== 'undefined' ? window.location.origin : 'https://hotel-palace.example');

export const BOOTSTRAPPED_ADMIN_EMAIL = 'maheralmohamed15@gmail.com';
