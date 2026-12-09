import { collection, doc, serverTimestamp, type WriteBatch } from 'firebase/firestore';
import { adminDb } from '@/src/app/config/firebase.admin';
import { ActivityAction, EntityType } from '@/src/domain/enums';
import { type ActivityActor } from './activity.schema';

export function appendActivityToBatch(
  batch: WriteBatch,
  params: {
    actor: ActivityActor;
    action: ActivityAction;
    entity: EntityType;
    entityId: string;
    summary: string;
  },
): void {
  const logRef = doc(collection(adminDb, 'activityLog'));
  batch.set(logRef, {
    uid: params.actor.uid,
    userName: params.actor.userName.slice(0, 100),
    action: params.action,
    entity: params.entity,
    entityId: params.entityId.slice(0, 128),
    summary: params.summary.slice(0, 200),
    createdAt: serverTimestamp(),
  });
}
