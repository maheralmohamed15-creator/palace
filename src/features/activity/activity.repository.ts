import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { adminAuth, adminDb } from '@/src/app/config/firebase.admin';
import { EntityType } from '@/src/domain/enums';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import { PAGINATION_PAGE_SIZE } from '@/src/app/config/constants';
import { parseActivityLogEntry, type ActivityLogEntry } from './activity.schema';

export interface ActivityPageResult {
  items: ActivityLogEntry[];
  lastDoc: QueryDocumentSnapshot | null;
  hasMore: boolean;
}

export async function listActivityLog(params: {
  uid?: string;
  entity?: EntityType | 'all';
  cursor?: QueryDocumentSnapshot | null;
  pageSize?: number;
}): Promise<ActivityPageResult> {
  const size = params.pageSize ?? PAGINATION_PAGE_SIZE;
  try {
    const fetchLimit = params.uid || (params.entity && params.entity !== 'all') ? size * 4 : size + 1;
    const constraints = [orderBy('createdAt', 'desc'), limit(fetchLimit)];
    const q = params.cursor
      ? query(collection(adminDb, 'activityLog'), orderBy('createdAt', 'desc'), startAfter(params.cursor), limit(fetchLimit))
      : query(collection(adminDb, 'activityLog'), ...constraints);

    const snap = await getDocs(q);
    let entries = snap.docs.map((d) => parseActivityLogEntry(d.id, d.data()));

    if (params.uid) {
      entries = entries.filter((e) => e.uid === params.uid);
    }
    if (params.entity && params.entity !== 'all') {
      entries = entries.filter((e) => e.entity === params.entity);
    }

    const hasMore = snap.docs.length >= fetchLimit || entries.length > size;
    const sliced = entries.slice(0, size);
    const lastDoc = snap.docs.length > 0 ? snap.docs[Math.min(snap.docs.length - 1, size - 1)] : null;

    return { items: sliced, lastDoc, hasMore };
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.LIST,
      path: 'activityLog',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}
