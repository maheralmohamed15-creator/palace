import { z } from 'zod';
import {
  localizedTextSchema,
  requiredLocalizedTextSchema,
  toDateSafe,
} from '@/src/shared/lib/schemaPrimitives';
import { ALLOWED_SERVICE_ICONS } from '@/src/shared/lib/serviceIcons';

export const serviceFormSchema = z.object({
  name: requiredLocalizedTextSchema(120),
  description: localizedTextSchema(1000).default({ ar: '', en: '' }),
  icon: z.string().min(1).max(40).refine((v) => (ALLOWED_SERVICE_ICONS as readonly string[]).includes(v), {
    message: 'errors:validation.required',
  }),
  visible: z.boolean().default(true),
  order: z.coerce.number().int().min(0).max(100000).default(0),
});

export type ServiceInput = z.infer<typeof serviceFormSchema>;

export interface HotelService extends ServiceInput {
  id: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export function parseService(id: string, raw: Record<string, unknown>): HotelService {
  const parsed = serviceFormSchema.safeParse({
    name: raw.name ?? { ar: '', en: '' },
    description: raw.description ?? { ar: '', en: '' },
    icon: typeof raw.icon === 'string' && (ALLOWED_SERVICE_ICONS as readonly string[]).includes(raw.icon) ? raw.icon : 'concierge',
    visible: raw.visible ?? false,
    order: raw.order ?? 0,
  });
  const data = parsed.success
    ? parsed.data
    : {
        name: { ar: '', en: '' },
        description: { ar: '', en: '' },
        icon: 'concierge',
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
