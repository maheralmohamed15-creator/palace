import {
  Timestamp,
  collection,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { adminAuth, adminDb } from '@/src/app/config/firebase.admin';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import { parseBookingClick, type BookingClick } from './booking.schema';

export async function listBookingClicks(roomIdFilter?: string): Promise<BookingClick[]> {
  try {
    const q = query(collection(adminDb, 'bookingClicks'), orderBy('createdAt', 'desc'), limit(250));
    const snap = await getDocs(q);
    let items = snap.docs.map((d) => parseBookingClick(d.id, d.data()));
    if (roomIdFilter === '__general__') {
      items = items.filter((item) => !item.roomId);
    } else if (roomIdFilter && roomIdFilter !== 'all') {
      items = items.filter((item) => item.roomId === roomIdFilter);
    }
    return items;
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.LIST,
      path: 'bookingClicks',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function countBookingClicksLast7Days(): Promise<number> {
  try {
    const sevenDaysAgo = Timestamp.fromDate(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));
    const q = query(collection(adminDb, 'bookingClicks'), where('createdAt', '>=', sevenDaysAgo));
    const snap = await getCountFromServer(q);
    return snap.data().count;
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.LIST,
      path: 'bookingClicks',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}
