import {
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc, type Unsubscribe } from 'firebase/firestore';
import { adminAuth, adminDb } from '@/src/app/config/firebase.admin';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '@/src/app/config/env';
import { Role } from '@/src/domain/enums';
import { parseStaffUser, type StaffUser } from '@/src/features/users/users.schema';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInStaffWithEmail(email: string, password: string): Promise<User> {
  try {
    const cred = await signInWithEmailAndPassword(adminAuth, email.trim().toLowerCase(), password);
    return cred.user;
  } catch (error) {
    throw mapFirebaseError(error);
  }
}

export async function signInStaffWithGoogle(): Promise<User> {
  try {
    const cred = await signInWithPopup(adminAuth, googleProvider);
    return cred.user;
  } catch (error) {
    throw mapFirebaseError(error);
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  try {
    await sendPasswordResetEmail(adminAuth, email.trim().toLowerCase());
  } catch (error) {
    throw mapFirebaseError(error);
  }
}

export async function signOutStaff(): Promise<void> {
  await signOut(adminAuth);
}

export async function ensureBootstrappedAdminProfile(user: User): Promise<void> {
  if (
    !user.email ||
    user.email.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() ||
    !user.emailVerified
  ) {
    return;
  }
  const ref = doc(adminDb, 'users', user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      email: user.email.toLowerCase(),
      name: user.displayName?.trim() || 'Hotel Admin',
      role: Role.ADMIN,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
}

export function subscribeToStaffProfile(
  uid: string,
  onData: (profile: StaffUser | null) => void,
  onError: (err: unknown) => void,
): Unsubscribe {
  const ref = doc(adminDb, 'users', uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(parseStaffUser(snap.id, snap.data()));
    },
    (error) => {
      onError(
        mapFirebaseError(error, {
          operationType: OperationType.GET,
          path: `users/${uid}`,
          authInfo: {
            userId: adminAuth.currentUser?.uid,
            email: adminAuth.currentUser?.email,
            emailVerified: adminAuth.currentUser?.emailVerified,
          },
        }),
      );
    },
  );
}
