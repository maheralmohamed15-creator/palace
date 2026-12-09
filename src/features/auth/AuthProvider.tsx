import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { adminAuth, testAdminFirestoreConnection } from '@/src/app/config/firebase.admin';
import { Role } from '@/src/domain/enums';
import { hasCapability, type Capability } from '@/src/domain/permissions';
import { type StaffUser } from '@/src/features/users/users.schema';
import { type ActivityActor } from '@/src/features/activity/activity.schema';
import {
  ensureBootstrappedAdminProfile,
  signOutStaff,
  subscribeToStaffProfile,
} from './auth.service';
import { logger } from '@/src/shared/lib/logger';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: StaffUser | null;
  role: Role | null;
  actor: ActivityActor | null;
  isLoading: boolean;
  noAccessError: boolean;
  clearNoAccessError: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StaffUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [noAccessError, setNoAccessError] = useState(false);

  useEffect(() => {
    void testAdminFirestoreConnection();

    let unsubscribeProfile: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(adminAuth, async (user) => {
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      if (!user) {
        setFirebaseUser(null);
        setProfile(null);
        setIsLoading(false);
        return;
      }

      setFirebaseUser(user);
      setIsLoading(true);

      try {
        await ensureBootstrappedAdminProfile(user);
      } catch (err) {
        logger.warn('Bootstrapped admin check failed', err);
      }

      unsubscribeProfile = subscribeToStaffProfile(
        user.uid,
        (nextProfile) => {
          if (!nextProfile || !nextProfile.active) {
            setProfile(null);
            setNoAccessError(true);
            setIsLoading(false);
            void signOutStaff();
            return;
          }
          setNoAccessError(false);
          setProfile(nextProfile);
          setIsLoading(false);
        },
        (err) => {
          logger.error('Failed to load staff profile', err);
          setProfile(null);
          setNoAccessError(true);
          setIsLoading(false);
          void signOutStaff();
        },
      );
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  const logout = async () => {
    await signOutStaff();
    setProfile(null);
    setFirebaseUser(null);
  };

  const actor: ActivityActor | null = profile
    ? { uid: profile.uid, userName: profile.name || profile.email }
    : null;

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        role: profile?.role ?? null,
        actor,
        isLoading,
        noAccessError,
        clearNoAccessError: () => setNoAccessError(false),
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

export function useCan(capability: Capability): boolean {
  const { role } = useAuth();
  return hasCapability(role, capability);
}
