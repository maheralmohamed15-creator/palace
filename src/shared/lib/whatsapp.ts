import { SupportedLang } from '@/src/domain/enums';
import { sanitizeWhatsAppNumber } from './sanitizeUrl';

export interface BuildWhatsAppUrlInput {
  number: string | null | undefined;
  lang: SupportedLang;
  roomName?: string | null;
}

export function buildWhatsAppMessage(lang: SupportedLang, roomName?: string | null): string {
  const cleanRoom = roomName?.trim();
  if (cleanRoom) {
    return lang === 'ar'
      ? `مرحباً، أرغب بالاستفسار عن الحجز في غرفة «${cleanRoom}» في فندق القصر.`
      : `Hello, I'd like to inquire about booking the "${cleanRoom}" at Hotel Palace.`;
  }
  return lang === 'ar'
    ? 'مرحباً، أرغب بالاستفسار عن الحجز في فندق القصر.'
    : "Hello, I'd like to inquire about booking at Hotel Palace.";
}

export function buildWhatsAppUrl(input: BuildWhatsAppUrlInput): string | null {
  const digits = sanitizeWhatsAppNumber(input.number);
  if (!digits) return null;
  const message = buildWhatsAppMessage(input.lang, input.roomName);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
