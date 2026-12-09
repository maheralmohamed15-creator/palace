import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { adminAuth, adminDb } from '@/src/app/config/firebase.admin';
import { ActivityAction, EntityType } from '@/src/domain/enums';
import { AppError, AppErrorKind } from '@/src/shared/errors/AppError';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import { appendActivityToBatch } from '@/src/features/activity/activity.batch';
import { type ActivityActor } from '@/src/features/activity/activity.schema';
import { parseRoom, type Room, type RoomInput } from './rooms.schema';

export async function listAdminRooms(): Promise<Room[]> {
  try {
    const q = query(collection(adminDb, 'rooms'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => parseRoom(d.id, d.data())).sort((a, b) => a.order - b.order);
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.LIST,
      path: 'rooms',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function getAdminRoomById(id: string): Promise<Room | null> {
  try {
    const snap = await getDoc(doc(adminDb, 'rooms', id));
    if (!snap.exists()) return null;
    return parseRoom(snap.id, snap.data());
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.GET,
      path: `rooms/${id}`,
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function isRoomSlugTaken(slug: string, excludeId?: string): Promise<boolean> {
  const q = query(collection(adminDb, 'rooms'), where('slug', '==', slug), limit(5));
  const snap = await getDocs(q);
  return snap.docs.some((d) => d.id !== excludeId);
}

export async function createRoom(input: RoomInput, actor: ActivityActor): Promise<string> {
  try {
    const taken = await isRoomSlugTaken(input.slug);
    if (taken) {
      throw new AppError({
        code: 'slug-taken',
        kind: AppErrorKind.VALIDATION,
        messageKey: 'admin:rooms.slugTakenError',
      });
    }

    const ref = doc(collection(adminDb, 'rooms'));
    const batch = writeBatch(adminDb);
    const coverId = input.cover || input.images[0]?.publicId || '';

    batch.set(ref, {
      slug: input.slug,
      name: { ar: input.name.ar.trim(), en: input.name.en.trim() },
      description: { ar: input.description.ar.trim(), en: input.description.en.trim() },
      priceUsd: Number(input.priceUsd),
      hidePrice: Boolean(input.hidePrice),
      adults: Math.round(Number(input.adults)),
      children: Math.round(Number(input.children)),
      areaM2: Number(input.areaM2),
      beds: { ar: input.beds.ar.trim(), en: input.beds.en.trim() },
      amenities: input.amenities.map((a) => ({ ar: a.ar.trim(), en: a.en.trim() })),
      images: input.images,
      cover: coverId,
      featured: Boolean(input.featured),
      visible: Boolean(input.visible),
      order: Math.round(Number(input.order)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.CREATE,
      entity: EntityType.ROOMS,
      entityId: ref.id,
      summary: input.slug,
    });

    await batch.commit();
    return ref.id;
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.CREATE,
      path: 'rooms',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function updateRoom(id: string, input: RoomInput, actor: ActivityActor): Promise<void> {
  const ref = doc(adminDb, 'rooms', id);
  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      throw new AppError({
        code: 'not-found',
        kind: AppErrorKind.NOT_FOUND,
        messageKey: 'errors:notFound',
      });
    }
    const existingData = existingSnap.data();
    const coverId = input.cover || input.images[0]?.publicId || '';
    const batch = writeBatch(adminDb);

    batch.update(ref, {
      slug: existingData.slug, // Immutable per R8
      name: { ar: input.name.ar.trim(), en: input.name.en.trim() },
      description: { ar: input.description.ar.trim(), en: input.description.en.trim() },
      priceUsd: Number(input.priceUsd),
      hidePrice: Boolean(input.hidePrice),
      adults: Math.round(Number(input.adults)),
      children: Math.round(Number(input.children)),
      areaM2: Number(input.areaM2),
      beds: { ar: input.beds.ar.trim(), en: input.beds.en.trim() },
      amenities: input.amenities.map((a) => ({ ar: a.ar.trim(), en: a.en.trim() })),
      images: input.images,
      cover: coverId,
      featured: Boolean(input.featured),
      visible: Boolean(input.visible),
      order: Math.round(Number(input.order)),
      updatedAt: serverTimestamp(),
    });

    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.UPDATE,
      entity: EntityType.ROOMS,
      entityId: id,
      summary: String(existingData.slug ?? id),
    });

    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.UPDATE,
      path: `rooms/${id}`,
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function deleteRoom(id: string, summary: string, actor: ActivityActor): Promise<void> {
  const ref = doc(adminDb, 'rooms', id);
  try {
    const batch = writeBatch(adminDb);
    batch.delete(ref);
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.DELETE,
      entity: EntityType.ROOMS,
      entityId: id,
      summary: summary || id,
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.DELETE,
      path: `rooms/${id}`,
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function reorderRooms(orderedIds: string[], actor: ActivityActor): Promise<void> {
  try {
    const batch = writeBatch(adminDb);
    orderedIds.forEach((id, index) => {
      batch.update(doc(adminDb, 'rooms', id), {
        order: index,
        updatedAt: serverTimestamp(),
      });
    });
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.UPDATE,
      entity: EntityType.ROOMS,
      entityId: 'reorder',
      summary: `Reordered ${orderedIds.length} rooms`,
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.UPDATE,
      path: 'rooms',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function toggleRoomFeatured(
  id: string,
  featured: boolean,
  summary: string,
  actor: ActivityActor,
): Promise<void> {
  const ref = doc(adminDb, 'rooms', id);
  try {
    const batch = writeBatch(adminDb);
    batch.update(ref, {
      featured: Boolean(featured),
      updatedAt: serverTimestamp(),
    });
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.UPDATE,
      entity: EntityType.ROOMS,
      entityId: id,
      summary: `${summary || id} (${featured ? 'featured' : 'unfeatured'})`.slice(0, 180),
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.UPDATE,
      path: `rooms/${id}`,
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}
