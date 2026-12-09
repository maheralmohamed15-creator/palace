import { collection, getDocs, limit, query, where } from 'firebase/firestore/lite';
import { publicDb } from '@/src/app/config/firebase.public';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import { parseFaqItem, type FaqItem } from './faq.schema';

export async function listPublicFaq(): Promise<FaqItem[]> {
  try {
    const q = query(collection(publicDb, 'faq'), where('visible', '==', true), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => parseFaqItem(d.id, d.data())).sort((a, b) => a.order - b.order);
  } catch (error) {
    throw mapFirebaseError(error, { operationType: OperationType.LIST, path: 'faq' });
  }
}
