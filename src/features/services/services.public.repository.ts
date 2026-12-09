import { collection, getDocs, limit, query, where } from 'firebase/firestore/lite';
import { publicDb } from '@/src/app/config/firebase.public';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import { parseService, type HotelService } from './services.schema';

export async function listPublicServices(): Promise<HotelService[]> {
  try {
    const q = query(collection(publicDb, 'services'), where('visible', '==', true), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => parseService(d.id, d.data()))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    throw mapFirebaseError(error, { operationType: OperationType.LIST, path: 'services' });
  }
}
