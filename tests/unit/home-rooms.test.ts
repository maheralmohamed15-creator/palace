import { describe, expect, it } from 'vitest';
import { selectHomeRooms } from '@/src/features/rooms/rooms.public.repository';
import type { Room } from '@/src/features/rooms/rooms.schema';

function makeRoom(overrides: Partial<Room> & { id: string }): Room {
  return {
    id: overrides.id,
    slug: overrides.slug ?? overrides.id,
    name: overrides.name ?? { ar: `غرفة ${overrides.id}`, en: `Room ${overrides.id}` },
    description: overrides.description ?? { ar: '', en: '' },
    priceUsd: overrides.priceUsd ?? 150,
    hidePrice: overrides.hidePrice ?? false,
    adults: overrides.adults ?? 2,
    children: overrides.children ?? 0,
    areaM2: overrides.areaM2 ?? 35,
    beds: overrides.beds ?? { ar: 'سرير كينغ', en: 'King Bed' },
    amenities: overrides.amenities ?? [],
    images: overrides.images ?? [],
    cover: overrides.cover ?? '',
    featured: overrides.featured ?? false,
    visible: overrides.visible ?? true,
    order: overrides.order ?? 0,
    createdAt: null,
    updatedAt: null,
  };
}

describe('selectHomeRooms', () => {
  it('falls back to all visible published rooms when none are marked as featured', () => {
    const rooms = [
      makeRoom({ id: 'r1', visible: true, featured: false, order: 0 }),
      makeRoom({ id: 'r2', visible: true, featured: false, order: 1 }),
      makeRoom({ id: 'r3', visible: false, featured: false, order: 2 }),
    ];

    const result = selectHomeRooms(rooms);
    expect(result.map((r) => r.id)).toEqual(['r1', 'r2']);
  });

  it('returns only visible featured rooms when at least one published room is featured', () => {
    const rooms = [
      makeRoom({ id: 'r1', visible: true, featured: false, order: 0 }),
      makeRoom({ id: 'r2', visible: true, featured: true, order: 1 }),
      makeRoom({ id: 'r3', visible: false, featured: true, order: 2 }),
      makeRoom({ id: 'r4', visible: true, featured: true, order: 3 }),
    ];

    const result = selectHomeRooms(rooms);
    expect(result.map((r) => r.id)).toEqual(['r2', 'r4']);
  });

  it('ignores hidden rooms even if marked as featured and falls back to visible rooms', () => {
    const rooms = [
      makeRoom({ id: 'r1', visible: false, featured: true, order: 0 }),
      makeRoom({ id: 'r2', visible: true, featured: false, order: 1 }),
    ];

    const result = selectHomeRooms(rooms);
    expect(result.map((r) => r.id)).toEqual(['r2']);
  });

  it('returns empty array when all rooms are hidden', () => {
    const rooms = [
      makeRoom({ id: 'r1', visible: false, featured: true, order: 0 }),
      makeRoom({ id: 'r2', visible: false, featured: false, order: 1 }),
    ];

    expect(selectHomeRooms(rooms)).toEqual([]);
  });
});
