import { z } from 'zod';
import { ReviewSource, ReviewStatus, type SupportedLang } from '@/src/domain/enums';
import { toDateSafe } from '@/src/shared/lib/schemaPrimitives';

export const guestReviewFormSchema = z.object({
  name: z.string().trim().min(2).max(80),
  rating: z.number().int().min(1).max(5),
  text: z.string().trim().min(5).max(1000),
  honeypot: z.string().max(200),
});

export type GuestReviewInput = z.infer<typeof guestReviewFormSchema>;

export const adminReviewFormSchema = z.object({
  name: z.string().trim().min(2).max(80),
  rating: z.coerce.number().int().min(1).max(5),
  text: z.string().trim().min(5).max(1000),
  lang: z.enum(['ar', 'en']),
});

export type AdminReviewInput = z.infer<typeof adminReviewFormSchema>;

export interface Review {
  id: string;
  name: string;
  rating: number;
  text: string;
  lang: SupportedLang;
  source: ReviewSource;
  status: ReviewStatus;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export function parseReview(id: string, raw: Record<string, unknown>): Review {
  const status = Object.values(ReviewStatus).includes(raw.status as ReviewStatus)
    ? (raw.status as ReviewStatus)
    : ReviewStatus.PENDING;
  const source = Object.values(ReviewSource).includes(raw.source as ReviewSource)
    ? (raw.source as ReviewSource)
    : ReviewSource.GUEST;
  const lang: SupportedLang = raw.lang === 'en' ? 'en' : 'ar';

  return {
    id,
    name: typeof raw.name === 'string' ? raw.name : '',
    rating: typeof raw.rating === 'number' ? Math.min(5, Math.max(1, Math.round(raw.rating))) : 5,
    text: typeof raw.text === 'string' ? raw.text : '',
    lang,
    source,
    status,
    createdAt: toDateSafe(raw.createdAt),
    updatedAt: toDateSafe(raw.updatedAt),
  };
}
