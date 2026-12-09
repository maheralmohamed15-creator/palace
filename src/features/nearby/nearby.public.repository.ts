import { collection, getDocs, limit, query, where } from 'firebase/firestore/lite';
import { publicDb } from '@/src/app/config/firebase.public';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import { parseNearbyPlace, type NearbyPlace } from './nearby.schema';

export async function listPublicNearby(): Promise<NearbyPlace[]> {
  try {
    const q = query(collection(publicDb, 'nearby'), where('visible', '==', true), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => parseNearbyPlace(d.id, d.data()))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    throw mapFirebaseError(error, { operationType: OperationType.LIST, path: 'nearby' });
  }
}
