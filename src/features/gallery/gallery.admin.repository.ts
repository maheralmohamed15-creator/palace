import { collection, doc, getDocs, limit, query, serverTimestamp, writeBatch } from 'firebase/firestore';
import { adminAuth, adminDb } from '@/src/app/config/firebase.admin';
import { ActivityAction, EntityType } from '@/src/domain/enums';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import { appendActivityToBatch } from '@/src/features/activity/activity.batch';
import { type ActivityActor } from '@/src/features/activity/activity.schema';
import { parseGalleryItem, type GalleryInput, type GalleryItem } from './gallery.schema';

export async function listAdminGallery(): Promise<GalleryItem[]> {
  try {
    const snap = await getDocs(query(collection(adminDb, 'gallery'), limit(200)));
    return snap.docs
      .map((d) => parseGalleryItem(d.id, d.data()))
      .filter((item): item is GalleryItem => item !== null)
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.LIST,
      path: 'gallery',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function createGalleryItem(input: GalleryInput, actor: ActivityActor): Promise<string> {
  try {
    const ref = doc(collection(adminDb, 'gallery'));
    const batch = writeBatch(adminDb);
    batch.set(ref, {
      image: input.image,
      caption: input.caption ? { ar: input.caption.ar.trim(), en: input.caption.en.trim() } : null,
      category: input.category && (input.category.ar.trim() || input.category.en.trim())
        ? { ar: input.category.ar.trim(), en: input.category.en.trim() }
        : null,
      visible: Boolean(input.visible),
      order: Math.round(Number(input.order)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.CREATE,
      entity: EntityType.GALLERY,
      entityId: ref.id,
      summary: input.image.publicId,
    });
    await batch.commit();
    return ref.id;
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.CREATE,
      path: 'gallery',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function updateGalleryItem(id: string, input: GalleryInput, actor: ActivityActor): Promise<void> {
  try {
    const batch = writeBatch(adminDb);
    batch.update(doc(adminDb, 'gallery', id), {
      image: input.image,
      caption: input.caption ? { ar: input.caption.ar.trim(), en: input.caption.en.trim() } : null,
      category: input.category && (input.category.ar.trim() || input.category.en.trim())
        ? { ar: input.category.ar.trim(), en: input.category.en.trim() }
        : null,
      visible: Boolean(input.visible),
      order: Math.round(Number(input.order)),
      updatedAt: serverTimestamp(),
    });
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.UPDATE,
      entity: EntityType.GALLERY,
      entityId: id,
      summary: input.image.publicId,
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.UPDATE,
      path: `gallery/${id}`,
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function deleteGalleryItem(id: string, publicId: string, actor: ActivityActor): Promise<void> {
  try {
    const batch = writeBatch(adminDb);
    batch.delete(doc(adminDb, 'gallery', id));
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.DELETE,
      entity: EntityType.GALLERY,
      entityId: id,
      summary: `unlinked:${publicId}`,
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.DELETE,
      path: `gallery/${id}`,
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function reorderGallery(orderedIds: string[], actor: ActivityActor): Promise<void> {
  try {
    const batch = writeBatch(adminDb);
    orderedIds.forEach((id, index) => {
      batch.update(doc(adminDb, 'gallery', id), { order: index, updatedAt: serverTimestamp() });
    });
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.UPDATE,
      entity: EntityType.GALLERY,
      entityId: 'reorder',
      summary: `Reordered ${orderedIds.length} photos`,
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.UPDATE,
      path: 'gallery',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}
