import { describe, expect, it } from 'vitest';
import { Role } from '@/src/domain/enums';
import { hasCapability } from '@/src/domain/permissions';
import { pickLocalized } from '@/src/domain/localized';
import { buildWhatsAppUrl } from '@/src/shared/lib/whatsapp';
import { buildImageKitSrcSet, buildImageKitUrl, isImageKitUrl } from '@/src/shared/lib/imagekitUrl';
import { slugify, SLUG_REGEX } from '@/src/shared/lib/slugify';
import { sanitizeUrl, sanitizeWhatsAppNumber } from '@/src/shared/lib/sanitizeUrl';
import { roomFormSchema } from '@/src/features/rooms/rooms.schema';
import { hotelSettingsFormSchema } from '@/src/features/settings/settings.schema';
import { contactMessageFormSchema } from '@/src/features/messages/messages.schema';
import { mapFirebaseError } from '@/src/shared/errors/mapFirebaseError';
import { AppErrorKind } from '@/src/shared/errors/AppError';

describe('WhatsApp URL builder', () => {
  it('returns null when number is empty or non-digits', () => {
    expect(buildWhatsAppUrl({ number: '', lang: 'ar' })).toBeNull();
    expect(buildWhatsAppUrl({ number: '---', lang: 'en' })).toBeNull();
  });

  it('builds localized Arabic and English URLs with room name', () => {
    const arUrl = buildWhatsAppUrl({ number: '+963 930 123 456', lang: 'ar', roomName: 'الجناح الملكي' });
    expect(arUrl).toMatch(/^https:\/\/wa\.me\/963930123456\?text=/);
    expect(decodeURIComponent(arUrl!)).toContain('الجناح الملكي');

    const enUrl = buildWhatsAppUrl({ number: '963930123456', lang: 'en', roomName: 'Royal Suite' });
    expect(decodeURIComponent(enUrl!)).toContain('Royal Suite');
  });

  it('includes check-in, check-out, and guests details when provided', () => {
    const arUrl = buildWhatsAppUrl({
      number: '963930123456',
      lang: 'ar',
      roomName: 'الجناح الملكي',
      checkIn: '2026-07-01',
      checkOut: '2026-07-05',
      guests: 3,
    });
    const decodedAr = decodeURIComponent(arUrl!);
    expect(decodedAr).toContain('2026-07-01');
    expect(decodedAr).toContain('2026-07-05');
    expect(decodedAr).toContain('3');

    const enUrl = buildWhatsAppUrl({
      number: '963930123456',
      lang: 'en',
      checkIn: '2026-07-01',
      checkOut: '2026-07-05',
      guests: 2,
    });
    const decodedEn = decodeURIComponent(enUrl!);
    expect(decodedEn).toContain('2026-07-01');
    expect(decodedEn).toContain('2026-07-05');
    expect(decodedEn).toContain('2');
  });
});

describe('ImageKit URL & SrcSet builders', () => {
  const sampleUrl = 'https://ik.imagekit.io/hotelpalace/hotel-palace/rooms/suite-1.jpg';

  it('detects ImageKit URLs and rejects unrelated domains', () => {
    expect(isImageKitUrl(sampleUrl)).toBe(true);
    expect(isImageKitUrl('https://example.com/photo.jpg')).toBe(false);
    expect(isImageKitUrl('javascript:alert(1)')).toBe(false);
  });

  it('generates responsive tr=w-{width},f-auto,q-auto URLs for ImageKit assets', () => {
    const url = buildImageKitUrl(sampleUrl, 800);
    expect(url).toBe(`${sampleUrl}?tr=w-800%2Cf-auto%2Cq-auto`);
  });

  it('preserves non-ImageKit HTTPS URLs unchanged', () => {
    expect(buildImageKitUrl('https://example.com/a.jpg', 800)).toBe('https://example.com/a.jpg');
    expect(buildImageKitSrcSet('https://example.com/a.jpg')).toBeUndefined();
  });

  it('builds srcset with default widths', () => {
    const srcSet = buildImageKitSrcSet(sampleUrl);
    expect(srcSet).toContain('tr=w-400%2Cf-auto%2Cq-auto 400w');
    expect(srcSet).toContain('tr=w-1600%2Cf-auto%2Cq-auto 1600w');
  });
});

