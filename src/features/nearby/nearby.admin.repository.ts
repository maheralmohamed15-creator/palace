import { collection, doc, getDocs, limit, query, serverTimestamp, writeBatch } from 'firebase/firestore';
import { adminAuth, adminDb } from '@/src/app/config/firebase.admin';
import { ActivityAction, EntityType } from '@/src/domain/enums';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import { appendActivityToBatch } from '@/src/features/activity/activity.batch';
import { type ActivityActor } from '@/src/features/activity/activity.schema';
import { parseNearbyPlace, type NearbyInput, type NearbyPlace } from './nearby.schema';

export async function listAdminNearby(): Promise<NearbyPlace[]> {
  try {
    const snap = await getDocs(query(collection(adminDb, 'nearby'), limit(200)));
    return snap.docs.map((d) => parseNearbyPlace(d.id, d.data())).sort((a, b) => a.order - b.order);
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.LIST,
      path: 'nearby',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function createNearbyPlace(input: NearbyInput, actor: ActivityActor): Promise<string> {
  try {
    const ref = doc(collection(adminDb, 'nearby'));
    const batch = writeBatch(adminDb);
    batch.set(ref, {
      name: { ar: input.name.ar.trim(), en: input.name.en.trim() },
      description: { ar: input.description.ar.trim(), en: input.description.en.trim() },
      distance: { ar: input.distance.ar.trim(), en: input.distance.en.trim() },
      mapUrl: input.mapUrl?.trim() ?? '',
      visible: Boolean(input.visible),
      order: Math.round(Number(input.order)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.CREATE,
      entity: EntityType.NEARBY,
      entityId: ref.id,
      summary: input.name.ar || input.name.en,
    });
    await batch.commit();
    return ref.id;
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.CREATE,
      path: 'nearby',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function updateNearbyPlace(id: string, input: NearbyInput, actor: ActivityActor): Promise<void> {
  try {
    const batch = writeBatch(adminDb);
    batch.update(doc(adminDb, 'nearby', id), {
      name: { ar: input.name.ar.trim(), en: input.name.en.trim() },
      description: { ar: input.description.ar.trim(), en: input.description.en.trim() },
      distance: { ar: input.distance.ar.trim(), en: input.distance.en.trim() },
      mapUrl: input.mapUrl?.trim() ?? '',
      visible: Boolean(input.visible),
      order: Math.round(Number(input.order)),
      updatedAt: serverTimestamp(),
    });
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.UPDATE,
      entity: EntityType.NEARBY,
      entityId: id,
      summary: input.name.ar || input.name.en,
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.UPDATE,
      path: `nearby/${id}`,
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function deleteNearbyPlace(id: string, summary: string, actor: ActivityActor): Promise<void> {
  try {
    const batch = writeBatch(adminDb);
    batch.delete(doc(adminDb, 'nearby', id));
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.DELETE,
      entity: EntityType.NEARBY,
      entityId: id,
      summary: summary || id,
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.DELETE,
      path: `nearby/${id}`,
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function reorderNearby(orderedIds: string[], actor: ActivityActor): Promise<void> {
  try {
    const batch = writeBatch(adminDb);
    orderedIds.forEach((id, index) => {
      batch.update(doc(adminDb, 'nearby', id), { order: index, updatedAt: serverTimestamp() });
    });
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.UPDATE,
      entity: EntityType.NEARBY,
      entityId: 'reorder',
      summary: `Reordered ${orderedIds.length} nearby places`,
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.UPDATE,
      path: 'nearby',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}
