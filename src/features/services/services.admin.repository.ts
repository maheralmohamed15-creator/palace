import { collection, doc, getDocs, limit, query, serverTimestamp, writeBatch } from 'firebase/firestore';
import { adminAuth, adminDb } from '@/src/app/config/firebase.admin';
import { ActivityAction, EntityType } from '@/src/domain/enums';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import { appendActivityToBatch } from '@/src/features/activity/activity.batch';
import { type ActivityActor } from '@/src/features/activity/activity.schema';
import { parseService, type HotelService, type ServiceInput } from './services.schema';

export async function listAdminServices(): Promise<HotelService[]> {
  try {
    const snap = await getDocs(query(collection(adminDb, 'services'), limit(200)));
    return snap.docs.map((d) => parseService(d.id, d.data())).sort((a, b) => a.order - b.order);
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.LIST,
      path: 'services',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function createService(input: ServiceInput, actor: ActivityActor): Promise<string> {
  try {
    const ref = doc(collection(adminDb, 'services'));
    const batch = writeBatch(adminDb);
    batch.set(ref, {
      name: { ar: input.name.ar.trim(), en: input.name.en.trim() },
      description: { ar: input.description.ar.trim(), en: input.description.en.trim() },
      icon: input.icon,
      visible: Boolean(input.visible),
      order: Math.round(Number(input.order)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.CREATE,
      entity: EntityType.SERVICES,
      entityId: ref.id,
      summary: input.name.ar || input.name.en,
    });
    await batch.commit();
    return ref.id;
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.CREATE,
      path: 'services',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function updateService(id: string, input: ServiceInput, actor: ActivityActor): Promise<void> {
  try {
    const batch = writeBatch(adminDb);
    batch.update(doc(adminDb, 'services', id), {
      name: { ar: input.name.ar.trim(), en: input.name.en.trim() },
      description: { ar: input.description.ar.trim(), en: input.description.en.trim() },
      icon: input.icon,
      visible: Boolean(input.visible),
      order: Math.round(Number(input.order)),
      updatedAt: serverTimestamp(),
    });
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.UPDATE,
      entity: EntityType.SERVICES,
      entityId: id,
      summary: input.name.ar || input.name.en,
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.UPDATE,
      path: `services/${id}`,
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function deleteService(id: string, summary: string, actor: ActivityActor): Promise<void> {
  try {
    const batch = writeBatch(adminDb);
    batch.delete(doc(adminDb, 'services', id));
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.DELETE,
      entity: EntityType.SERVICES,
      entityId: id,
      summary: summary || id,
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.DELETE,
      path: `services/${id}`,
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function reorderServices(orderedIds: string[], actor: ActivityActor): Promise<void> {
  try {
    const batch = writeBatch(adminDb);
    orderedIds.forEach((id, index) => {
      batch.update(doc(adminDb, 'services', id), { order: index, updatedAt: serverTimestamp() });
    });
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.UPDATE,
      entity: EntityType.SERVICES,
      entityId: 'reorder',
      summary: `Reordered ${orderedIds.length} services`,
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.UPDATE,
      path: 'services',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}
