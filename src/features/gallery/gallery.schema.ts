import { z } from 'zod';
import { localizedTextSchema, mediaImageSchema, toDateSafe } from '@/src/shared/lib/schemaPrimitives';

export const galleryFormSchema = z.object({
  image: mediaImageSchema,
  caption: localizedTextSchema(200).nullable().default(null),
  category: localizedTextSchema(80).nullable().default(null),
  visible: z.boolean().default(true),
  order: z.coerce.number().int().min(0).max(100000).default(0),
});

export type GalleryInput = z.infer<typeof galleryFormSchema>;

export interface GalleryItem extends GalleryInput {
  id: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export function parseGalleryItem(id: string, raw: Record<string, unknown>): GalleryItem | null {
  const parsed = galleryFormSchema.safeParse({
    image: raw.image,
    caption: raw.caption ?? null,
    category: raw.category ?? null,
    visible: raw.visible ?? false,
    order: raw.order ?? 0,
  });
  if (!parsed.success) return null;
  return {
    id,
    ...parsed.data,
    createdAt: toDateSafe(raw.createdAt),
    updatedAt: toDateSafe(raw.updatedAt),
  };
}