describe('Slugify & URL sanitization', () => {
  it('normalizes room titles into valid lowercase hyphen slugs', () => {
    const slug = slugify('Royal Presidential Suite #1!');
    expect(slug).toBe('royal-presidential-suite-1');
    expect(SLUG_REGEX.test(slug)).toBe(true);
  });

  it('rejects javascript: and http: schemes in sanitizeUrl', () => {
    expect(sanitizeUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeUrl('http://insecure.example.com')).toBeNull();
    expect(sanitizeUrl('https://maps.app.goo.gl/E7kPw5mo1cbcFn1q9')).toBe(
      'https://maps.app.goo.gl/E7kPw5mo1cbcFn1q9',
    );
  });

  it('extracts pure digits for WhatsApp numbers', () => {
    expect(sanitizeWhatsAppNumber('+963-930-000-111')).toBe('963930000111');
  });
});

describe('Localization fallback', () => {
  it('falls back to the opposite language if current is empty', () => {
    expect(pickLocalized({ ar: 'جناح', en: '' }, 'en')).toBe('جناح');
    expect(pickLocalized({ ar: '', en: 'Suite' }, 'ar')).toBe('Suite');
    expect(pickLocalized({ ar: 'جناح', en: 'Suite' }, 'en')).toBe('Suite');
  });
});

describe('RBAC permissions matrix', () => {
  it('matches PRD Section 5.1 matrix for admin, editor, and reception', () => {
    expect(hasCapability(Role.ADMIN, 'settings.write')).toBe(true);
    expect(hasCapability(Role.ADMIN, 'users.manage')).toBe(true);
    expect(hasCapability(Role.ADMIN, 'messages.delete')).toBe(true);

    expect(hasCapability(Role.EDITOR, 'rooms.write')).toBe(true);
    expect(hasCapability(Role.EDITOR, 'reviews.moderate')).toBe(true);
    expect(hasCapability(Role.EDITOR, 'settings.write')).toBe(false);
    expect(hasCapability(Role.EDITOR, 'messages.read')).toBe(false);

    expect(hasCapability(Role.RECEPTION, 'messages.read')).toBe(true);
    expect(hasCapability(Role.RECEPTION, 'messages.update')).toBe(true);
    expect(hasCapability(Role.RECEPTION, 'messages.delete')).toBe(false);
    expect(hasCapability(Role.RECEPTION, 'bookingClicks.read')).toBe(true);
    expect(hasCapability(Role.RECEPTION, 'rooms.write')).toBe(false);
  });
});

describe('Zod schemas & error mapper', () => {
  it('validates room schema constraints', () => {
    const valid = roomFormSchema.safeParse({
      slug: 'deluxe-king',
      name: { ar: 'غرفة ديلوكس', en: 'Deluxe King' },
      priceUsd: 180,
      adults: 2,
      children: 1,
      areaM2: 42,
    });
    expect(valid.success).toBe(true);

    const invalidSlug = roomFormSchema.safeParse({
      slug: 'Invalid Slug!',
      name: { ar: 'غرفة', en: 'Room' },
      priceUsd: 100,
      adults: 2,
      children: 0,
      areaM2: 30,
    });
    expect(invalidSlug.success).toBe(false);
  });

  it('rejects non-digit WhatsApp in hotel settings schema', () => {
    const bad = hotelSettingsFormSchema.safeParse({
      name: { ar: 'فندق القصر', en: 'Hotel Palace' },
      stars: 5,
      whatsapp: '+963-123',
      sections: { faq: false, nearby: false },
    });
    expect(bad.success).toBe(false);
  });

  it('requires name, phone, and message in guest contact schema', () => {
    const ok = contactMessageFormSchema.safeParse({
      name: 'أحمد',
      phone: '+963930000000',
      email: '',
      message: 'استفسار حول الغرف المتاحة الأسبوع القادم.',
      honeypot: '',
    });
    expect(ok.success).toBe(true);
  });

  it('maps Firebase permission-denied error to AppErrorKind.PERMISSION_DENIED', () => {
    const mapped = mapFirebaseError({ code: 'permission-denied', message: 'Missing permissions' });
    expect(mapped.kind).toBe(AppErrorKind.PERMISSION_DENIED);
    expect(mapped.messageKey).toBe('errors:permissionDenied');
  });
});
