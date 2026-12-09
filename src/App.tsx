import { useEffect } from 'react';
import { Toaster } from 'sonner';
import { QueryProvider } from '@/src/app/providers/QueryProvider';
import { SettingsProvider } from '@/src/app/providers/SettingsProvider';
import { AppRouter } from '@/src/app/router/AppRouter';
import { ErrorBoundary } from '@/src/shared/errors/ErrorBoundary';
import { initOptionalAppCheck } from '@/src/app/config/firebase.public';

export default function App() {
  useEffect(() => {
    void initOptionalAppCheck();
  }, []);

  return (
    <ErrorBoundary>
      <QueryProvider>
        <SettingsProvider>
          <AppRouter />
          <Toaster position="top-center" richColors closeButton />
        </SettingsProvider>
      </QueryProvider>
    </ErrorBoundary>
  );
}
