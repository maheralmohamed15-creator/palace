import { z } from 'zod';
import {
  localizedTextSchema,
  mediaImageSchema,
  requiredLocalizedTextSchema,
  toDateSafe,
} from '@/src/shared/lib/schemaPrimitives';
import { SLUG_REGEX } from '@/src/shared/lib/slugify';
import { MAX_ROOM_AMENITIES, MAX_ROOM_IMAGES } from '@/src/app/config/constants';

export const roomFormSchema = z.object({
  slug: z.string().regex(SLUG_REGEX, 'errors:validation.invalidSlug'),
  name: requiredLocalizedTextSchema(140),
  description: localizedTextSchema(4000).default({ ar: '', en: '' }),
  priceUsd: z.coerce.number().min(0).max(100000),
  hidePrice: z.boolean().default(false),
  adults: z.coerce.number().int().min(1).max(20),
  children: z.coerce.number().int().min(0).max(20),
  areaM2: z.coerce.number().gt(0).max(5000),
  beds: localizedTextSchema(140).default({ ar: '', en: '' }),
  amenities: z.array(localizedTextSchema(100)).max(MAX_ROOM_AMENITIES).default([]),
  images: z.array(mediaImageSchema).max(MAX_ROOM_IMAGES).default([]),
  cover: z.string().max(300).default(''),
  featured: z.boolean().default(false),
  visible: z.boolean().default(true),
  order: z.coerce.number().int().min(0).max(100000).default(0),
});

export type RoomInput = z.infer<typeof roomFormSchema>;

export interface Room extends RoomInput {
  id: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export function parseRoom(id: string, raw: Record<string, unknown>): Room {
  const images = Array.isArray(raw.images) ? raw.images : [];
  const parsed = roomFormSchema.safeParse({
    slug: raw.slug ?? id,
    name: raw.name ?? { ar: '', en: '' },
    description: raw.description ?? { ar: '', en: '' },
    priceUsd: raw.priceUsd ?? 0,
    hidePrice: raw.hidePrice ?? false,
    adults: raw.adults ?? 2,
    children: raw.children ?? 0,
    areaM2: raw.areaM2 ?? 25,
    beds: raw.beds ?? { ar: '', en: '' },
    amenities: Array.isArray(raw.amenities) ? raw.amenities : [],
    images,
    cover: typeof raw.cover === 'string' ? raw.cover : '',
    featured: raw.featured ?? false,
    visible: raw.visible ?? false,
    order: raw.order ?? 0,
  });

  const data: RoomInput = parsed.success
    ? parsed.data
    : {
        slug: typeof raw.slug === 'string' ? raw.slug : id,
        name: { ar: '', en: '' },
        description: { ar: '', en: '' },
        priceUsd: 0,
        hidePrice: false,
        adults: 2,
        children: 0,
        areaM2: 25,
        beds: { ar: '', en: '' },
        amenities: [],
        images: [],
        cover: '',
        featured: false,
        visible: false,
        order: 0,
      };

  return {
    id,
    ...data,
    createdAt: toDateSafe(raw.createdAt),
    updatedAt: toDateSafe(raw.updatedAt),
  };
}

export function getRoomCoverImage(room: Room) {
  if (!room.images.length) return null;
  if (room.cover) {
    const match = room.images.find((img) => img.publicId === room.cover);
    if (match) return match;
  }
  return room.images[0] ?? null;
}
