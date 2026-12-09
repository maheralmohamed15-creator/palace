import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { adminAuth, adminDb } from '@/src/app/config/firebase.admin';
import { ActivityAction, EntityType } from '@/src/domain/enums';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import { appendActivityToBatch } from '@/src/features/activity/activity.batch';
import { type ActivityActor } from '@/src/features/activity/activity.schema';
import { parseHotelSettings, type HotelSettings, type HotelSettingsInput } from './settings.schema';

export async function getAdminHotelSettings(): Promise<HotelSettings | null> {
  try {
    const snap = await getDoc(doc(adminDb, 'settings', 'hotel'));
    if (!snap.exists()) return null;
    return parseHotelSettings(snap.data());
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.GET,
      path: 'settings/hotel',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function saveHotelSettings(input: HotelSettingsInput, actor: ActivityActor): Promise<void> {
  const ref = doc(adminDb, 'settings', 'hotel');
  try {
    const existingSnap = await getDoc(ref);
    const batch = writeBatch(adminDb);
    const payload = {
      name: { ar: input.name.ar.trim(), en: input.name.en.trim() },
      stars: input.stars,
      whatsapp: input.whatsapp.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
      address: { ar: input.address.ar.trim(), en: input.address.en.trim() },
      mapsUrl: input.mapsUrl?.trim() ?? '',
      plusCode: input.plusCode?.trim() ?? '',
      lat: input.lat ?? null,
      lng: input.lng ?? null,
      checkIn: input.checkIn.trim(),
      checkOut: input.checkOut.trim(),
      social: {
        facebook: input.social.facebook?.trim() ?? '',
        instagram: input.social.instagram?.trim() ?? '',
        x: input.social.x?.trim() ?? '',
        youtube: input.social.youtube?.trim() ?? '',
        tiktok: input.social.tiktok?.trim() ?? '',
      },
      logo: input.logo ?? null,
      heroImage: input.heroImage ?? null,
      sections: {
        faq: Boolean(input.sections.faq),
        nearby: Boolean(input.sections.nearby),
      },
      updatedAt: serverTimestamp(),
      createdAt: existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp(),
    };

    batch.set(ref, payload);
    appendActivityToBatch(batch, {
      actor,
      action: existingSnap.exists() ? ActivityAction.UPDATE : ActivityAction.CREATE,
      entity: EntityType.SETTINGS,
      entityId: 'hotel',
      summary: input.name.ar || input.name.en || 'hotel-settings',
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.WRITE,
      path: 'settings/hotel',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}
