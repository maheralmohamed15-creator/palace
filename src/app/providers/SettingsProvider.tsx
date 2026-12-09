import React, { createContext, useContext } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getPublicHotelSettings } from '@/src/features/settings/settings.public.repository';
import { type HotelSettings } from '@/src/features/settings/settings.schema';
import { PUBLIC_STALE_TIME_MS } from '@/src/app/config/constants';

export const SETTINGS_PUBLIC_QUERY_KEY = ['settings', 'public'] as const;

interface SettingsContextValue {
  settings: HotelSettings | null;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const query = useQuery({
    queryKey: SETTINGS_PUBLIC_QUERY_KEY,
    queryFn: getPublicHotelSettings,
    staleTime: PUBLIC_STALE_TIME_MS,
  });

  return (
    <SettingsContext.Provider
      value={{
        settings: query.data ?? null,
        isLoading: query.isLoading,
        isError: query.isError,
        error: query.error,
        refetch: () => {
          void query.refetch();
        },
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useHotelSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useHotelSettings must be used inside SettingsProvider');
  }
  return ctx;
}
