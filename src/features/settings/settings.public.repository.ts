import { doc, getDoc } from 'firebase/firestore/lite';
import { publicDb } from '@/src/app/config/firebase.public';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import { parseHotelSettings, type HotelSettings } from './settings.schema';

export async function getPublicHotelSettings(): Promise<HotelSettings | null> {
  try {
    const snap = await getDoc(doc(publicDb, 'settings', 'hotel'));
    if (!snap.exists()) return null;
    return parseHotelSettings(snap.data());
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.GET,
      path: 'settings/hotel',
    });
  }
}
