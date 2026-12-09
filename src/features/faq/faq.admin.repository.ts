import { collection, doc, getDocs, limit, query, serverTimestamp, writeBatch } from 'firebase/firestore';
import { adminAuth, adminDb } from '@/src/app/config/firebase.admin';
import { ActivityAction, EntityType } from '@/src/domain/enums';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import { appendActivityToBatch } from '@/src/features/activity/activity.batch';
import { type ActivityActor } from '@/src/features/activity/activity.schema';
import { parseFaqItem, type FaqInput, type FaqItem } from './faq.schema';

export async function listAdminFaq(): Promise<FaqItem[]> {
  try {
    const snap = await getDocs(query(collection(adminDb, 'faq'), limit(200)));
    return snap.docs.map((d) => parseFaqItem(d.id, d.data())).sort((a, b) => a.order - b.order);
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.LIST,
      path: 'faq',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function createFaq(input: FaqInput, actor: ActivityActor): Promise<string> {
  try {
    const ref = doc(collection(adminDb, 'faq'));
    const batch = writeBatch(adminDb);
    batch.set(ref, {
      q: { ar: input.q.ar.trim(), en: input.q.en.trim() },
      a: { ar: input.a.ar.trim(), en: input.a.en.trim() },
      visible: Boolean(input.visible),
      order: Math.round(Number(input.order)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.CREATE,
      entity: EntityType.FAQ,
      entityId: ref.id,
      summary: (input.q.ar || input.q.en).slice(0, 120),
    });
    await batch.commit();
    return ref.id;
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.CREATE,
      path: 'faq',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function updateFaq(id: string, input: FaqInput, actor: ActivityActor): Promise<void> {
  try {
    const batch = writeBatch(adminDb);
    batch.update(doc(adminDb, 'faq', id), {
      q: { ar: input.q.ar.trim(), en: input.q.en.trim() },
      a: { ar: input.a.ar.trim(), en: input.a.en.trim() },
      visible: Boolean(input.visible),
      order: Math.round(Number(input.order)),
      updatedAt: serverTimestamp(),
    });
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.UPDATE,
      entity: EntityType.FAQ,
      entityId: id,
      summary: (input.q.ar || input.q.en).slice(0, 120),
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.UPDATE,
      path: `faq/${id}`,
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function deleteFaq(id: string, summary: string, actor: ActivityActor): Promise<void> {
  try {
    const batch = writeBatch(adminDb);
    batch.delete(doc(adminDb, 'faq', id));
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.DELETE,
      entity: EntityType.FAQ,
      entityId: id,
      summary: summary.slice(0, 120) || id,
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.DELETE,
      path: `faq/${id}`,
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function reorderFaq(orderedIds: string[], actor: ActivityActor): Promise<void> {
  try {
    const batch = writeBatch(adminDb);
    orderedIds.forEach((id, index) => {
      batch.update(doc(adminDb, 'faq', id), { order: index, updatedAt: serverTimestamp() });
    });
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.UPDATE,
      entity: EntityType.FAQ,
      entityId: 'reorder',
      summary: `Reordered ${orderedIds.length} FAQs`,
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.UPDATE,
      path: 'faq',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}
