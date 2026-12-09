import { collection, getDocs, limit, query, where } from 'firebase/firestore/lite';
import { publicDb } from '@/src/app/config/firebase.public';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import { parseRoom, type Room } from './rooms.schema';

export async function listPublicRooms(): Promise<Room[]> {
  try {
    const q = query(collection(publicDb, 'rooms'), where('visible', '==', true), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => parseRoom(d.id, d.data()))
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    throw mapFirebaseError(error, { operationType: OperationType.LIST, path: 'rooms' });
  }
}

export function selectHomeRooms(rooms: Room[]): Room[] {
  const visibleRooms = rooms.filter((r) => r.visible);
  const featuredRooms = visibleRooms.filter((r) => r.featured);
  return featuredRooms.length > 0 ? featuredRooms : visibleRooms;
}

export async function listFeaturedPublicRooms(): Promise<Room[]> {
  const rooms = await listPublicRooms();
  return selectHomeRooms(rooms);
}

export async function getPublicRoomBySlug(slug: string): Promise<Room | null> {
  try {
    const q = query(
      collection(publicDb, 'rooms'),
      where('visible', '==', true),
      where('slug', '==', slug),
      limit(1),
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const first = snap.docs[0];
    return parseRoom(first.id, first.data());
  } catch (error) {
    const mapped = mapFirebaseError(error, {
      operationType: OperationType.LIST,
      path: `rooms?slug=${slug}`,
    });
    if (mapped.code === 'failed-precondition') {
      const allVisible = await listPublicRooms();
      return allVisible.find((r) => r.slug === slug) ?? null;
    }
    throw mapped;
  }
}
