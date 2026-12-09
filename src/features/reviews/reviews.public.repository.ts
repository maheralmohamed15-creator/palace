import { addDoc, collection, getDocs, limit, query, serverTimestamp, where } from 'firebase/firestore/lite';
import { publicDb } from '@/src/app/config/firebase.public';
import { ReviewSource, ReviewStatus, type SupportedLang } from '@/src/domain/enums';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import { parseReview, type GuestReviewInput, type Review } from './reviews.schema';

export async function listApprovedPublicReviews(): Promise<Review[]> {
  try {
    const q = query(
      collection(publicDb, 'reviews'),
      where('status', '==', ReviewStatus.APPROVED),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => parseReview(d.id, d.data()))
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  } catch (error) {
    throw mapFirebaseError(error, { operationType: OperationType.LIST, path: 'reviews' });
  }
}

export async function submitGuestReview(input: GuestReviewInput, lang: SupportedLang): Promise<void> {
  try {
    await addDoc(collection(publicDb, 'reviews'), {
      name: input.name.trim().slice(0, 80),
      rating: Math.min(5, Math.max(1, Math.round(input.rating))),
      text: input.text.trim().slice(0, 1000),
      lang,
      source: ReviewSource.GUEST,
      status: ReviewStatus.PENDING,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    throw mapFirebaseError(error, { operationType: OperationType.CREATE, path: 'reviews' });
  }
}
