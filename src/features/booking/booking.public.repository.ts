import { addDoc, collection, serverTimestamp } from 'firebase/firestore/lite';
import { publicDb } from '@/src/app/config/firebase.public';
import { type SupportedLang } from '@/src/domain/enums';
import { logger } from '@/src/shared/lib/logger';

/**
 * Fire-and-forget WhatsApp booking click tracker (PRD 4.1).
 * Never blocks or throws when opening WhatsApp.
 */
export function recordBookingClick(params: {
  roomId?: string | null;
  roomName?: string | null;
  lang: SupportedLang;
}): void {
  void addDoc(collection(publicDb, 'bookingClicks'), {
    roomId: params.roomId ? params.roomId.slice(0, 128) : null,
    roomName: params.roomName ? params.roomName.slice(0, 140) : null,
    lang: params.lang,
    createdAt: serverTimestamp(),
  }).catch((err) => {
    logger.warn('Failed to record booking click (non-blocking)', err);
  });
}
