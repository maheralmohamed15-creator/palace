import { doc, getDoc } from 'firebase/firestore/lite';
import { publicDb } from '@/src/app/config/firebase.public';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import {
  parseAboutPageContent,
  parseHomePageContent,
  type AboutPageContent,
  type HomePageContent,
} from './pages-content.schema';

export async function getPublicHomeContent(): Promise<HomePageContent | null> {
  try {
    const snap = await getDoc(doc(publicDb, 'pages', 'home'));
    if (!snap.exists()) return null;
    return parseHomePageContent(snap.data());
  } catch (error) {
    throw mapFirebaseError(error, { operationType: OperationType.GET, path: 'pages/home' });
  }
}

export async function getPublicAboutContent(): Promise<AboutPageContent | null> {
  try {
    const snap = await getDoc(doc(publicDb, 'pages', 'about'));
    if (!snap.exists()) return null;
    return parseAboutPageContent(snap.data());
  } catch (error) {
    throw mapFirebaseError(error, { operationType: OperationType.GET, path: 'pages/about' });
  }
}
