import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { adminAuth, adminDb } from '@/src/app/config/firebase.admin';
import { ActivityAction, EntityType } from '@/src/domain/enums';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import { appendActivityToBatch } from '@/src/features/activity/activity.batch';
import { type ActivityActor } from '@/src/features/activity/activity.schema';
import {
  parseAboutPageContent,
  parseHomePageContent,
  type AboutPageContent,
  type AboutPageContentInput,
  type HomePageContent,
  type HomePageContentInput,
} from './pages-content.schema';

export async function getAdminHomeContent(): Promise<HomePageContent | null> {
  try {
    const snap = await getDoc(doc(adminDb, 'pages', 'home'));
    if (!snap.exists()) return null;
    return parseHomePageContent(snap.data());
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.GET,
      path: 'pages/home',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function saveHomeContent(input: HomePageContentInput, actor: ActivityActor): Promise<void> {
  const ref = doc(adminDb, 'pages', 'home');
  try {
    const existingSnap = await getDoc(ref);
    const batch = writeBatch(adminDb);
    batch.set(ref, {
      heroTitle: { ar: input.heroTitle.ar.trim(), en: input.heroTitle.en.trim() },
      heroSubtitle: { ar: input.heroSubtitle.ar.trim(), en: input.heroSubtitle.en.trim() },
      aboutTitle: { ar: input.aboutTitle.ar.trim(), en: input.aboutTitle.en.trim() },
      aboutText: { ar: input.aboutText.ar.trim(), en: input.aboutText.en.trim() },
      aboutImage: input.aboutImage ?? null,
      createdAt: existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    appendActivityToBatch(batch, {
      actor,
      action: existingSnap.exists() ? ActivityAction.UPDATE : ActivityAction.CREATE,
      entity: EntityType.PAGES,
      entityId: 'home',
      summary: 'pages/home',
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.WRITE,
      path: 'pages/home',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function getAdminAboutContent(): Promise<AboutPageContent | null> {
  try {
    const snap = await getDoc(doc(adminDb, 'pages', 'about'));
    if (!snap.exists()) return null;
    return parseAboutPageContent(snap.data());
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.GET,
      path: 'pages/about',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function saveAboutContent(input: AboutPageContentInput, actor: ActivityActor): Promise<void> {
  const ref = doc(adminDb, 'pages', 'about');
  try {
    const existingSnap = await getDoc(ref);
    const batch = writeBatch(adminDb);
    batch.set(ref, {
      title: { ar: input.title.ar.trim(), en: input.title.en.trim() },
      body: { ar: input.body.ar.trim(), en: input.body.en.trim() },
      images: input.images,
      createdAt: existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    appendActivityToBatch(batch, {
      actor,
      action: existingSnap.exists() ? ActivityAction.UPDATE : ActivityAction.CREATE,
      entity: EntityType.PAGES,
      entityId: 'about',
      summary: 'pages/about',
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.WRITE,
      path: 'pages/about',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}
