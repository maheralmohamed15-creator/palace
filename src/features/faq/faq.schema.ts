import { z } from 'zod';
import { requiredLocalizedTextSchema, toDateSafe } from '@/src/shared/lib/schemaPrimitives';

export const faqFormSchema = z.object({
  q: requiredLocalizedTextSchema(300),
  a: requiredLocalizedTextSchema(2000),
  visible: z.boolean().default(true),
  order: z.coerce.number().int().min(0).max(100000).default(0),
});

export type FaqInput = z.infer<typeof faqFormSchema>;

export interface FaqItem extends FaqInput {
  id: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export function parseFaqItem(id: string, raw: Record<string, unknown>): FaqItem {
  const parsed = faqFormSchema.safeParse({
    q: raw.q ?? { ar: '', en: '' },
    a: raw.a ?? { ar: '', en: '' },
    visible: raw.visible ?? false,
    order: raw.order ?? 0,
  });
  const data = parsed.success
    ? parsed.data
    : {
        q: { ar: '', en: '' },
        a: { ar: '', en: '' },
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
