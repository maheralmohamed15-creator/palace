import { z } from 'zod';
import { sanitizeUrl } from '@/src/shared/lib/sanitizeUrl';

export const localizedTextSchema = (maxLen: number) =>
  z.object({
    ar: z.string().max(maxLen),
    en: z.string().max(maxLen),
  });

export const requiredLocalizedTextSchema = (maxLen: number) =>
  localizedTextSchema(maxLen).refine((val) => val.ar.trim().length > 0 || val.en.trim().length > 0, {
    message: 'errors:validation.required',
  });

export const mediaImageSchema = z.object({
  url: z
    .string()
    .min(1)
    .max(1000)
    .refine((v) => sanitizeUrl(v) !== null, { message: 'errors:validation.invalidUrl' }),
  publicId: z.string().min(1).max(300),
  width: z.number().int().min(1).max(10000).optional(),
  height: z.number().int().min(1).max(10000).optional(),
});

export const optionalHttpsUrlSchema = (maxLen: number = 500) =>
  z
    .string()
    .max(maxLen)
    .refine((v) => v.trim() === '' || sanitizeUrl(v) !== null, {
      message: 'errors:validation.invalidUrl',
    })
    .optional()
    .default('');

export function toDateSafe(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === 'object' && 'toDate' in value && typeof (value as { toDate: unknown }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}
