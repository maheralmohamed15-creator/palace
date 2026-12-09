import {
  collection,
  doc,
  getCountFromServer,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { adminAuth, adminDb } from '@/src/app/config/firebase.admin';
import { ActivityAction, EntityType, ReviewSource, ReviewStatus } from '@/src/domain/enums';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import { appendActivityToBatch } from '@/src/features/activity/activity.batch';
import { type ActivityActor } from '@/src/features/activity/activity.schema';
import { parseReview, type AdminReviewInput, type Review } from './reviews.schema';

export async function listAdminReviewsByStatus(status: ReviewStatus): Promise<Review[]> {
  try {
    const q = query(collection(adminDb, 'reviews'), where('status', '==', status), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => parseReview(d.id, d.data()))
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.LIST,
      path: 'reviews',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function countPendingReviews(): Promise<number> {
  try {
    const q = query(collection(adminDb, 'reviews'), where('status', '==', ReviewStatus.PENDING));
    const snap = await getCountFromServer(q);
    return snap.data().count;
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.LIST,
      path: 'reviews',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function createManualReview(input: AdminReviewInput, actor: ActivityActor): Promise<string> {
  try {
    const ref = doc(collection(adminDb, 'reviews'));
    const batch = writeBatch(adminDb);
    batch.set(ref, {
      name: input.name.trim().slice(0, 80),
      rating: Math.min(5, Math.max(1, Math.round(input.rating))),
      text: input.text.trim().slice(0, 1000),
      lang: input.lang,
      source: ReviewSource.ADMIN,
      status: ReviewStatus.APPROVED,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.CREATE,
      entity: EntityType.REVIEWS,
      entityId: ref.id,
      summary: `manual:${input.name.trim()}`,
    });
    await batch.commit();
    return ref.id;
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.CREATE,
      path: 'reviews',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function updateReviewStatus(
  id: string,
  status: ReviewStatus,
  guestName: string,
  actor: ActivityActor,
): Promise<void> {
  try {
    const batch = writeBatch(adminDb);
    batch.update(doc(adminDb, 'reviews', id), {
      status,
      updatedAt: serverTimestamp(),
    });
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.UPDATE,
      entity: EntityType.REVIEWS,
      entityId: id,
      summary: `${status}:${guestName}`,
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.UPDATE,
      path: `reviews/${id}`,
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function deleteReview(id: string, guestName: string, actor: ActivityActor): Promise<void> {
  try {
    const batch = writeBatch(adminDb);
    batch.delete(doc(adminDb, 'reviews', id));
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.DELETE,
      entity: EntityType.REVIEWS,
      entityId: id,
      summary: guestName || id,
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.DELETE,
      path: `reviews/${id}`,
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}
