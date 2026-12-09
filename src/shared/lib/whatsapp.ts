import { SupportedLang } from '@/src/domain/enums';
import { sanitizeWhatsAppNumber } from './sanitizeUrl';

export interface BuildWhatsAppUrlInput {
  number: string | null | undefined;
  lang: SupportedLang;
  roomName?: string | null;
  checkIn?: string | null;
  checkOut?: string | null;
  guests?: number | null;
}

export function buildWhatsAppMessage(
  lang: SupportedLang,
  roomName?: string | null,
  stayDetails?: { checkIn?: string | null; checkOut?: string | null; guests?: number | null },
): string {
  const cleanRoom = roomName?.trim();
  const base = cleanRoom
    ? lang === 'ar'
      ? `مرحباً، أرغب بالاستفسار عن الحجز في غرفة «${cleanRoom}» في فندق القصر.`
      : `Hello, I'd like to inquire about booking the "${cleanRoom}" at Hotel Palace.`
    : lang === 'ar'
      ? 'مرحباً، أرغب بالاستفسار عن الحجز في فندق القصر.'
      : "Hello, I'd like to inquire about booking at Hotel Palace.";

  const parts: string[] = [];
  if (stayDetails?.checkIn) {
    parts.push(
      lang === 'ar' ? `تاريخ الوصول: ${stayDetails.checkIn}` : `Check-in: ${stayDetails.checkIn}`,
    );
  }
  if (stayDetails?.checkOut) {
    parts.push(
      lang === 'ar'
        ? `تاريخ المغادرة: ${stayDetails.checkOut}`
        : `Check-out: ${stayDetails.checkOut}`,
    );
  }
  if (typeof stayDetails?.guests === 'number' && stayDetails.guests > 0) {
    parts.push(
      lang === 'ar' ? `عدد الضيوف: ${stayDetails.guests}` : `Guests: ${stayDetails.guests}`,
    );
  }

  return parts.length > 0 ? `${base}\n${parts.join(' · ')}` : base;
}

export function buildWhatsAppUrl(input: BuildWhatsAppUrlInput): string | null {
  const digits = sanitizeWhatsAppNumber(input.number);
  if (!digits) return null;
  const message = buildWhatsAppMessage(input.lang, input.roomName, {
    checkIn: input.checkIn,
    checkOut: input.checkOut,
    guests: input.guests,
  });
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
