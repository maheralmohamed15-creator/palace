import { collection, getDocs, limit, query, where } from 'firebase/firestore/lite';
import { publicDb } from '@/src/app/config/firebase.public';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import { parseGalleryItem, type GalleryItem } from './gallery.schema';

export async function listPublicGallery(): Promise<GalleryItem[]> {
  try {
    const q = query(collection(publicDb, 'gallery'), where('visible', '==', true), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => parseGalleryItem(d.id, d.data()))
      .filter((item): item is GalleryItem => item !== null)
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    throw mapFirebaseError(error, { operationType: OperationType.LIST, path: 'gallery' });
  }
}
