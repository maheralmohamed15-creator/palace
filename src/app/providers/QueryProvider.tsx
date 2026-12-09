import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PUBLIC_STALE_TIME_MS } from '@/src/app/config/constants';
import { isAppError, AppErrorKind } from '@/src/shared/errors/AppError';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: PUBLIC_STALE_TIME_MS,
      refetchOnWindowFocus: true,
      retry(failureCount, error) {
        if (
          isAppError(error) &&
          (error.kind === AppErrorKind.PERMISSION_DENIED ||
            error.kind === AppErrorKind.QUOTA_EXCEEDED ||
            error.kind === AppErrorKind.NOT_FOUND)
        ) {
          return false;
        }
        return failureCount < 2;
      },
    },
  },
});

export function QueryProvider({ children }: { children: React.ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
