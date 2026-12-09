import { z } from 'zod';
import {
  localizedTextSchema,
  optionalHttpsUrlSchema,
  requiredLocalizedTextSchema,
  toDateSafe,
} from '@/src/shared/lib/schemaPrimitives';

export const nearbyFormSchema = z.object({
  name: requiredLocalizedTextSchema(140),
  description: localizedTextSchema(1000).default({ ar: '', en: '' }),
  distance: localizedTextSchema(80).default({ ar: '', en: '' }),
  mapUrl: optionalHttpsUrlSchema(500),
  visible: z.boolean().default(true),
  order: z.coerce.number().int().min(0).max(100000).default(0),
});

export type NearbyInput = z.infer<typeof nearbyFormSchema>;

export interface NearbyPlace extends NearbyInput {
  id: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export function parseNearbyPlace(id: string, raw: Record<string, unknown>): NearbyPlace {
  const parsed = nearbyFormSchema.safeParse({
    name: raw.name ?? { ar: '', en: '' },
    description: raw.description ?? { ar: '', en: '' },
    distance: raw.distance ?? { ar: '', en: '' },
    mapUrl: raw.mapUrl ?? '',
    visible: raw.visible ?? false,
    order: raw.order ?? 0,
  });
  const data = parsed.success
    ? parsed.data
    : {
        name: { ar: '', en: '' },
        description: { ar: '', en: '' },
        distance: { ar: '', en: '' },
        mapUrl: '',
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
