import { type SupportedLang } from '@/src/domain/enums';
import { toDateSafe } from '@/src/shared/lib/schemaPrimitives';

export interface BookingClick {
  id: string;
  roomId: string | null;
  roomName: string | null;
  lang: SupportedLang;
  createdAt: Date | null;
}

export function parseBookingClick(id: string, raw: Record<string, unknown>): BookingClick {
  return {
    id,
    roomId: typeof raw.roomId === 'string' ? raw.roomId : null,
    roomName: typeof raw.roomName === 'string' ? raw.roomName : null,
    lang: raw.lang === 'en' ? 'en' : 'ar',
    createdAt: toDateSafe(raw.createdAt),
  };
}
