import { SupportedLang } from '@/src/domain/enums';
import { pickLocalized, type LocalizedText, type MediaImage } from '@/src/domain/localized';
import { sanitizeUrl } from './sanitizeUrl';

export interface HotelJsonLdInput {
  name?: LocalizedText | null;
  stars?: number | null;
  phone?: string | null;
  email?: string | null;
  address?: LocalizedText | null;
  lat?: number | null;
  lng?: number | null;
  checkIn?: string | null;
  checkOut?: string | null;
  heroImage?: MediaImage | null;
  social?: Record<string, string | undefined> | null;
  url: string;
  lang: SupportedLang;
}

export function buildHotelJsonLd(input: HotelJsonLdInput): Record<string, unknown> {
  const name = pickLocalized(input.name, input.lang) || (input.lang === 'ar' ? 'فندق القصر' : 'Hotel Palace');
  const addressText = pickLocalized(input.address, input.lang);
  const sameAs = input.social
    ? Object.values(input.social)
        .map((val) => sanitizeUrl(val))
        .filter((val): val is string => Boolean(val))
    : [];

  const data: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Hotel',
    name,
    url: input.url,
  };

  if (input.stars && input.stars >= 1 && input.stars <= 5) {
    data.starRating = {
      '@type': 'Rating',
      ratingValue: String(input.stars),
    };
  }
  if (input.phone) data.telephone = input.phone;
  if (input.email) data.email = input.email;
  if (addressText) {
    data.address = {
      '@type': 'PostalAddress',
      streetAddress: addressText,
      addressLocality: 'Qamishli',
      addressCountry: 'SY',
    };
  }
  if (typeof input.lat === 'number' && typeof input.lng === 'number') {
    data.geo = {
      '@type': 'GeoCoordinates',
      latitude: input.lat,
      longitude: input.lng,
    };
  }
  if (input.checkIn) data.checkinTime = input.checkIn;
  if (input.checkOut) data.checkoutTime = input.checkOut;
  if (input.heroImage?.url) data.image = input.heroImage.url;
  if (sameAs.length > 0) data.sameAs = sameAs;

  return data;
}
