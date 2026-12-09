import { z } from 'zod';
import {
  localizedTextSchema,
  mediaImageSchema,
  optionalHttpsUrlSchema,
  requiredLocalizedTextSchema,
  toDateSafe,
} from '@/src/shared/lib/schemaPrimitives';

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const socialLinksSchema = z.object({
  facebook: optionalHttpsUrlSchema(300),
  instagram: optionalHttpsUrlSchema(300),
  x: optionalHttpsUrlSchema(300),
  youtube: optionalHttpsUrlSchema(300),
  tiktok: optionalHttpsUrlSchema(300),
});

export const hotelSettingsFormSchema = z.object({
  name: requiredLocalizedTextSchema(100),
  stars: z.coerce.number().int().min(1).max(5),
  whatsapp: z
    .string()
    .max(20)
    .refine((v) => v === '' || /^[0-9]+$/.test(v), { message: 'errors:validation.invalidWhatsapp' })
    .default(''),
  phone: z.string().max(30).default(''),
  email: z
    .string()
    .max(120)
    .refine((v) => v.trim() === '' || z.string().email().safeParse(v).success, {
      message: 'errors:validation.invalidEmail',
    })
    .default(''),
  address: localizedTextSchema(300).default({ ar: '', en: '' }),
  mapsUrl: optionalHttpsUrlSchema(500),
  plusCode: z.string().max(40).default(''),
  lat: z.union([z.coerce.number().min(-90).max(90), z.literal(''), z.null()]).transform((v) => (v === '' ? null : v)).nullable().default(null),
  lng: z.union([z.coerce.number().min(-180).max(180), z.literal(''), z.null()]).transform((v) => (v === '' ? null : v)).nullable().default(null),
  checkIn: z
    .string()
    .refine((v) => v === '' || TIME_REGEX.test(v), { message: 'errors:validation.invalidTime' })
    .default(''),
  checkOut: z
    .string()
    .refine((v) => v === '' || TIME_REGEX.test(v), { message: 'errors:validation.invalidTime' })
    .default(''),
  social: socialLinksSchema.default({ facebook: '', instagram: '', x: '', youtube: '', tiktok: '' }),
  logo: mediaImageSchema.nullable().default(null),
  heroImage: mediaImageSchema.nullable().default(null),
  sections: z.object({
    faq: z.boolean().default(false),
    nearby: z.boolean().default(false),
  }),
});

export type HotelSettingsInput = z.infer<typeof hotelSettingsFormSchema>;

export interface HotelSettings extends HotelSettingsInput {
  createdAt: Date | null;
  updatedAt: Date | null;
}

export function parseHotelSettings(raw: Record<string, unknown>): HotelSettings {
  const parsed = hotelSettingsFormSchema.safeParse({
    name: raw.name ?? { ar: '', en: '' },
    stars: raw.stars ?? 5,
    whatsapp: raw.whatsapp ?? '',
    phone: raw.phone ?? '',
    email: raw.email ?? '',
    address: raw.address ?? { ar: '', en: '' },
    mapsUrl: raw.mapsUrl ?? '',
    plusCode: raw.plusCode ?? '',
    lat: raw.lat ?? null,
    lng: raw.lng ?? null,
    checkIn: raw.checkIn ?? '',
    checkOut: raw.checkOut ?? '',
    social: raw.social ?? {},
    logo: raw.logo ?? null,
    heroImage: raw.heroImage ?? null,
    sections: raw.sections ?? { faq: false, nearby: false },
  });

  const data: HotelSettingsInput = parsed.success
    ? parsed.data
    : {
        name: { ar: '', en: '' },
        stars: 5,
        whatsapp: '',
        phone: '',
        email: '',
        address: { ar: '', en: '' },
        mapsUrl: '',
        plusCode: '',
        lat: null,
        lng: null,
        checkIn: '',
        checkOut: '',
        social: { facebook: '', instagram: '', x: '', youtube: '', tiktok: '' },
        logo: null,
        heroImage: null,
        sections: { faq: false, nearby: false },
      };

  return {
    ...data,
    createdAt: toDateSafe(raw.createdAt),
    updatedAt: toDateSafe(raw.updatedAt),
  };
}
