import {
  collection,
  doc,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { adminAuth, adminDb } from '@/src/app/config/firebase.admin';
import { ActivityAction, EntityType, MessageStatus } from '@/src/domain/enums';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import { appendActivityToBatch } from '@/src/features/activity/activity.batch';
import { type ActivityActor } from '@/src/features/activity/activity.schema';
import { parseGuestMessage, type GuestMessage } from './messages.schema';

export async function listAdminMessages(statusFilter: MessageStatus | 'all'): Promise<GuestMessage[]> {
  try {
    const q =
      statusFilter === 'all'
        ? query(collection(adminDb, 'messages'), orderBy('createdAt', 'desc'), limit(200))
        : query(collection(adminDb, 'messages'), where('status', '==', statusFilter), limit(200));

    const snap = await getDocs(q);
    return snap.docs
      .map((d) => parseGuestMessage(d.id, d.data()))
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.LIST,
      path: 'messages',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function countNewMessages(): Promise<number> {
  try {
    const q = query(collection(adminDb, 'messages'), where('status', '==', MessageStatus.NEW));
    const snap = await getCountFromServer(q);
    return snap.data().count;
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.LIST,
      path: 'messages',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function updateMessageStatus(
  id: string,
  status: MessageStatus,
  senderName: string,
  actor: ActivityActor,
): Promise<void> {
  try {
    const batch = writeBatch(adminDb);
    // Only status + updatedAt may be mutated per RBAC & firestore.rules
    batch.update(doc(adminDb, 'messages', id), {
      status,
      updatedAt: serverTimestamp(),
    });
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.UPDATE,
      entity: EntityType.MESSAGES,
      entityId: id,
      summary: `${status}:${senderName}`,
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.UPDATE,
      path: `messages/${id}`,
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function deleteMessage(id: string, senderName: string, actor: ActivityActor): Promise<void> {
  try {
    const batch = writeBatch(adminDb);
    batch.delete(doc(adminDb, 'messages', id));
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.DELETE,
      entity: EntityType.MESSAGES,
      entityId: id,
      summary: senderName || id,
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.DELETE,
      path: `messages/${id}`,
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}
