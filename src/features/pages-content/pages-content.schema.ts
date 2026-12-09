import { z } from 'zod';
import { localizedTextSchema, mediaImageSchema, toDateSafe } from '@/src/shared/lib/schemaPrimitives';
import { MAX_ABOUT_IMAGES } from '@/src/app/config/constants';

export const homePageContentSchema = z.object({
  heroTitle: localizedTextSchema(200),
  heroSubtitle: localizedTextSchema(500),
  aboutTitle: localizedTextSchema(200),
  aboutText: localizedTextSchema(3000),
  aboutImage: mediaImageSchema.nullable().default(null),
});

export type HomePageContentInput = z.infer<typeof homePageContentSchema>;

export interface HomePageContent extends HomePageContentInput {
  createdAt: Date | null;
  updatedAt: Date | null;
}

export const aboutPageContentSchema = z.object({
  title: localizedTextSchema(200),
  body: localizedTextSchema(8000),
  images: z.array(mediaImageSchema).max(MAX_ABOUT_IMAGES).default([]),
});

export type AboutPageContentInput = z.infer<typeof aboutPageContentSchema>;

export interface AboutPageContent extends AboutPageContentInput {
  createdAt: Date | null;
  updatedAt: Date | null;
}

export function parseHomePageContent(raw: Record<string, unknown>): HomePageContent {
  const parsed = homePageContentSchema.safeParse({
    heroTitle: raw.heroTitle ?? { ar: '', en: '' },
    heroSubtitle: raw.heroSubtitle ?? { ar: '', en: '' },
    aboutTitle: raw.aboutTitle ?? { ar: '', en: '' },
    aboutText: raw.aboutText ?? { ar: '', en: '' },
    aboutImage: raw.aboutImage ?? null,
  });
  const data = parsed.success
    ? parsed.data
    : {
        heroTitle: { ar: '', en: '' },
        heroSubtitle: { ar: '', en: '' },
        aboutTitle: { ar: '', en: '' },
        aboutText: { ar: '', en: '' },
        aboutImage: null,
      };
  return {
    ...data,
    createdAt: toDateSafe(raw.createdAt),
    updatedAt: toDateSafe(raw.updatedAt),
  };
}

export function parseAboutPageContent(raw: Record<string, unknown>): AboutPageContent {
  const parsed = aboutPageContentSchema.safeParse({
    title: raw.title ?? { ar: '', en: '' },
    body: raw.body ?? { ar: '', en: '' },
    images: Array.isArray(raw.images) ? raw.images : [],
  });
  const data = parsed.success
    ? parsed.data
    : {
        title: { ar: '', en: '' },
        body: { ar: '', en: '' },
        images: [],
      };
  return {
    ...data,
    createdAt: toDateSafe(raw.createdAt),
    updatedAt: toDateSafe(raw.updatedAt),
  };
}
