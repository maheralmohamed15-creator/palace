import { createUserWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { adminAuth, adminDb, withProvisionerAuth } from '@/src/app/config/firebase.admin';
import { ActivityAction, EntityType, Role } from '@/src/domain/enums';
import { AppError, AppErrorKind } from '@/src/shared/errors/AppError';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import { appendActivityToBatch } from '@/src/features/activity/activity.batch';
import { type ActivityActor } from '@/src/features/activity/activity.schema';
import { parseStaffUser, type CreateUserInput, type StaffUser } from './users.schema';

export async function listStaffUsers(): Promise<StaffUser[]> {
  try {
    const snap = await getDocs(query(collection(adminDb, 'users'), limit(100)));
    return snap.docs
      .map((d) => parseStaffUser(d.id, d.data()))
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.LIST,
      path: 'users',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export interface CreateStaffResult {
  uid: string;
  profileSaved: boolean;
  profileError?: AppError;
}

export async function saveStaffProfileDoc(
  uid: string,
  input: { email: string; name: string; role: Role },
  actor: ActivityActor,
): Promise<void> {
  try {
    const batch = writeBatch(adminDb);
    batch.set(doc(adminDb, 'users', uid), {
      email: input.email.trim().toLowerCase(),
      name: input.name.trim(),
      role: input.role,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.CREATE,
      entity: EntityType.USERS,
      entityId: uid,
      summary: `${input.email.trim().toLowerCase()} (${input.role})`,
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.CREATE,
      path: `users/${uid}`,
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

/**
 * Provisions a new Email/Password Auth user via an isolated secondary Firebase app
 * (R5) so the currently signed-in admin session is never interrupted.
 */
export async function createStaffUser(
  input: CreateUserInput,
  actor: ActivityActor,
): Promise<CreateStaffResult> {
  let createdUid: string;
  try {
    createdUid = await withProvisionerAuth(async (provisionAuth) => {
      const cred = await createUserWithEmailAndPassword(
        provisionAuth,
        input.email.trim().toLowerCase(),
        input.password,
      );
      return cred.user.uid;
    });
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.CREATE,
      path: 'auth/users',
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }

  try {
    await saveStaffProfileDoc(createdUid, input, actor);
    return { uid: createdUid, profileSaved: true };
  } catch (error) {
    return {
      uid: createdUid,
      profileSaved: false,
      profileError: mapFirebaseError(error),
    };
  }
}

export async function updateStaffUser(
  uid: string,
  updates: { name: string; role: Role; active: boolean; email: string },
  actor: ActivityActor,
): Promise<void> {
  if (uid === actor.uid) {
    throw new AppError({
      code: 'self-edit-forbidden',
      kind: AppErrorKind.VALIDATION,
      messageKey: 'admin:users.selfEditGuard',
    });
  }
  try {
    const batch = writeBatch(adminDb);
    batch.update(doc(adminDb, 'users', uid), {
      name: updates.name.trim(),
      role: updates.role,
      active: Boolean(updates.active),
      updatedAt: serverTimestamp(),
    });
    appendActivityToBatch(batch, {
      actor,
      action: ActivityAction.UPDATE,
      entity: EntityType.USERS,
      entityId: uid,
      summary: `${updates.email} role=${updates.role} active=${updates.active}`,
    });
    await batch.commit();
  } catch (error) {
    throw mapFirebaseError(error, {
      operationType: OperationType.UPDATE,
      path: `users/${uid}`,
      authInfo: { userId: adminAuth.currentUser?.uid, email: adminAuth.currentUser?.email },
    });
  }
}

export async function sendStaffPasswordReset(email: string): Promise<void> {
  try {
    await sendPasswordResetEmail(adminAuth, email.trim().toLowerCase());
  } catch (error) {
    throw mapFirebaseError(error);
  }
}
